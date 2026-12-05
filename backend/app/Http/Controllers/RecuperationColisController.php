<?php

namespace App\Http\Controllers;

use App\Enums\ModeRecuperation;
use App\Enums\StatutColis;
use App\Http\Resources\ColisResource;
use App\Models\Colis;
use App\Models\PointRelais;
use App\Models\RecuperationColis;
use App\Models\ZoneLivraison;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RecuperationColisController extends Controller
{
    // Enregistre ou modifie le choix de récupération d'un colis.
    // Accessible depuis PREVENU ou RECUPERATION_CHOISIE.
    public function upsert(Request $request, string $colisId): ColisResource
    {
        $colis = Colis::where('entreprise_id', $request->user()->entreprise_id)
            ->findOrFail($colisId);

        if (!in_array($colis->statut, [StatutColis::PREVENU, StatutColis::RECUPERATION_CHOISIE])) {
            abort(422, 'Le choix de récupération ne peut être enregistré qu\'à partir du statut PREVENU.');
        }

        $donnees = $request->validate([
            'mode'              => ['required', Rule::enum(ModeRecuperation::class)],
            'point_relais_id'   => [
                Rule::requiredIf($request->mode === ModeRecuperation::POINT_RELAIS->value),
                'nullable', 'uuid',
            ],
            'zone_livraison_id' => [
                Rule::requiredIf($request->mode === ModeRecuperation::DOMICILE->value),
                'nullable', 'uuid',
            ],
            'adresse_livraison' => ['nullable', 'string', 'max:500'],
        ]);

        $mode = ModeRecuperation::from($donnees['mode']);
        $frais = 0;

        if ($mode === ModeRecuperation::POINT_RELAIS) {
            $point = PointRelais::where('entreprise_id', $request->user()->entreprise_id)
                ->findOrFail($donnees['point_relais_id']);
            $frais = $point->frais;
            $donnees['zone_livraison_id'] = null;
            $donnees['adresse_livraison'] = null;
        } elseif ($mode === ModeRecuperation::DOMICILE) {
            $zone = ZoneLivraison::where('entreprise_id', $request->user()->entreprise_id)
                ->findOrFail($donnees['zone_livraison_id']);
            $frais = $zone->frais;
            $donnees['point_relais_id'] = null;
        } else {
            // ENTREPOT : gratuit, pas de relation
            $donnees['point_relais_id']   = null;
            $donnees['zone_livraison_id'] = null;
            $donnees['adresse_livraison'] = null;
        }

        RecuperationColis::updateOrCreate(
            ['colis_id' => $colis->id],
            [
                'mode'               => $donnees['mode'],
                'point_relais_id'    => $donnees['point_relais_id'] ?? null,
                'zone_livraison_id'  => $donnees['zone_livraison_id'] ?? null,
                'adresse_livraison'  => $donnees['adresse_livraison'] ?? null,
                'frais_recuperation' => $frais,
            ]
        );

        // Première fois : avancer à RECUPERATION_CHOISIE et créer l'historique
        if ($colis->statut === StatutColis::PREVENU) {
            $colis->update(['statut' => StatutColis::RECUPERATION_CHOISIE]);
            $colis->historiques()->create([
                'ancien_statut'  => StatutColis::PREVENU,
                'nouveau_statut' => StatutColis::RECUPERATION_CHOISIE,
                'utilisateur_id' => $request->user()->id,
                'note'           => 'Choix de récupération enregistré.',
            ]);
        }

        return new ColisResource(
            $colis->load(['client', 'envoi', 'historiques.utilisateur', 'recuperation.pointRelais', 'recuperation.zoneLivraison'])
        );
    }
}
