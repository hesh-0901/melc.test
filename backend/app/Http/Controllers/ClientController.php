<?php

namespace App\Http\Controllers;

use App\Enums\Ville;
use App\Http\Resources\ClientResource;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class ClientController extends Controller
{
    // Liste tous les clients de l'entreprise connectée
    public function index(Request $request): AnonymousResourceCollection
    {
        $clients = Client::where('entreprise_id', $request->user()->entreprise_id)
            ->with(['codes', 'telephones'])
            ->orderBy('nom')
            ->get();

        return ClientResource::collection($clients);
    }

    // Crée un nouveau client
    public function store(Request $request): ClientResource
    {
        $donnees = $request->validate([
            'nom'               => ['required', 'string', 'max:255'],
            'ville'             => ['required', Rule::enum(Ville::class)],
            'autre_ville'       => ['required_if:ville,AUTRE', 'nullable', 'string', 'max:255'],
            'codes'             => ['required', 'array', 'min:1'],
            'codes.*'           => ['required', 'string', 'max:50'],
            'telephones'        => ['required', 'array', 'min:1'],
            'telephones.*.numero'    => ['required', 'string', 'max:50'],
            'telephones.*.principal' => ['boolean'],
        ]);

        $entrepriseId = $request->user()->entreprise_id;

        $client = Client::create([
            'entreprise_id' => $entrepriseId,
            'nom'           => $donnees['nom'],
            'ville'         => $donnees['ville'],
            'autre_ville'   => $donnees['autre_ville'] ?? null,
        ]);

        foreach ($donnees['codes'] as $code) {
            $client->codes()->create([
                'entreprise_id' => $entrepriseId,
                'code'          => $code,
            ]);
        }

        // S'assure qu'il y a exactement un téléphone principal
        $telephones   = $donnees['telephones'];
        $aPrincipal   = collect($telephones)->contains('principal', true);

        foreach ($telephones as $index => $telephone) {
            $client->telephones()->create([
                'numero'    => $telephone['numero'],
                // si aucun n'est marqué principal, le premier l'est par défaut
                'principal' => $telephone['principal'] ?? (! $aPrincipal && $index === 0),
            ]);
        }

        return new ClientResource($client->load(['codes', 'telephones']));
    }

    // Retourne un client avec ses détails
    public function show(Request $request, string $id): ClientResource
    {
        $client = Client::where('entreprise_id', $request->user()->entreprise_id)
            ->with(['codes', 'telephones'])
            ->findOrFail($id);

        return new ClientResource($client);
    }

    // Met à jour un client
    public function update(Request $request, string $id): ClientResource
    {
        $client = Client::where('entreprise_id', $request->user()->entreprise_id)
            ->findOrFail($id);

        $donnees = $request->validate([
            'nom'         => ['sometimes', 'string', 'max:255'],
            'ville'       => ['sometimes', Rule::enum(Ville::class)],
            'autre_ville' => ['required_if:ville,AUTRE', 'nullable', 'string', 'max:255'],
        ]);

        $client->update($donnees);

        return new ClientResource($client->load(['codes', 'telephones']));
    }
}
