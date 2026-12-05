<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ZoneLivraison extends Model
{
    use HasUuids;

    protected $table = 'zones_livraison';

    protected $fillable = [
        'entreprise_id',
        'nom',
        'description',
        'frais',
        'actif',
    ];

    protected $casts = [
        'frais' => 'decimal:2',
        'actif' => 'boolean',
    ];

    public function entreprise(): BelongsTo
    {
        return $this->belongsTo(Entreprise::class);
    }
}
