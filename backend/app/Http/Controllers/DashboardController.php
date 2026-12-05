<?php

namespace App\Http\Controllers;

use App\Enums\StatutColis;
use App\Models\Client;
use App\Models\Colis;
use App\Models\Paiement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function stats(Request $request): JsonResponse
    {
        $entrepriseId = $request->user()->entreprise_id;

        // Comptage par statut
        $comptagesRaw = Colis::where('entreprise_id', $entrepriseId)
            ->selectRaw('statut, count(*) as total')
            ->groupBy('statut')
            ->pluck('total', 'statut');

        $colisParStatut = collect(StatutColis::cases())
            ->mapWithKeys(fn($s) => [$s->value => (int) ($comptagesRaw[$s->value] ?? 0)])
            ->toArray();

        $totalClients = Client::where('entreprise_id', $entrepriseId)->count();

        // Colis créés par jour sur les 30 derniers jours
        $colisParJour = Colis::where('entreprise_id', $entrepriseId)
            ->where('created_at', '>=', now()->subDays(29)->startOfDay())
            ->selectRaw("DATE(created_at) as jour, COUNT(*) as total")
            ->groupBy('jour')
            ->orderBy('jour')
            ->pluck('total', 'jour');

        // Paiements par jour sur les 30 derniers jours
        $paiementsParJour = Paiement::whereHas('colis', fn($q) =>
            $q->where('entreprise_id', $entrepriseId)
        )
            ->where('created_at', '>=', now()->subDays(29)->startOfDay())
            // Somme des versements du jour : un colis réglé en deux fois
            // apparaît donc sur les deux journées, chacune pour sa part. C'est
            // bien ce qu'on veut d'une courbe d'encaissement — elle suit
            // l'argent qui rentre, pas les colis qui se soldent.
            ->selectRaw("DATE(created_at) as jour, SUM(montant) as total")
            ->groupBy('jour')
            ->orderBy('jour')
            ->pluck('total', 'jour');

        // Construire un tableau complet sur 30 jours (avec 0 si aucun colis/paiement ce jour)
        $tendance = [];
        for ($i = 29; $i >= 0; $i--) {
            $date = now()->subDays($i)->toDateString();
            $tendance[] = [
                'date'      => $date,
                'colis'     => (int) ($colisParJour[$date] ?? 0),
                'encaisse'  => (float) ($paiementsParJour[$date] ?? 0),
            ];
        }

        return response()->json([
            'colisParStatut' => $colisParStatut,
            'totalClients'   => $totalClients,
            'totalColis'     => array_sum($colisParStatut),
            'tendance'       => $tendance,
        ]);
    }
}
