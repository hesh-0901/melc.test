<?php

namespace App\Http\Controllers;

use App\Enums\MoyenPaiement;
use App\Enums\Role;
use App\Enums\StatutColis;
use App\Enums\StatutMission;
use App\Http\Resources\MissionResource;
use App\Models\Mission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * L'arrivée chez le client : les trois preuves, puis la clôture.
 *
 * Le parcours, dans l'ordre :
 *   1. scanner()   — chaque colis de la mission, un par un
 *   2. photo()     — une preuve visuelle de la remise
 *   3. signature() — le tracé du doigt du client
 *   4. livrer()    — clôture, avec l'encaissement s'il y a lieu
 *
 * Chaque étape est enregistrée dès qu'elle est faite, et non gardée pour la
 * fin : si l'application se ferme ou que le téléphone s'éteint entre la photo
 * et la signature, le livreur reprend là où il s'était arrêté au lieu de tout
 * recommencer devant le client.
 *
 * `echouer()` est la sortie de secours quand la remise n'a pas lieu.
 */
class LivraisonController extends Controller
{
    public function __construct(private PaiementController $paiements) {}

    /** Où les preuves sont rangées. Voir `photo()` pour la lecture. */
    private const DISQUE = 'local';

    /**
     * Étape 1 — le livreur scanne un colis de la mission.
     *
     * On accepte la RÉFÉRENCE lue sur l'étiquette plutôt qu'un identifiant :
     * c'est ce que la caméra donne, et ça évite à l'application de traduire
     * elle-même une étiquette en colis.
     */
    public function scanner(Request $request, string $id): MissionResource
    {
        $mission = $this->missionEnCours($request, $id);

        $donnees = $request->validate([
            'reference' => ['required', 'string', 'max:100'],
        ]);

        $reference = mb_strtoupper(trim($donnees['reference']));

        $colis = $mission->colis->first(
            fn($c) => mb_strtoupper($c->reference_melc) === $reference
        );

        // Même message que le scanner de l'onglet dédié : le livreur qui lit
        // l'étiquette d'un colis d'une AUTRE mission doit comprendre que le
        // colis existe mais n'est pas celui qu'il livre ici.
        if (! $colis) {
            abort(422, 'Ce colis ne fait pas partie de cette mission.');
        }

        if ($colis->pivot->scanne_le) {
            abort(422, "Le colis {$colis->reference_melc} a déjà été scanné.");
        }

        $mission->colis()->updateExistingPivot($colis->id, ['scanne_le' => now()]);

        return new MissionResource($mission->fresh(MissionController::RELATIONS));
    }

    /**
     * Étape 2 — la photo de la remise.
     *
     * Remplacée si elle est renvoyée : le livreur qui trouve son cliché flou
     * doit pouvoir en reprendre un sans que l'ancien traîne sur le disque.
     */
    public function photo(Request $request, string $id): MissionResource
    {
        $mission = $this->missionEnCours($request, $id);

        $request->validate([
            // 4 Mo : l'application réduit déjà la photo avant de l'envoyer, donc
            // une image plus lourde signale un problème, pas un besoin.
            'photo' => ['required', 'image', 'mimes:jpeg,jpg,png', 'max:4096'],
        ]);

        $ancienne = $mission->photo_preuve;

        $chemin = $request->file('photo')->store("missions/{$mission->id}", self::DISQUE);

        $mission->update(['photo_preuve' => $chemin]);

        if ($ancienne && $ancienne !== $chemin) {
            Storage::disk(self::DISQUE)->delete($ancienne);
        }

        return new MissionResource($mission->fresh(MissionController::RELATIONS));
    }

    /**
     * Étape 3 — la signature du client.
     *
     * Reçue comme un tracé vectoriel (une suite de segments), pas comme une
     * image : quelques kilo-octets au lieu de plusieurs centaines, ce qui passe
     * même sur une connexion faible, et un rendu net à toutes les tailles.
     */
    public function signature(Request $request, string $id): MissionResource
    {
        $mission = $this->missionEnCours($request, $id);

        $donnees = $request->validate([
            // Le plafond protège la base d'un tracé anormal (un doigt resté
            // appuyé pendant une minute) sans gêner une vraie signature.
            'signature' => ['required', 'string', 'min:10', 'max:100000'],
        ]);

        $mission->update(['signature' => $donnees['signature']]);

        return new MissionResource($mission->fresh(MissionController::RELATIONS));
    }

