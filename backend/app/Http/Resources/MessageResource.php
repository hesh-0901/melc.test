<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'    => $this->id,
            'texte' => $this->texte,

            // Le nom est indispensable côté livreur : « le bureau » n'existe
            // pas, c'est toujours quelqu'un qui répond, et savoir qui a dit
            // « livrez quand même » compte le jour où on en discute.
            'auteur' => [
                'id'   => $this->auteur->id,
                'nom'  => $this->auteur->nom,
                'role' => $this->auteur->role,
            ],

            // De quel côté vient le message. Calculé ici plutôt que dans les
            // applications : les deux clients en ont besoin pour placer la
            // bulle à droite ou à gauche, et une règle recopiée est une règle
            // qui finit par diverger.
            'duLivreur' => $this->vientDuLivreur(),

            // Nul sur le fil général. C'est ce qui distingue les deux sortes
            // de conversations, côté client comme côté serveur.
            'missionId' => $this->mission_id,
            'livreurId' => $this->livreur_id,

            'luLe'  => $this->lu_le,
            'creeLe' => $this->created_at,
        ];
    }
}
