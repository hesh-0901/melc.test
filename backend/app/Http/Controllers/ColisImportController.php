<?php

namespace App\Http\Controllers;

use App\Enums\Priorite;
use App\Enums\StatutColis;
use App\Http\Resources\ColisResource;
use App\Models\Client;
use App\Models\CodeClient;
use App\Models\Colis;
use App\Models\Envoi;
use App\Services\ColisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ColisImportController extends Controller
{
    public function __construct(private ColisService $colisService) {}

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'lignes'                          => ['required', 'array', 'min:1', 'max:500'],
            'lignes.*.envoi_reference'        => ['required', 'string'],
            'lignes.*.client'                 => ['required', 'string'],
            'lignes.*.nature_marchandise'     => ['required', 'string'],
            'lignes.*.quantite'               => ['required', 'integer', 'min:1'],
            'lignes.*.poids'                  => ['required', 'numeric', 'min:0'],
            'lignes.*.frais_transport'        => ['required', 'numeric', 'min:0'],
            // Colonne facultative du fichier : absente = STANDARD.
            'lignes.*.priorite'               => ['nullable', Rule::enum(Priorite::class)],
        ]);

        $entrepriseId = $request->user()->entreprise_id;
        $resultats    = [];
        $totalOk      = 0;
        $totalErreurs = 0;

        // Cache des envois déjà trouvés/créés dans cette requête
        $envoiCache = [];

        DB::transaction(function () use ($request, $entrepriseId, &$resultats, &$totalOk, &$totalErreurs, &$envoiCache) {
            foreach ($request->lignes as $i => $ligne) {
                $numLigne = $i + 1;

                // Résoudre le client : d'abord par code, ensuite par nom exact
                $client = $this->trouverClient($ligne['client'], $entrepriseId);

                if (!$client) {
                    $resultats[] = [
                        'ligne'   => $numLigne,
                        'statut'  => 'erreur',
                        'message' => "Client introuvable : \"{$ligne['client']}\"",
                    ];
                    $totalErreurs++;
                    continue;
                }

                // Trouver ou créer l'envoi
                $refEnvoi = $ligne['envoi_reference'];
                if (!isset($envoiCache[$refEnvoi])) {
                    $envoiCache[$refEnvoi] = Envoi::firstOrCreate(
                        ['entreprise_id' => $entrepriseId, 'reference' => $refEnvoi],
                        ['date_import' => now()]
                    );
                }
                $envoi = $envoiCache[$refEnvoi];

                $referenceMelc = $this->colisService->genererReference($entrepriseId);

                $colis = Colis::create([
                    'entreprise_id'      => $entrepriseId,
                    'envoi_id'           => $envoi->id,
                    'client_id'          => $client->id,
                    'reference_melc'     => $referenceMelc,
                    'nature_marchandise' => $ligne['nature_marchandise'],
                    'quantite'           => $ligne['quantite'],
                    'poids'              => $ligne['poids'],
                    'frais_transport'    => $ligne['frais_transport'],
                    'priorite'           => $ligne['priorite'] ?? Priorite::STANDARD,
                    'statut'             => StatutColis::COMMANDE,
                ]);

                $colis->historiques()->create([
                    'ancien_statut'  => null,
                    'nouveau_statut' => StatutColis::COMMANDE,
                    'utilisateur_id' => $request->user()->id,
                    'note'           => 'Créé par import groupé.',
                ]);

                $resultats[] = [
                    'ligne'        => $numLigne,
                    'statut'       => 'ok',
                    'referenceMelc' => $referenceMelc,
                    'client'       => $client->nom,
                ];
                $totalOk++;
            }
        });

        return response()->json([
            'totalOk'      => $totalOk,
            'totalErreurs' => $totalErreurs,
            'resultats'    => $resultats,
        ]);
    }

    private function trouverClient(string $valeur, string $entrepriseId): ?Client
    {
        // 1. Cherche par code client exact
        $code = CodeClient::where('entreprise_id', $entrepriseId)
            ->whereRaw('LOWER(code) = ?', [strtolower(trim($valeur))])
            ->first();

        if ($code) return $code->client;

        // 2. Cherche par nom exact (insensible à la casse)
        return Client::where('entreprise_id', $entrepriseId)
            ->whereRaw('LOWER(nom) = ?', [strtolower(trim($valeur))])
            ->first();
    }
}
