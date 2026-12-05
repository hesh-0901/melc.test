<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SequenceColis extends Model
{
    use HasUuids;

    protected $table = 'sequences_colis';

    public $timestamps = false;

    protected $fillable = [
        'entreprise_id',
        'annee',
        'compteur',
    ];

    public function entreprise(): BelongsTo
    {
        return $this->belongsTo(Entreprise::class);
    }
}
