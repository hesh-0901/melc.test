<?php

namespace App\Models;

use App\Enums\ModeRecuperation;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecuperationColis extends Model
{
    use HasUuids;

    protected $table = 'recuperations_colis';

    protected $fillable = [
        'colis_id',
        'mode',
        'point_relais_id',
        'zone_livraison_id',
        'adresse_livraison',
        'frais_recuperation',
    ];

    protected $casts = [
        'mode'               => ModeRecuperation::class,
        'frais_recuperation' => 'decimal:2',
    ];

    public function colis(): BelongsTo
    {
        return $this->belongsTo(Colis::class);
    }

    public function pointRelais(): BelongsTo
    {
        return $this->belongsTo(PointRelais::class);
    }

    public function zoneLivraison(): BelongsTo
    {
        return $this->belongsTo(ZoneLivraison::class);
    }
}
