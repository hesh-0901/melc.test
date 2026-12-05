<?php

namespace App\Http\Controllers;

use App\Enums\ModeRecuperation;
use App\Enums\Priorite;
use App\Enums\Role;
use App\Enums\StatutColis;
use App\Enums\StatutMission;
use App\Http\Resources\MissionResource;
use App\Models\Colis;
use App\Models\Mission;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class MissionController extends Controller
{
    /**
     * Tout ce qu'il faut charger pour construire une MissionResource complète.
     *
     * `client.telephones` sert au numéro que le livreur appelle en arrivant ;
     * `colis.recuperation` et `colis.versements` au calcul du solde à encaisser.
     * Sans cette liste, l'affichage d'une page de missions déclencherait des
     * dizaines de requêtes.
     *
     * Publique parce que LivraisonController recharge les mêmes missions après
     * chaque preuve : deux listes séparées finiraient par diverger, et l'app
     * recevrait un jour une mission sans son téléphone ou sans ses colis.
     */
    public const RELATIONS = [
        'client.telephones',
        'livreur',
        'assigneePar',
        'zoneLivraison',
        'colis.recuperation',
        'colis.versements',
        'certifieePar',
    ];

    /**
     * Liste les missions.
     *
     * Un livreur ne voit que les siennes. La règle est appliquée **ici**, côté
     * serveur : masquer les autres missions dans l'app mobile n'empêcherait
     * personne d'interroger l'API directement.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $utilisateur = $request->user();

        $query = Mission::where('entreprise_id', $utilisateur->entreprise_id)
            ->with(self::RELATIONS)
            ->orderByDesc('created_at');

        if ($utilisateur->role === Role::LIVREUR) {
            $query->where('livreur_id', $utilisateur->id);
        } elseif ($request->filled('livreur_id')) {
            $query->where('livreur_id', $request->livreur_id);
        }

        if ($request->filled('statut')) {
            $query->where('statut', $request->statut);
        }

        // ?en_cours=1 → seulement ce qui mobilise encore le livreur.
        if ($request->boolean('en_cours')) {
            $query->enCours();
        }

        // ?a_certifier=1 → ce qui attend le contrôle du bureau : terminé, mais
        // que personne n'a encore regardé.
        if ($request->boolean('a_certifier')) {
            $query->whereNotIn('statut', StatutMission::enCours())
                ->whereNull('certifiee_le');
        }

        return MissionResource::collection($query->get());
    }

    public function show(Request $request, string $id): MissionResource
    {
        return new MissionResource($this->trouver($request, $id));
    }

    /**
     * Ce qui est prêt à partir en livraison, déjà regroupé par adresse.
     *
     * L'agent ne doit pas avoir à deviner quels colis vont ensemble : le
     * serveur applique lui-même la règle « même client, même adresse » et lui
     * présente des groupes prêts à assigner. Chaque groupe est exactement une
     * mission possible.
     */
    public function assignables(Request $request): JsonResponse
    {
        $entrepriseId = $request->user()->entreprise_id;

        $colis = Colis::where('entreprise_id', $entrepriseId)
            ->whereHas('recuperation', fn($q) => $q->where('mode', ModeRecuperation::DOMICILE))
            // Un colis déjà remis ou clôturé n'a plus rien à faire sur la route.
            ->whereNotIn('statut', [StatutColis::REMIS, StatutColis::CLOTURE])
            // Ni un colis déjà confié à un livreur.
            ->whereDoesntHave('missions', fn($q) =>
                $q->whereIn('missions.statut', StatutMission::enCours())
            )
            ->with(['client', 'recuperation.zoneLivraison', 'versements'])
            ->get()
            ->filter(fn($c) => filled($c->recuperation->adresse_livraison));

        // Les points déjà posés par le passé, pour proposer l'emplacement à
        // l'agent plutôt que de le lui faire chercher deux fois. C'est une
        // suggestion : il la confirme ou la déplace, rien n'est écrit d'office.
        $pointsConnus = Mission::where('entreprise_id', $entrepriseId)
            ->whereNotNull('latitude')
            ->whereIn('client_id', $colis->pluck('client_id')->unique())
            ->orderByDesc('created_at')
            ->get(['client_id', 'adresse_livraison', 'latitude', 'longitude'])
            ->keyBy(fn($m) => $m->client_id . '|' . self::normaliserAdresse($m->adresse_livraison));

        $groupes = $colis
            ->groupBy(fn($c) => $c->client_id . '|' . self::normaliserAdresse($c->recuperation->adresse_livraison))
            ->map(function ($colisDuGroupe, $cle) use ($pointsConnus) {
                $premier = $colisDuGroupe->first();
                $point   = $pointsConnus->get($cle);

                return [
                    'cle'              => $cle,
                    'client'           => ['id' => $premier->client->id, 'nom' => $premier->client->nom],
                    'adresseLivraison' => $premier->recuperation->adresse_livraison,
                    'zoneLivraison'    => $premier->recuperation->zoneLivraison
                        ? ['id' => $premier->recuperation->zoneLivraison->id, 'nom' => $premier->recuperation->zoneLivraison->nom]
                        : null,
                    // Express dès qu'un colis du groupe l'est.
                    'priorite'         => $colisDuGroupe->contains(fn($c) => $c->priorite === Priorite::EXPRESS)
                        ? Priorite::EXPRESS
                        : Priorite::STANDARD,
                    'tousPayes'        => $colisDuGroupe->every(fn($c) => $c->estPaye()),
                    // Le SOLDE, pas le montant dû : un colis à moitié réglé ne
                    // compte que pour ce qui reste à réclamer.
                    'montantDu'        => number_format(
                        $colisDuGroupe->sum(fn($c) => $c->resteAPayer()),
                        2, '.', ''
                    ),
                    'pointSuggere'     => $point
                        ? ['latitude' => $point->latitude, 'longitude' => $point->longitude]
                        : null,
                    'colis'            => $colisDuGroupe->map(fn($c) => [
                        'id'                => $c->id,
                        'referenceMelc'     => $c->reference_melc,
                        'natureMarchandise' => $c->nature_marchandise,
                        'quantite'          => $c->quantite,
                        'poids'             => $c->poids,
                        'priorite'          => $c->priorite,
                        'statut'            => $c->statut,
                        'statutPaiement'    => $c->statutPaiement(),
                        'resteAPayer'       => number_format($c->resteAPayer(), 2, '.', ''),
                    ])->values(),
                ];
            })
            // Les Express d'abord, c'est tout l'intérêt de la distinction.
            ->sortByDesc(fn($g) => $g['priorite'] === Priorite::EXPRESS ? 1 : 0)
            ->values();

        return response()->json(['data' => $groupes]);
    }

    /**
     * Crée une mission et l'assigne à un livreur.
     *
     * Le gros du travail est la vérification : une mission mal formée (des
     * colis de deux clients, une adresse qui ne correspond pas, un colis déjà
     * parti avec un autre livreur) produirait une livraison impossible sur le
     * terrain, et c'est le livreur qui le découvrirait devant la porte.
     */
    public function store(Request $request): MissionResource
    {
        $donnees = $request->validate([
            'colis_ids'               => ['required', 'array', 'min:1'],
            'colis_ids.*'             => ['uuid'],
            'livreur_id'              => ['required', 'uuid'],
            'paiement_a_la_livraison' => ['boolean'],
            'latitude'                => ['nullable', 'numeric', 'between:-90,90'],
            'longitude'               => ['nullable', 'numeric', 'between:-180,180'],
        ]);

        $entrepriseId  = $request->user()->entreprise_id;
        $aLaLivraison  = $donnees['paiement_a_la_livraison'] ?? false;
        $latitude      = $donnees['latitude']  ?? null;
        $longitude     = $donnees['longitude'] ?? null;

        // Une latitude sans longitude ne place aucun point : autant refuser
        // franchement plutôt que d'enregistrer une demi-coordonnée.
        if (($latitude === null) !== ($longitude === null)) {
            abort(422, 'La latitude et la longitude vont ensemble : indiquez les deux ou aucune.');
        }

        $livreur = $this->livreurValide($donnees['livreur_id'], $entrepriseId);
        $colis   = $this->colisLivrables($donnees['colis_ids'], $entrepriseId, $aLaLivraison);

        $premier = $colis->first();

        $mission = DB::transaction(function () use (
            $colis, $premier, $livreur, $request, $entrepriseId,
            $aLaLivraison, $latitude, $longitude
        ) {
            $mission = Mission::create([
                'entreprise_id'           => $entrepriseId,
                'client_id'               => $premier->client_id,
                // Recopiée : si le client déménage plus tard, cette
                // livraison-ci garde l'adresse où elle a réellement eu lieu.
                'adresse_livraison'       => $premier->recuperation->adresse_livraison,
                'latitude'                => $latitude,
                'longitude'               => $longitude,
                'zone_livraison_id'       => $premier->recuperation->zone_livraison_id,
                'livreur_id'              => $livreur->id,
                'assignee_par_id'         => $request->user()->id,
                'statut'                  => StatutMission::PROPOSEE,
                'paiement_a_la_livraison' => $aLaLivraison,
                'proposee_le'             => now(),
            ]);

            $mission->colis()->attach($colis->pluck('id'));

            return $mission;
        });

        return new MissionResource($mission->load(self::RELATIONS));
    }

    /**
     * Le livreur accepte ou refuse la mission qu'on lui propose.
     *
     * Un refus est un aboutissement, pas une erreur : la mission est close avec
     * son motif, et les colis redeviennent assignables à quelqu'un d'autre.
     */
    public function reponse(Request $request, string $id): MissionResource
    {
        $mission = $this->trouver($request, $id);

        $this->seulementLeLivreurAssigne($request, $mission);

        if ($mission->statut !== StatutMission::PROPOSEE) {
            abort(422, 'Cette mission n\'attend plus de réponse.');
        }

        $donnees = $request->validate([
            'accepte'     => ['required', 'boolean'],
            'motif_refus' => ['nullable', 'string', 'max:500'],
        ]);

        $accepte = $donnees['accepte'];

        $mission->update([
            'statut'      => $accepte ? StatutMission::ACCEPTEE : StatutMission::REFUSEE,
            'motif_refus' => $accepte ? null : ($donnees['motif_refus'] ?? null),
            'repondue_le' => now(),
            // Un refus clôt la mission ; une acceptation la laisse ouverte.
            'terminee_le' => $accepte ? null : now(),
        ]);

        return new MissionResource($mission->load(self::RELATIONS));
    }

    /** Le livreur se met en route. */
    public function demarrer(Request $request, string $id): MissionResource
    {
        $mission = $this->trouver($request, $id);

        $this->seulementLeLivreurAssigne($request, $mission);

        if ($mission->statut !== StatutMission::ACCEPTEE) {
            abort(422, 'Seule une mission acceptée peut être démarrée.');
        }

        $mission->update([
            'statut'      => StatutMission::EN_COURS,
            'demarree_le' => now(),
        ]);

        return new MissionResource($mission->load(self::RELATIONS));
    }

    // ─── Vérifications ───────────────────────────────────────────────────────

    /**
     * Ramène une adresse à une forme comparable.
     *
     * « 12 av. Kasavubu » et « 12  Av.  KASAVUBU  » désignent la même porte :
     * refuser une mission pour une majuscule ou un espace en trop
     * n'apprendrait rien à personne. Sert aussi bien à regrouper les colis
     * livrables qu'à vérifier une mission qu'on nous soumet — d'où l'unique
     * définition, pour que les deux ne divergent jamais.
     */
    private static function normaliserAdresse(?string $adresse): string
    {
        return mb_strtolower(preg_replace('/\s+/', ' ', trim($adresse ?? '')));
    }

    private function trouver(Request $request, string $id): Mission
    {
        $mission = Mission::where('entreprise_id', $request->user()->entreprise_id)
            ->with(self::RELATIONS)
            ->findOrFail($id);

        // Même règle qu'à la liste : un livreur n'accède qu'à ses missions.
        if ($request->user()->role === Role::LIVREUR
            && $mission->livreur_id !== $request->user()->id) {
            abort(403, 'Cette mission ne vous est pas assignée.');
        }

        return $mission;
    }

    /**
     * Accepter, refuser ou démarrer appartient au livreur assigné, à personne
     * d'autre — un agent ne peut pas accepter une mission à sa place.
     */
    private function seulementLeLivreurAssigne(Request $request, Mission $mission): void
    {
        if ($mission->livreur_id !== $request->user()->id) {
            abort(403, 'Seul le livreur assigné peut répondre à cette mission.');
        }
    }

    private function livreurValide(string $livreurId, string $entrepriseId): Utilisateur
    {
        $livreur = Utilisateur::where('entreprise_id', $entrepriseId)->find($livreurId);

        if (! $livreur || $livreur->role !== Role::LIVREUR) {
            abort(422, 'Ce compte n\'est pas un livreur de votre entreprise.');
        }

        if (! $livreur->actif) {
            abort(422, 'Ce livreur est désactivé : impossible de lui confier une mission.');
        }

        return $livreur;
    }

    /**
     * Charge les colis demandés et vérifie qu'ils forment une mission tenable :
     * même client, même adresse, livraison à domicile, aucun déjà en route.
     *
     * @return \Illuminate\Support\Collection<int, Colis>
     */
    private function colisLivrables(array $ids, string $entrepriseId, bool $aLaLivraison)
    {
        $ids = array_values(array_unique($ids));

        $colis = Colis::where('entreprise_id', $entrepriseId)
            ->with(['recuperation', 'versements'])
            ->whereIn('id', $ids)
            ->get();

        if ($colis->count() !== count($ids)) {
            abort(422, 'Un ou plusieurs colis sont introuvables dans votre entreprise.');
        }

        if ($colis->pluck('client_id')->unique()->count() > 1) {
            abort(422, 'Une mission ne peut contenir que les colis d\'un seul client.');
        }

        foreach ($colis as $c) {
            if (! $c->recuperation || $c->recuperation->mode !== ModeRecuperation::DOMICILE) {
                abort(422, "Le colis {$c->reference_melc} n'est pas en livraison à domicile.");
            }

            if (blank($c->recuperation->adresse_livraison)) {
                abort(422, "Le colis {$c->reference_melc} n'a pas d'adresse de livraison.");
            }
        }

        $adresses = $colis
            ->map(fn($c) => self::normaliserAdresse($c->recuperation->adresse_livraison))
            ->unique();

        if ($adresses->count() > 1) {
            abort(422, 'Ces colis ne vont pas à la même adresse : créez une mission par adresse.');
        }

        $this->verifierAucunDejaEnRoute($colis);
        $this->verifierPaiement($colis, $aLaLivraison);

        return $colis;
    }

    /**
     * Un colis ne peut pas partir dans deux missions à la fois.
     *
     * C'est la règle que la base ne peut pas porter seule : une contrainte
     * d'unicité sur `colis_id` empêcherait aussi un colis refusé de repartir
     * avec un autre livreur, ce qui doit rester possible.
     */
    private function verifierAucunDejaEnRoute($colis): void
    {
        $dejaEnRoute = Mission::enCours()
            ->whereHas('colis', fn($q) => $q->whereIn('colis.id', $colis->pluck('id')))
            ->with('colis:id,reference_melc')
            ->get();

        if ($dejaEnRoute->isEmpty()) {
            return;
        }

        $references = $dejaEnRoute
            ->flatMap(fn($m) => $m->colis->pluck('reference_melc'))
            ->intersect($colis->pluck('reference_melc'))
            ->join(', ');

        abort(422, "Déjà dans une mission en cours : {$references}.");
    }

    /**
     * Fait tenir la promesse de la case « paiement à la livraison ».
     *
     * Décochée, elle signifie « l'argent est déjà encaissé » : le serveur exige
     * alors que chaque colis soit réellement payé. Sans cette vérification, la
     * case ne serait qu'un texte décoratif et un colis impayé pourrait partir
     * sans que personne ne réclame l'argent.
     */
    private function verifierPaiement($colis, bool $aLaLivraison): void
    {
        foreach ($colis as $c) {
            if ($aLaLivraison) {
                // Le client doit au moins avoir choisi son mode de récupération.
                if (in_array($c->statut, [
                    StatutColis::COMMANDE,
                    StatutColis::EN_TRANSIT,
                    StatutColis::ARRIVE,
                    StatutColis::PREVENU,
                ], true)) {
                    abort(422, "Le colis {$c->reference_melc} n'est pas encore prêt à partir en livraison.");
                }

                continue;
            }

            // Entièrement réglé, pas « a reçu un versement » : un colis payé à
            // moitié partirait sinon sans que personne ne réclame le solde.
            if (! $c->estPaye()) {
                $reste = $c->resteAPayer();
                abort(422, "Le colis {$c->reference_melc} n'est pas soldé (reste {$reste} $) : cochez « paiement à la livraison » ou encaissez-le d'abord.");
            }
        }
    }
}
