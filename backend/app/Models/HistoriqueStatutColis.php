<?php

namespace App\Models;

use App\Enums\StatutColis;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HistoriqueStatutColis extends Model
{
    use HasUuids;

    protected $table = 'historique_statut_colis';

    // l'historique est immuable : on ne le modifie jamais, on y ajoute seulement
    public $timestamps = false;

    protected $fillable = [
        'colis_id',
        'ancien_statut',
        'nouveau_statut',
        'utilisateur_id',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'ancien_statut'  => StatutColis::class,
            'nouveau_statut' => StatutColis::class,
            'created_at'     => 'datetime',
        ];
    }

    public function colis(): BelongsTo
    {
        return $this->belongsTo(Colis::class);
    }

    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class);
    }
}