    /**
     * Étape 4 — la clôture.
     *
     * Refusée tant que les trois preuves ne sont pas réunies. C'est tout
     * l'intérêt de la procédure : sans cette vérification, « scanner, photo,
     * signature » ne serait qu'une suggestion d'écran, contournable en
     * appelant l'API directement.
     */
    public function livrer(Request $request, string $id): MissionResource
    {
        $mission = $this->missionEnCours($request, $id);

        $this->exigerLesTroisPreuves($mission);

        $donnees = $request->validate([
            // Facultatif : le client peut ne rien payer sur place (« je passerai
            // au bureau »). Le colis part quand même, et son solde reste dû et
            // visible au back-office.
            'montant'            => ['nullable', 'numeric', 'min:0.01'],
            'moyen_paiement'     => ['required_with:montant', Rule::enum(MoyenPaiement::class)],
            'reference_paiement' => ['nullable', 'string', 'max:100'],
        ]);

        $montant = isset($donnees['montant']) ? (float) $donnees['montant'] : 0.0;

        if ($montant > 0 && ! $mission->paiement_a_la_livraison) {
            abort(422, 'Cette mission ne prévoit pas d\'encaissement : les colis sont déjà réglés.');
        }

        $aEncaisser = $mission->colis->sum(fn($c) => $c->resteAPayer());

        if ($montant > $aEncaisser) {
            abort(422, "Il n'y a que {$aEncaisser} $ à encaisser sur cette mission.");
        }

        DB::transaction(function () use ($mission, $montant, $donnees, $request) {
            if ($montant > 0) {
                $this->repartirEncaissement(
                    $mission,
                    $montant,
                    MoyenPaiement::from($donnees['moyen_paiement']),
                    $donnees['reference_paiement'] ?? null,
                    $request->user()->id,
                );
            }

            foreach ($mission->colis as $colis) {
                $ancien = $colis->statut;

                // REMIS quel que soit le solde : le colis est bien entre les
                // mains du client. Un reste à payer se règle au bureau, il ne
                // fait pas revenir la marchandise.
                $colis->update(['statut' => StatutColis::REMIS]);

                $colis->historiques()->create([
                    'ancien_statut'  => $ancien,
                    'nouveau_statut' => StatutColis::REMIS,
                    'utilisateur_id' => $request->user()->id,
                    'note'           => "Remis au client par {$request->user()->nom}.",
                ]);
            }

            $mission->update([
                'statut'      => StatutMission::LIVREE,
                'terminee_le' => now(),
            ]);
        });

        return new MissionResource($mission->fresh(MissionController::RELATIONS));
    }

    /**
     * La sortie de secours : la remise n'a pas eu lieu.
     *
     * Client absent, adresse introuvable, colis refusé. La mission se ferme
     * avec son motif, les colis ne bougent pas, et l'agent voit qu'il faut
     * reprogrammer. Aucune preuve n'est exigée : il n'y a rien à prouver.
     */
    public function echouer(Request $request, string $id): MissionResource
    {
        $mission = $this->missionEnCours($request, $id);

        $donnees = $request->validate([
            // Obligatoire : « échouée » sans raison ne dit rien à l'agent qui
            // devra décider quoi faire du colis.
            'motif' => ['required', 'string', 'min:3', 'max:500'],
        ]);

        $mission->update([
            'statut'      => StatutMission::ECHOUEE,
            'motif_echec' => $donnees['motif'],
            'terminee_le' => now(),
        ]);

        return new MissionResource($mission->fresh(MissionController::RELATIONS));
    }

