<?php

namespace App\Http\Controllers;

use App\Enums\StatutColis;
use App\Models\Colis;
use App\Models\Paiement;
use App\Models\RecuperationColis;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RapportController extends Controller
{
    // KPIs agrégés pour la période
    public function stats(Request $request): JsonResponse
    {
        $request->validate([
            'du' => ['required', 'date'],
            'au' => ['required', 'date', 'after_or_equal:du'],
        ]);

        $entrepriseId = $request->user()->entreprise_id;
        $du = $request->du . ' 00:00:00';
        $au = $request->au . ' 23:59:59';

        // Colis créés sur la période
        $colisQuery = Colis::where('entreprise_id', $entrepriseId)
            ->whereBetween('created_at', [$du, $au]);

        $totalColis   = $colisQuery->count();
        $colisLivres  = (clone $colisQuery)->whereIn('statut', [
            StatutColis::REMIS->value, StatutColis::CLOTURE->value
        ])->count();
        $colisEnCours = $totalColis - $colisLivres;

        // Paiements encaissés sur la période
        $paiementsQuery = Paiement::whereHas('colis', fn($q) =>
            $q->where('entreprise_id', $entrepriseId)
        )->whereBetween('created_at', [$du, $au]);

        $totalEncaisse = (clone $paiementsQuery)->sum('montant');
        $nbPaiements   = (clone $paiementsQuery)->count();
        $nbCash        = (clone $paiementsQuery)->where('moyen_paiement', 'CASH')->count();
        $nbMobileMoney = (clone $paiementsQuery)->where('moyen_paiement', 'MOBILE_MONEY')->count();

        /**
         * Le partage transport / récupération vient désormais des COLIS et non
         * des versements.
         *
         * ⚠️ Il ne s'additionne donc plus à `totalEncaisse` : ce sont deux
         * mesures différentes. « Encaissé » est l'argent réellement reçu sur la
         * période ; « facturé » est ce que valent les colis créés sur la même
         * période. Avec le paiement partiel, les deux ne peuvent plus coïncider
         * — et les confondre donnerait des rapports faux.
         */
        $totalTransport    = (clone $colisQuery)->sum('frais_transport');
        $totalRecuperation = (float) RecuperationColis::whereIn(
            'colis_id', (clone $colisQuery)->select('id')
        )->sum('frais_recuperation');

        return response()->json([
            'periode' => ['du' => $request->du, 'au' => $request->au],
            'colis' => [
                'total'    => $totalColis,
                'livres'   => $colisLivres,
                'enCours'  => $colisEnCours,
            ],
            'paiements' => [
                // Nombre de VERSEMENTS, pas de colis payés : un colis réglé en
                // deux fois en compte deux.
                'total'             => $nbPaiements,
                'totalEncaisse'     => number_format((float) $totalEncaisse, 2, '.', ''),
                // Ce que valent les colis de la période — à ne pas confondre
                // avec ce qui a été encaissé (voir plus haut).
                'totalTransport'    => number_format((float) $totalTransport, 2, '.', ''),
                'totalRecuperation' => number_format((float) $totalRecuperation, 2, '.', ''),
                'cash'              => $nbCash,
                'mobileMoney'       => $nbMobileMoney,
            ],
        ]);
    }

    // Liste détaillée des colis pour la période (pour export)
    public function colis(Request $request): JsonResponse
    {
        $request->validate([
            'du' => ['required', 'date'],
            'au' => ['required', 'date', 'after_or_equal:du'],
        ]);

        $entrepriseId = $request->user()->entreprise_id;
        $du = $request->du . ' 00:00:00';
        $au = $request->au . ' 23:59:59';

        $colis = Colis::where('entreprise_id', $entrepriseId)
            ->whereBetween('created_at', [$du, $au])
            ->with(['client', 'envoi', 'versements', 'recuperation.pointRelais', 'recuperation.zoneLivraison'])
            ->orderBy('created_at', 'desc')
            ->get();

        $data = $colis->map(fn($c) => [
            'referenceMelc'      => $c->reference_melc,
            'client'             => $c->client->nom,
            'envoi'              => $c->envoi->reference,
            'natureMarchandise'  => $c->nature_marchandise,
            'quantite'           => $c->quantite,
            'poids'              => $c->poids,
            'statut'             => $c->statut->value,
            'fraisTransport'     => $c->frais_transport,
            'modeRecuperation'   => $c->recuperation?->mode->value ?? null,
            'fraisRecuperation'  => $c->recuperation?->frais_recuperation ?? '0.00',
            // Le colis peut avoir reçu plusieurs versements : on donne l'état
            // du règlement et les totaux, plus la date du DERNIER versement.
            'montantDu'          => number_format($c->montantDu(), 2, '.', ''),
            'montantPaye'        => number_format($c->montantPaye(), 2, '.', ''),
            'resteAPayer'        => number_format($c->resteAPayer(), 2, '.', ''),
            'statutPaiement'     => $c->statutPaiement()->value,
            'nombreVersements'   => $c->versements->count(),
            // Les moyens réellement utilisés, sans doublon : « CASH » ou
            // « CASH, MOBILE_MONEY » si le client a mélangé.
            'moyenPaiement'      => $c->versements->pluck('moyen_paiement')
                ->map(fn($m) => $m->value)->unique()->join(', ') ?: null,
            'referencePaiement'  => $c->versements->pluck('reference_paiement')
                ->filter()->join(', ') ?: null,
            'datePaiement'       => $c->versements->last()?->created_at?->toDateString(),
            'creeLe'             => $c->created_at->toDateString(),
        ]);

        return response()->json(['data' => $data]);
    }
}
