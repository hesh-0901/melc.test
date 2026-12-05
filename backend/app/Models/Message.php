<?php

namespace App\Models;

use App\Enums\Role;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Un message échangé entre un livreur et le bureau.
 *
 * Deux sortes de fils, distingués par `mission_id` : celui d'une livraison
 * précise, ou le fil général du livreur. Voir la migration pour le détail.
 */
class Message extends Model
{
    use HasUuids;

    protected $table = 'messages';

    protected $fillable = [
        'entreprise_id',
        'mission_id',
        'livreur_id',
        'auteur_id',
        'texte',
        'lu_le',
        'lu_par_id',
    ];

    protected function casts(): array
    {
        return [
            'lu_le' => 'datetime',
        ];
    }

    public function mission(): BelongsTo
    {
        return $this->belongsTo(Mission::class);
    }

    /** Le livreur dont c'est le fil — pas forcément l'auteur du message. */
    public function livreur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'livreur_id');
    }

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'auteur_id');
    }

    public function luPar(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'lu_par_id');
    }

    /**
     * De quel côté vient ce message.
     *
     * 💡 On se fie au RÔLE de l'auteur, pas à « auteur_id === livreur_id ».
     * Les deux se confondent presque toujours, mais pas quand un agent écrit
     * sur son propre fil — cas qui n'arrive pas aujourd'hui, et qu'on ne veut
     * pas voir se glisser en silence le jour où un livreur sera promu agent.
     */
    public function vientDuLivreur(): bool
    {
        return $this->auteur->role === Role::LIVREUR;
    }

    // ─── Filtres de lecture ──────────────────────────────────────────────────

    /**
     * Les messages d'un fil précis.
     *
     * ⚠️ `whereNull` plutôt que `where('mission_id', null)` : en SQL, l'égalité
     * avec NULL n'est jamais vraie, et le fil général reviendrait vide sans
     * qu'aucune erreur ne le signale.
     */
    public function scopeDuFil(Builder $requete, string $livreurId, ?string $missionId): Builder
    {
        return $requete
            ->where('livreur_id', $livreurId)
            ->when(
                $missionId === null,
                fn($q) => $q->whereNull('mission_id'),
                fn($q) => $q->where('mission_id', $missionId),
            );
    }

    /**
     * Les messages que le camp d'en face n'a pas encore vus.
     *
     * `$role` est celui de CELUI QUI REGARDE : un livreur compte les messages
     * du bureau, le bureau compte ceux des livreurs. Sans cette distinction,
     * chacun compterait ses propres messages comme non lus.
     */
    public function scopeNonLusPour(Builder $requete, Role $role): Builder
    {
        return $requete
            ->whereNull('lu_le')
            ->whereHas('auteur', fn($q) => $role === Role::LIVREUR
                ? $q->where('role', '!=', Role::LIVREUR)
                : $q->where('role', Role::LIVREUR));
    }
}
