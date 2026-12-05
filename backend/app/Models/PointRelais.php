<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PointRelais extends Model
{
    use HasUuids;

    protected $table = 'points_relais';

    protected $fillable = [
        'entreprise_id',
        'nom',
        'adresse',
        'ville',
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
