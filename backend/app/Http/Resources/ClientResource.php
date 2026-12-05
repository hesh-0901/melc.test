<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'nom'        => $this->nom,
            'ville'      => $this->ville,
            'autreVille' => $this->autre_ville,
            'codes'      => $this->codes->pluck('code'),
            'telephones' => $this->telephones->map(fn($t) => [
                'id'        => $t->id,
                'numero'    => $t->numero,
                'principal' => $t->principal,
            ]),
            'creeLe' => $this->created_at,
        ];
    }
}
