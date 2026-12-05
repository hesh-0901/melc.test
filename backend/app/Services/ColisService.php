<?php

namespace App\Services;

use App\Models\Entreprise;
use App\Models\SequenceColis;
use Illuminate\Support\Facades\DB;

class ColisService
{
    /**
     * Génère un numéro de suivi unique : MELC-2026-00001
     * Utilise une transaction avec verrou pour éviter les doublons en cas d'accès simultané.
     */
    public function genererReference(string $entrepriseId): string
    {
        return DB::transaction(function () use ($entrepriseId) {
            $annee = (int) date('Y');

            $sequence = SequenceColis::lockForUpdate()->firstOrCreate(
                ['entreprise_id' => $entrepriseId, 'annee' => $annee],
                ['compteur' => 0]
            );

            $sequence->increment('compteur');
            $sequence->refresh();

            $slug = strtoupper(Entreprise::find($entrepriseId)->slug);

            return sprintf('%s-%d-%05d', $slug, $annee, $sequence->compteur);
        });
    }
}
