<?php

namespace App\Http\Controllers;

use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\StatutColis;
use App\Enums\StatutMission;
use App\Http\Resources\ColisResource;
use App\Models\Colis;
use App\Models\Envoi;
use App\Services\ColisService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class ColisController extends Controller
{
    public function __construct(private ColisService $colisService) {}

    // Liste les colis de l'entreprise, avec filtres optionnels
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Colis::where('entreprise_id', $request->user()->entreprise_id)
            ->with(['client', 'envoi'])
            ->orderBy('created_at', 'desc');

        $this->limiterAuLivreur($query, $request);

        if ($request->filled('statut')) {
            $query->where('statut', $request->statut);
        }

        if ($request->filled('client_id')) {
            $query->where('client_id', $request->client_id);
        }

        if ($request->filled('priorite')) {
            $query->where('priorite', $request->priorite);
        }

        if ($request->filled('q')) {
            $terme = $request->q;
            $query->where(function ($q) use ($terme) {
                $q->where('reference_melc', 'ilike', "%{$terme}%")
                  ->orWhere('nature_marchandise', 'ilike', "%{$terme}%")
                  ->orWhereHas('client', fn($q) => $q->where('nom', 'ilike', "%{$terme}%"))
                  ->orWhereHas('envoi', fn($q) => $q->where('reference', 'ilike', "%{$terme}%"));
            });
        }

        return ColisResource::collection($query->get());
    }

    // Crée un colis manuellement (la création via import vient plus tard)
    public function store(Request $request): ColisResource
    {
        $donnees = $request->validate([
            'envoi_reference'      => ['required', 'string'],
            'client_id'            => ['required', 'uuid'],
            'nature_marchandise'   => ['required', 'string', 'max:255'],
            'quantite'             => ['required', 'integer', 'min:1'],
            'poids'                => ['required', 'numeric', 'min:0'],
            'frais_transport'      => ['required', 'numeric', 'min:0'],
            // Absente = STANDARD, pour ne pas casser les appels existants.
            'priorite'             => ['nullable', Rule::enum(Priorite::class)],
        ]);

        $entrepriseId = $request->user()->entreprise_id;

        // Trouve ou crée l'envoi par sa référence
        $envoi = Envoi::firstOrCreate(
            ['entreprise_id' => $entrepriseId, 'reference' => $donnees['envoi_reference']],
            ['date_import' => now()]
        );

        $referenceMelc = $this->colisService->genererReference($entrepriseId);

        $colis = Colis::create([
            'entreprise_id'     => $entrepriseId,
            'envoi_id'          => $envoi->id,
            'client_id'         => $donnees['client_id'],
            'reference_melc'    => $referenceMelc,
            'nature_marchandise' => $donnees['nature_marchandise'],
            'quantite'          => $donnees['quantite'],
            'poids'             => $donnees['poids'],
            'frais_transport'   => $donnees['frais_transport'],
            'priorite'          => $donnees['priorite'] ?? Priorite::STANDARD,
            'statut'            => StatutColis::COMMANDE,
        ]);

        // Enregistre la création dans l'historique
        $colis->historiques()->create([
            'ancien_statut'   => null,
            'nouveau_statut'  => StatutColis::COMMANDE,
            'utilisateur_id'  => $request->user()->id,
        ]);

        return new ColisResource($colis->load(['client', 'envoi']));
    }

    // Détail d'un colis avec son historique et sa récupération
    public function show(Request $request, string $id): ColisResource
    {
        $colis = Colis::where('entreprise_id', $request->user()->entreprise_id)
            ->with(['client', 'envoi', 'historiques.utilisateur', 'recuperation.pointRelais', 'recuperation.zoneLivraison', 'versements.utilisateur'])
            ->findOrFail($id);

        // Message explicite plutôt qu'un « introuvable » : le livreur qui scanne
        // un colis au dépôt doit comprendre que le colis existe mais n'est pas
        // le sien, pas croire que l'étiquette est mauvaise.
        if ($request->user()->role === Role::LIVREUR && ! $this->estDansUneMissionDe($colis, $request)) {
            abort(403, 'Ce colis ne vous est pas assigné.');
        }

        return new ColisResource($colis);
    }

    /**
     * Restreint une liste de colis à ceux que le livreur connecté doit voir.
     *
     * Sans effet pour le bureau. Pour un livreur, ne laisse que les colis des
     * missions qui lui ont été confiées — ce qui rend du même coup son scanner
     * aveugle au reste de l'entrepôt.
     *
     * Les missions REFUSEE sont exclues : ce qu'il a décliné ne le regarde plus.
     */
    private function limiterAuLivreur(Builder $query, Request $request): void
    {
        if ($request->user()->role !== Role::LIVREUR) {
            return;
        }

        $query->whereHas('missions', fn($q) => $q
            ->where('missions.livreur_id', $request->user()->id)
            ->where('missions.statut', '!=', StatutMission::REFUSEE)
        );
    }

    private function estDansUneMissionDe(Colis $colis, Request $request): bool
    {
        return $colis->missions()
            ->where('missions.livreur_id', $request->user()->id)
            ->where('missions.statut', '!=', StatutMission::REFUSEE)
            ->exists();
    }

    // Change le statut d'un colis
    public function updateStatut(Request $request, string $id): ColisResource
    {
        $colis = Colis::where('entreprise_id', $request->user()->entreprise_id)
            ->findOrFail($id);

        $donnees = $request->validate([
            'statut' => ['required', Rule::enum(StatutColis::class)],
            'note'   => ['nullable', 'string'],
        ]);

        $ancienStatut = $colis->statut;
        $colis->update(['statut' => $donnees['statut']]);

        $colis->historiques()->create([
            'ancien_statut'  => $ancienStatut,
            'nouveau_statut' => $donnees['statut'],
            'utilisateur_id' => $request->user()->id,
            'note'           => $donnees['note'] ?? null,
        ]);

        return new ColisResource($colis->load(['client', 'envoi', 'historiques.utilisateur']));
    }
}
