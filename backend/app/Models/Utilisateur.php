<?php

namespace App\Models;

use App\Enums\Role;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class Utilisateur extends Authenticatable
{
    use HasApiTokens, HasUuids;

    protected $table = 'utilisateurs';

    protected $fillable = [
        'entreprise_id',
        'nom',
        'email',
        'mot_de_passe_hash',
        'role',
        'actif',
    ];

    protected $hidden = [
        'mot_de_passe_hash',
    ];

    protected function casts(): array
    {
        return [
            'role'  => Role::class,
            'actif' => 'boolean',
            'mot_de_passe_hash' => 'hashed',
        ];
    }

    // Laravel utilise ce nom de colonne pour l'authentification
    public function getAuthPasswordName(): string
    {
        return 'mot_de_passe_hash';
    }

    public function entreprise(): BelongsTo
    {
        return $this->belongsTo(Entreprise::class);
    }

    public function historiques(): HasMany
    {
        return $this->hasMany(HistoriqueStatutColis::class);
    }

    /** Les missions confiées à cet utilisateur, quand il est livreur. */
    public function missions(): HasMany
    {
        return $this->hasMany(Mission::class, 'livreur_id');
    }
}
