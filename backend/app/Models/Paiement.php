<?php

namespace App\Models;

use App\Enums\MoyenPaiement;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Un versement reçu pour un colis.
 *
 * Un colis peut en recevoir plusieurs : le client règle une partie à la
 * livraison et le reste au bureau, par exemple. C'est la somme des versements,
 * comparée aux frais du colis, qui dit s'il est payé — voir
 * Colis::statutPaiement().
 *
 * Le montant n'est pas découpé entre transport et récupération : répartir un
 * versement partiel entre les deux serait arbitraire. Le détail des frais vit
 * sur le colis.
 */
class Paiement extends Model
{
    use HasUuids;

    protected $table = 'paiements';

    protected $fillable = [
        'colis_id',
        'utilisateur_id',
        'montant',
        'moyen_paiement',
        'reference_paiement',
    ];

    protected $casts = [
        'moyen_paiement' => MoyenPaiement::class,
        'montant'        => 'decimal:2',
    ];

    public function colis(): BelongsTo
    {
        return $this->belongsTo(Colis::class);
    }

    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class);
    }
}
