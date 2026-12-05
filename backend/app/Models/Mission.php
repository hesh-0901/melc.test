<?php

namespace App\Models;

use App\Enums\Priorite;
use App\Enums\StatutMission;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Une livraison à une adresse, confiée à un livreur.
 *
 * Une mission regroupe tous les colis d'un même client à livrer au même
 * endroit : le livreur se déplace une fois, scanne les colis, prend une photo
 * et fait signer une fois.
 */
class Mission extends Model
{
    use HasUuids;

    protected $table = 'missions';

    protected $fillable = [
        'entreprise_id',
        'client_id',
        'adresse_livraison',
        'latitude',
        'longitude',
        'zone_livraison_id',
        'livreur_id',
        'assignee_par_id',
        'statut',
        'paiement_a_la_livraison',
        'motif_refus',
        'motif_echec',
        'proposee_le',
        'repondue_le',
        'demarree_le',
        'terminee_le',
        'photo_preuve',
        'signature',
        'certifiee_le',
        'certifiee_par_id',
    ];

    protected function casts(): array
    {
        return [
            'statut'                  => StatutMission::class,
            'paiement_a_la_livraison' => 'boolean',
            'latitude'                => 'decimal:8',
            'longitude'               => 'decimal:8',
            'proposee_le'             => 'datetime',
            'repondue_le'             => 'datetime',
            'demarree_le'             => 'datetime',
            'terminee_le'             => 'datetime',
            'certifiee_le'            => 'datetime',
        ];
    }

    public function entreprise(): BelongsTo
    {
        return $this->belongsTo(Entreprise::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function zoneLivraison(): BelongsTo
    {
        return $this->belongsTo(ZoneLivraison::class);
    }

    public function livreur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'livreur_id');
    }

    public function assigneePar(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'assignee_par_id');
    }

    /** L'agent qui a contrôlé la mission une fois terminée. */
    public function certifieePar(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'certifiee_par_id');
    }

    /**
     * Les colis de la mission.
     *
     * `withPivot('scanne_le')` expose la date de scan de chaque colis : sans
     * elle, on saurait quels colis sont dans la mission mais pas lesquels ont
     * été scannés à l'arrivée.
     */
    public function colis(): BelongsToMany
    {
        return $this->belongsToMany(Colis::class, 'colis_mission')
            ->withPivot('scanne_le')
            ->withTimestamps();
    }

    /** Les missions qui mobilisent encore le livreur. */
    public function scopeEnCours(Builder $query): Builder
    {
        return $query->whereIn('statut', StatutMission::enCours());
    }

    /**
     * La priorité de la mission : Express dès qu'un seul de ses colis l'est.
     *
     * Déduite plutôt que stockée — une valeur recopiée finirait par mentir le
     * jour où un colis change de mission.
     *
     * ⚠️ Suppose la relation `colis` déjà chargée : appelée sur une liste sans
     * `with('colis')`, elle déclencherait une requête par mission.
     */
    public function priorite(): Priorite
    {
        return $this->colis->contains(fn($c) => $c->priorite === Priorite::EXPRESS)
            ? Priorite::EXPRESS
            : Priorite::STANDARD;
    }
}