    /**
     * L'agent accuse réception d'une mission terminée.
     *
     * 💡 C'est la boucle qui se referme : le livreur a fait sa remise, un
     * humain du bureau regarde les preuves et valide. Sans cette étape, une
     * mission livrée se noierait dans la liste et personne ne saurait dire si
     * quelqu'un l'a réellement contrôlée.
     *
     * Vaut aussi pour les missions refusées et échouées : elles demandent une
     * décision (reprogrammer, rappeler le client), et tant qu'elles ne sont pas
     * certifiées elles restent en tête de liste pour qu'on ne les oublie pas.
     */
    public function certifier(Request $request, string $id): MissionResource
    {
        $mission = Mission::where('entreprise_id', $request->user()->entreprise_id)
            ->with(MissionController::RELATIONS)
            ->findOrFail($id);

        if (! $mission->statut->estTerminee()) {
            abort(422, 'Cette mission est encore en cours : il n\'y a rien à certifier.');
        }

        if ($mission->certifiee_le) {
            abort(422, 'Cette mission a déjà été certifiée.');
        }

        $mission->update([
            'certifiee_le'     => now(),
            'certifiee_par_id' => $request->user()->id,
        ]);

        return new MissionResource($mission->fresh(MissionController::RELATIONS));
    }

    /**
     * Sert la photo de preuve.
     *
     * Passe par une route authentifiée, jamais par une adresse publique : ces
     * clichés montrent le domicile de tes clients.
     */
    public function voirPhoto(Request $request, string $id): StreamedResponse
    {
        $mission = Mission::where('entreprise_id', $request->user()->entreprise_id)
            ->findOrFail($id);

        if ($request->user()->role === Role::LIVREUR && $mission->livreur_id !== $request->user()->id) {
            abort(403, 'Cette mission ne vous est pas assignée.');
        }

        if (! $mission->photo_preuve || ! Storage::disk(self::DISQUE)->exists($mission->photo_preuve)) {
            abort(404, 'Aucune photo pour cette mission.');
        }

        return Storage::disk(self::DISQUE)->response($mission->photo_preuve);
    }

    // ─── Vérifications ───────────────────────────────────────────────────────

    /**
     * La mission doit être en route, et appartenir à celui qui agit.
     *
     * Exiger EN_COURS n'est pas une formalité : cela garantit que le livreur a
     * accepté puis démarré, donc que les preuves correspondent bien à un
     * déplacement réel et non à une mission remplie depuis le dépôt.
     */
    private function missionEnCours(Request $request, string $id): Mission
    {
        $mission = Mission::where('entreprise_id', $request->user()->entreprise_id)
            ->with(MissionController::RELATIONS)
            ->findOrFail($id);

        if ($mission->livreur_id !== $request->user()->id) {
            abort(403, 'Seul le livreur assigné peut effectuer la remise.');
        }

        if ($mission->statut !== StatutMission::EN_COURS) {
            abort(422, 'La remise ne peut se faire que sur une mission démarrée.');
        }

        return $mission;
    }

    private function exigerLesTroisPreuves(Mission $mission): void
    {
        $nonScannes = $mission->colis->filter(fn($c) => $c->pivot->scanne_le === null);

        if ($nonScannes->isNotEmpty()) {
            $refs = $nonScannes->pluck('reference_melc')->join(', ');
            abort(422, "Colis pas encore scannés : {$refs}.");
        }

        if (! $mission->photo_preuve) {
            abort(422, 'La photo de la remise manque.');
        }

        if (! $mission->signature) {
            abort(422, 'La signature du client manque.');
        }
    }

    /**
     * Répartit une somme encaissée sur les colis de la mission.
     *
     * 💡 Le client paie une somme pour la livraison entière, pas colis par
     * colis. On l'applique donc dans l'ordre, en soldant chaque colis avant de
     * passer au suivant : un versement de 60 $ sur deux colis devant 50 $ et
     * 30 $ solde le premier et laisse 20 $ dus sur le second. C'est la
     * répartition qui produit le plus de colis soldés, donc la plus lisible
     * pour l'agent comme pour le client.
     *
     * Chaque part passe par PaiementController::enregistrerVersement, le même
     * chemin que l'encaissement au bureau : un colis payé au livreur change
     * donc de statut exactement comme un colis payé au comptoir.
     */
    private function repartirEncaissement(
        Mission $mission,
        float $montant,
        MoyenPaiement $moyen,
        ?string $reference,
        string $utilisateurId,
    ): void {
        $restant = $montant;

        foreach ($mission->colis as $colis) {
            if ($restant <= 0) {
                break;
            }

            $du = $colis->resteAPayer();

            if ($du <= 0) {
                continue;
            }

            $part = min($restant, $du);

            $this->paiements->enregistrerVersement(
                $colis, $part, $moyen, $reference, $utilisateurId
            );

            $restant = round($restant - $part, 2);
        }
    }
}
