<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ColisResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                => $this->id,
            'referenceMelc'     => $this->reference_melc,
            'statut'            => $this->statut,
            'natureMarchandise' => $this->nature_marchandise,
            'quantite'          => $this->quantite,
            'poids'             => $this->poids,
            'fraisTransport'    => $this->frais_transport,
            'priorite'          => $this->priorite,
            'client'            => [
                'id'  => $this->client->id,
                'nom' => $this->client->nom,
            ],
            'envoi' => [
                'id'        => $this->envoi->id,
                'reference' => $this->envoi->reference,
            ],
            'creeLe'    => $this->created_at,
            'modifieLe' => $this->updated_at,
            // Inclus seulement quand la relation est chargée (endpoint détail)
            'historiques' => $this->whenLoaded('historiques', fn() =>
                $this->historiques->map(fn($h) => [
                    'id'            => $h->id,
                    'ancienStatut'  => $h->ancien_statut,
                    'nouveauStatut' => $h->nouveau_statut,
                    'note'          => $h->note,
                    'creeLe'        => $h->created_at,
                    'utilisateur'   => $h->relationLoaded('utilisateur') && $h->utilisateur
                        ? ['id' => $h->utilisateur->id, 'nom' => $h->utilisateur->nom]
                        : null,
                ])
            ),
            /**
             * L'état du règlement : les totaux calculés, puis le détail des
             * versements.
             *
             * Le découpage transport / récupération vient désormais du colis et
             * non du paiement — un versement partiel ne peut pas être réparti
             * entre les deux sans inventer une règle.
             */
            'paiement' => $this->whenLoaded('versements', fn() => [
                'statut'              => $this->statutPaiement(),
                'montantTransport'    => $this->frais_transport,
                'montantRecuperation' => $this->recuperation?->frais_recuperation ?? '0.00',
                'montantDu'           => number_format($this->montantDu(), 2, '.', ''),
                'montantPaye'         => number_format($this->montantPaye(), 2, '.', ''),
                'resteAPayer'         => number_format($this->resteAPayer(), 2, '.', ''),
                'versements'          => $this->versements->map(fn($v) => [
                    'id'                => $v->id,
                    'montant'           => $v->montant,
                    'moyenPaiement'     => $v->moyen_paiement,
                    'referencePaiement' => $v->reference_paiement,
                    'creeLe'            => $v->created_at,
                    'enregistrePar'     => $v->relationLoaded('utilisateur') && $v->utilisateur
                        ? $v->utilisateur->nom
                        : null,
                ]),
            ]),
            'recuperation' => $this->whenLoaded('recuperation', fn() =>
                $this->recuperation ? [
                    'mode'              => $this->recuperation->mode,
                    'fraisRecuperation' => $this->recuperation->frais_recuperation,
                    'adresseLivraison'  => $this->recuperation->adresse_livraison,
                    'pointRelais'       => $this->recuperation->relationLoaded('pointRelais') && $this->recuperation->pointRelais
                        ? [
                            'id'      => $this->recuperation->pointRelais->id,
                            'nom'     => $this->recuperation->pointRelais->nom,
                            'adresse' => $this->recuperation->pointRelais->adresse,
                          ]
                        : null,
                    'zoneLivraison'     => $this->recuperation->relationLoaded('zoneLivraison') && $this->recuperation->zoneLivraison
                        ? [
                            'id'  => $this->recuperation->zoneLivraison->id,
                            'nom' => $this->recuperation->zoneLivraison->nom,
                          ]
                        : null,
                ] : null
            ),
        ];
    }
}
