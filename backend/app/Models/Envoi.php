<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Envoi extends Model
{
    use HasUuids;

    protected $table = 'envois';

    protected $fillable = [
        'entreprise_id',
        'reference',
        'date_import',
    ];

    protected function casts(): array
    {
        return [
            'date_import' => 'date',
        ];
    }

    public function entreprise(): BelongsTo
    {
        return $this->belongsTo(Entreprise::class);
    }

    public function colis(): HasMany
    {
        return $this->hasMany(Colis::class);
    }
}
