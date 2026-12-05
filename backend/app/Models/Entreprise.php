<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Entreprise extends Model
{
    use HasUuids;

    protected $table = 'entreprises';

    protected $fillable = [
        'nom',
        'slug',
        'actif',
    ];

    protected function casts(): array
    {
        return [
            'actif' => 'boolean',
        ];
    }

    public function utilisateurs(): HasMany
    {
        return $this->hasMany(Utilisateur::class);
    }

    public function clients(): HasMany
    {
        return $this->hasMany(Client::class);
    }

    public function envois(): HasMany
    {
        return $this->hasMany(Envoi::class);
    }

    public function colis(): HasMany
    {
        return $this->hasMany(Colis::class);
    }

    public function sequencesColis(): HasMany
    {
        return $this->hasMany(SequenceColis::class);
    }
}
