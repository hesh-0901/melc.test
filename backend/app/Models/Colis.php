<?php

namespace App\Models;

use App\Enums\Priorite;
use App\Enums\StatutColis;
use App\Enums\StatutPaiement;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Colis extends Model
{
    use HasUuids;

    protected $table = 'colis';

    protected $fillable = [
        'entreprise_id',
        'envoi_id',
        'client_id',
        'reference_melc',
        'nature_marchandise',
        'quantite',
        'poids',
        'frais_transport',
        'priorite',
        'statut',
    ];

    protected function casts(): array
    {
        return [
            'statut'          => StatutColis::class,
            'priorite'        => Priorite::class,
            'poids'           => 'decimal:3',
            'frais_transport' => 'decimal:2',
        ];
    }

    public function entreprise(): BelongsTo
    {
        return $this->belongsTo(Entreprise::class);
    }

    public function envoi(): BelongsTo
    {
        return $this->belongsTo(Envoi::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function historiques(): HasMany
    {
        return $this->hasMany(HistoriqueStatutColis::class);
    }

    public function recuperation(): HasOne
    {
        return $this->hasOne(RecuperationColis::class);
    }

    /**
     * Les versements reçus pour ce colis, du plus ancien au plus récent.
     *
     * Au pluriel depuis que le paiement partiel est possible : le client règle
     * parfois une partie à la livraison et le reste au bureau.
     */
    public function versements(): HasMany
    {
        return $this->hasMany(Paiement::class)->orderBy('created_at');
    }

    // ─── L'état du règlement, toujours calculé, jamais stocké ────────────────

    /** Ce que le client doit en tout : le transport plus les frais de récupération. */
    public function montantDu(): float
    {
        return round(
            (float) $this->frais_transport
            + (float) ($this->recuperation?->frais_recuperation ?? 0),
            2,
        );
    }

    /**
     * Ce qui a déjà été versé.
     *
     * ⚠️ Suppose `versements` chargée : appelée sur une liste sans
     * `with('versements')`, elle déclencherait une requête par colis.
     */
    public function montantPaye(): float
    {
        return round((float) $this->versements->sum('montant'), 2);
    }

    /**
     * Ce qu'il reste à réclamer.
     *
     * Jamais négatif : un trop-perçu se règle entre humains, il n'a pas à
     * transformer une dette en avoir dans les totaux du tableau de bord.
     */
    public function resteAPayer(): float
    {
        return max(0, round($this->montantDu() - $this->montantPaye(), 2));
    }

    public function statutPaiement(): StatutPaiement
    {
        if ($this->montantPaye() <= 0) {
            return StatutPaiement::NON_PAYE;
        }

        return $this->resteAPayer() <= 0
            ? StatutPaiement::PAYE
            : StatutPaiement::PARTIEL;
    }

    public function estPaye(): bool
    {
        return $this->statutPaiement() === StatutPaiement::PAYE;
    }

    /**
     * Les missions de livraison où ce colis a figuré.
     *
     * Au pluriel : un colis refusé par un livreur repart dans une nouvelle
     * mission, et les deux restent visibles dans l'historique.
     */
    public function missions(): BelongsToMany
    {
        return $this->belongsToMany(Mission::class, 'colis_mission')
            ->withPivot('scanne_le')
            ->withTimestamps();
    }
}
