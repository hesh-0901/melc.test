<?php

namespace App\Models;

use App\Enums\Ville;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Client extends Model
{
    use HasUuids;

    protected $table = 'clients';

    protected $fillable = [
        'entreprise_id',
        'nom',
        'ville',
        'autre_ville',
    ];

    protected function casts(): array
    {
        return [
            'ville' => Ville::class,
        ];
    }

    public function entreprise(): BelongsTo
    {
        return $this->belongsTo(Entreprise::class);
    }

    public function codes(): HasMany
    {
        return $this->hasMany(CodeClient::class);
    }

    public function telephones(): HasMany
    {
        return $this->hasMany(Telephone::class);
    }

    public function colis(): HasMany
    {
        return $this->hasMany(Colis::class);
    }

    // Retourne le numéro de téléphone principal du client
    public function telephonePrincipal(): ?Telephone
    {
        return $this->telephones->firstWhere('principal', true);
    }
}
