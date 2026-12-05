<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                   => $this->id,
            'statut'               => $this->statut,
            // Déduite des colis, pas stockée. Voir Mission::priorite().
            'priorite'             => $this->priorite(),
            'client'               => [
                'id'  => $this->client->id,
                'nom' => $this->client->nom,
                // Le livreur doit pouvoir appeler avant d'arriver.
                'telephone' => $this->client->telephonePrincipal()?->numero,
            ],
            'adresseLivraison'     => $this->adresse_livraison,
            // Nuls tant que l'agent n'a pas posé le point sur la carte : l'app
            // mobile doit gérer ce cas et se rabattre sur l'adresse écrite.
            'latitude'             => $this->latitude,
            'longitude'            => $this->longitude,
            'zoneLivraison'        => $this->zoneLivraison
                ? ['id' => $this->zoneLivraison->id, 'nom' => $this->zoneLivraison->nom]
                : null,
            'livreur'              => [
                'id'  => $this->livreur->id,
                'nom' => $this->livreur->nom,
            ],
            'assigneePar'          => [
                'id'  => $this->assigneePar->id,
                'nom' => $this->assigneePar->nom,
            ],
            'paiementALaLivraison' => $this->paiement_a_la_livraison,
            'montantAEncaisser'    => $this->montantAEncaisser(),
            /**
             * Ce que valent les colis de la mission, et ce qui en a déjà été
             * réglé — au bureau comme au livreur. L'application en déduit le
             * badge « Non payé / Partiel / Payé » et le montant « Encaissé »
             * d'une mission livrée. Calculés, jamais stockés, comme l'état de
             * paiement d'un colis.
             */
            'montantDu'            => number_format($this->colis->sum(fn($c) => $c->montantDu()), 2, '.', ''),
            'montantPaye'          => number_format($this->colis->sum(fn($c) => $c->montantPaye()), 2, '.', ''),
            'motifRefus'           => $this->motif_refus,
            'motifEchec'           => $this->motif_echec,
            /**
             * Les preuves de la remise.
             *
             * `photo` n'est PAS l'image mais un simple indicateur : le cliché
             * se lit sur une route authentifiée (GET /missions/{id}/photo), et
             * l'inclure ici gonflerait chaque liste de missions de plusieurs
             * centaines de kilo-octets.
             *
             * `signature` est le tracé lui-même, assez léger pour voyager avec
             * la mission et se redessiner sans requête supplémentaire.
             */
            'preuves' => [
                'photo'          => $this->photo_preuve !== null,
                'signature'      => $this->signature,
                'colisScannes'   => $this->colis->filter(fn($c) => $c->pivot->scanne_le !== null)->count(),
                'colisTotal'     => $this->colis->count(),
            ],
            'proposeeLe'           => $this->proposee_le,
            'repondueLe'           => $this->repondue_le,
            'demarreeLe'           => $this->demarree_le,
            'termineeLe'           => $this->terminee_le,
            'certifieeLe'          => $this->certifiee_le,
            'certifieePar'         => $this->certifieePar
                ? ['id' => $this->certifieePar->id, 'nom' => $this->certifieePar->nom]
                : null,
            'colis'                => $this->colis->map(fn($c) => [
                'id'                => $c->id,
                'referenceMelc'     => $c->reference_melc,
                'natureMarchandise' => $c->nature_marchandise,
                'quantite'          => $c->quantite,
                'poids'             => $c->poids,
                'priorite'          => $c->priorite,
                'statut'            => $c->statut,
                // Null tant que le livreur ne l'a pas scanné sur place.
                'scanneLe'          => $c->pivot->scanne_le,
            ]),
            'creeLe'    => $this->created_at,
            'modifieLe' => $this->updated_at,
        ];
    }

    /**
     * Ce que le livreur doit réclamer en arrivant.
     *
     * C'est la somme des SOLDES, pas des montants dus : un colis déjà réglé
     * compte pour zéro, et un colis à moitié réglé ne compte que pour ce qui
     * reste. Une mission peut mélanger les trois cas.
     *
     * Vaut 0 quand l'agent n'a pas coché « paiement à la livraison ».
     */
    private function montantAEncaisser(): string
    {
        if (! $this->paiement_a_la_livraison) {
            return '0.00';
        }

        return number_format(
            $this->colis->sum(fn($colis) => $colis->resteAPayer()),
            2, '.', ''
        );
    }
}
