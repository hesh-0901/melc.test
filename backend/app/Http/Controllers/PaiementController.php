<?php

namespace App\Http\Controllers;

use App\Enums\MoyenPaiement;
use App\Enums\StatutColis;
use App\Http\Resources\ColisResource;
use App\Models\Colis;
use App\Models\Paiement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PaiementController extends Controller
{
    /**
     * Enregistre un versement sur un colis.
     *
     * Le montant est libre dans la limite de ce qui reste dû : le client peut
     * régler en une fois ou en plusieurs. Le colis ne passe au statut PAYE que
     * lorsque le solde est nul — c'est cette règle, et non la simple existence
     * d'un versement, qui décide.
     */
    public function store(Request $request, string $colisId): ColisResource
    {
        $colis = Colis::where('entreprise_id', $request->user()->entreprise_id)
            ->with(['recuperation', 'versements'])
            ->findOrFail($colisId);

        // Avant PREVENU, le colis n'est même pas arrivé : encaisser n'aurait
        // pas de sens. Après REMIS, l'affaire est close.
        if (! in_array($colis->statut, [
            StatutColis::PREVENU,
            StatutColis::RECUPERATION_CHOISIE,
            StatutColis::PAYE,
        ], true)) {
            abort(422, 'Ce colis n\'est pas à un stade où un paiement peut être enregistré.');
        }

        $reste = $colis->resteAPayer();

        if ($reste <= 0) {
            abort(422, 'Ce colis est déjà entièrement réglé.');
        }

        $donnees = $request->validate([
            // Plafonné au solde : accepter davantage créerait un trop-perçu que
            // rien dans l'application ne saurait rembourser.
            'montant'            => ['required', 'numeric', 'min:0.01', "max:{$reste}"],
            'moyen_paiement'     => ['required', Rule::enum(MoyenPaiement::class)],
            'reference_paiement' => ['nullable', 'string', 'max:100'],
        ], [
            'montant.max' => "Il ne reste que {$reste} $ à régler sur ce colis.",
        ]);

        $this->enregistrerVersement(
            $colis,
            (float) $donnees['montant'],
            MoyenPaiement::from($donnees['moyen_paiement']),
            $donnees['reference_paiement'] ?? null,
            $request->user()->id,
        );

        return new ColisResource(
            $colis->fresh([
                'client', 'envoi', 'historiques.utilisateur',
                'recuperation.pointRelais', 'recuperation.zoneLivraison',
                'versements.utilisateur',
            ])
        );
    }

    /**
     * Écrit le versement et fait passer le colis au statut PAYE s'il est soldé.
     *
     * Isolé dans une méthode publique parce que la clôture d'une mission de
     * livraison encaisse elle aussi (brique 5) : les deux chemins doivent
     * appliquer exactement la même règle, sinon un colis payé au livreur ne
     * changerait pas de statut comme un colis payé au bureau.
     */
    public function enregistrerVersement(
        Colis $colis,
        float $montant,
        MoyenPaiement $moyen,
        ?string $reference,
        string $utilisateurId,
    ): Paiement {
        return DB::transaction(function () use ($colis, $montant, $moyen, $reference, $utilisateurId) {
            $versement = Paiement::create([
                'colis_id'           => $colis->id,
                'utilisateur_id'     => $utilisateurId,
                'montant'            => $montant,
                'moyen_paiement'     => $moyen,
                'reference_paiement' => $reference,
            ]);

            // On relit les versements depuis la base : la collection déjà
            // chargée en mémoire ne contient pas celui qu'on vient d'écrire.
            $colis->load('versements');

            $solde = $colis->resteAPayer();

            $colis->historiques()->create([
                'ancien_statut'  => $colis->statut,
                'nouveau_statut' => $solde <= 0 ? StatutColis::PAYE : $colis->statut,
                'utilisateur_id' => $utilisateurId,
                'note'           => $solde <= 0
                    ? "Versement de {$montant} $ ({$moyen->value}) — colis soldé."
                    : "Versement de {$montant} $ ({$moyen->value}) — reste {$solde} $.",
            ]);

            // Un versement partiel ne fait pas avancer le colis : il resterait
            // faux de l'annoncer « payé » alors qu'il doit encore de l'argent.
            if ($solde <= 0 && $colis->statut !== StatutColis::PAYE) {
                $colis->update(['statut' => StatutColis::PAYE]);
            }

            return $versement;
        });
    }
}
