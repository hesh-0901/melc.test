<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LivreurResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Compté par la requête (withCount), jamais saisi à la main : un
        // interrupteur « je suis disponible » finirait toujours par rester sur
        // la mauvaise position.
        $enCours = (int) ($this->missions_en_cours_count ?? 0);

        return [
            'id'              => $this->id,
            'nom'             => $this->nom,
            'email'           => $this->email,
            'missionsEnCours' => $enCours,
            'libre'           => $enCours === 0,
        ];
    }
}
