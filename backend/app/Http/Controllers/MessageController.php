<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Events\MessageEnvoye;
use App\Http\Resources\MessageResource;
use App\Models\Message;
use App\Models\Mission;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * La messagerie entre le terrain et le bureau.
 *
 * ── Comment on désigne une conversation ──
 * Par UNE des deux clés, jamais les deux :
 *
 *   mission_id → le fil de cette livraison. Le livreur concerné s'en déduit,
 *                on ne le demande donc pas.
 *   livreur_id → le fil général de ce livreur, celui du hors-mission.
 *
 * Un livreur qui ne précise rien tombe sur son propre fil général : c'est le
 * seul qu'il puisse ouvrir sans rien désigner, et l'écran mobile n'a donc pas
 * à connaître son propre identifiant.
 *
 * ── Ce que le serveur garantit ──
 * Un livreur n'atteint que SES fils. La vérification est ici, pas dans les
 * applications : masquer une conversation à l'écran n'empêche personne
 * d'appeler l'API avec son jeton. Voir aussi routes/channels.php, qui applique
 * les mêmes règles à l'écoute en temps réel — les deux portes doivent fermer.
 */
class MessageController extends Controller
{
    /** Un fil se lit d'un coup : au-delà, on ne charge que la fin. */
    private const MESSAGES_PAR_FIL = 200;

    /**
     * Lire un fil, du plus ancien au plus récent.
     *
     * L'ouverture marque au passage comme lus les messages du camp d'en face :
     * les afficher sans les marquer laisserait la pastille allumée sur une
     * conversation qu'on vient de lire.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        ['livreur' => $livreur, 'mission' => $mission] = $this->resoudreFil($request);

        $this->marquerLus($request->user(), $livreur->id, $mission?->id);

        $messages = Message::duFil($livreur->id, $mission?->id)
            ->with('auteur')
            ->latest()
            ->limit(self::MESSAGES_PAR_FIL)
            ->get()
            // Relus du plus ancien au plus récent : `latest()` sert à garder
            // les DERNIERS quand le fil dépasse la limite, pas à les afficher
            // à l'envers.
            ->reverse()
            ->values();

        return MessageResource::collection($messages);
    }

    /** Écrire dans un fil. */
    public function store(Request $request): JsonResponse
    {
        ['livreur' => $livreur, 'mission' => $mission] = $this->resoudreFil($request);

        $donnees = $request->validate([
            // Le plafond protège la base d'un envoi anormal sans gêner
            // personne : un message de terrain fait deux lignes.
            'texte' => ['required', 'string', 'min:1', 'max:2000'],
        ]);

        $message = Message::create([
            'entreprise_id' => $request->user()->entreprise_id,
            'mission_id'    => $mission?->id,
            'livreur_id'    => $livreur->id,
            'auteur_id'     => $request->user()->id,
            'texte'         => trim($donnees['texte']),
        ]);

        $message->load('auteur');

        // Part vers Reverb dans la foulée : voir MessageEnvoye.
        MessageEnvoye::dispatch($message);

        return (new MessageResource($message))->response()->setStatusCode(201);
    }

    /**
     * Combien de messages attendent une réponse, et où.
     *
     * 💡 C'est ce qui allume les pastilles. Les deux applications posent la
     * question au démarrage : le temps réel prévient de ce qui arrive ENSUITE,
     * il ne dit rien de ce qui est arrivé pendant que l'application était
     * fermée.
     */
    public function resume(Request $request): JsonResponse
    {
        $utilisateur = $request->user();

        $requete = Message::where('entreprise_id', $utilisateur->entreprise_id)
            ->nonLusPour($utilisateur->role);

        // Un livreur ne compte que ses propres fils. Sans ce filtre, sa
        // pastille afficherait les messages destinés à ses collègues.
        if ($utilisateur->role === Role::LIVREUR) {
            $requete->where('livreur_id', $utilisateur->id);
        }

        $messages = $requete->get(['mission_id', 'livreur_id']);

        return response()->json([
            'data' => [
                'total' => $messages->count(),
                // Les fils de livraison, par mission.
                'missions' => $messages->whereNotNull('mission_id')
                    ->groupBy('mission_id')
                    ->map->count(),
                // Les fils généraux, par livreur.
                'livreurs' => $messages->whereNull('mission_id')
                    ->groupBy('livreur_id')
                    ->map->count(),
            ],
        ]);
    }

    /**
     * Les conversations d'un livreur, pour l'onglet « Bureau » de son
     * application : son fil général d'abord, puis chaque livraison qui a des
     * messages, de la plus récente à la plus ancienne.
     *
     * Pour chacune : le dernier message (de quoi afficher un aperçu, comme
     * dans une messagerie de téléphone) et le nombre de non-lus.
     *
     * ⚠️ Réservé aux livreurs : un agent suit des dizaines de livreurs, sa vue
     * des conversations est au back-office, construite autrement.
     */
    public function conversations(Request $request): JsonResponse
    {
        $livreur = $request->user();
        if ($livreur->role !== Role::LIVREUR) {
            abort(403, 'Cette liste est celle des livreurs.');
        }

        // Le dernier message de chaque fil, en une requête. « DISTINCT ON »
        // (PostgreSQL) garde la première ligne de chaque mission_id dans
        // l'ordre demandé — donc la plus récente. Le fil général a un
        // mission_id nul : il forme un groupe à lui seul.
        $derniers = Message::where('livreur_id', $livreur->id)
            ->with('auteur')
            ->distinct('mission_id')
            ->orderBy('mission_id')
            ->orderByDesc('created_at')
            ->get();

        $nonLus = Message::where('livreur_id', $livreur->id)
            ->nonLusPour($livreur->role)
            ->get(['mission_id'])
            ->countBy(fn($m) => $m->mission_id ?? 'general');

        $missions = Mission::with('client')
            ->whereIn('id', $derniers->pluck('mission_id')->filter())
            ->get()
            ->keyBy('id');

        $apercu = fn(?Message $m) => $m ? [
            'texte'     => $m->texte,
            'duLivreur' => $m->vientDuLivreur(),
            'auteur'    => $m->auteur->nom,
            'creeLe'    => $m->created_at,
        ] : null;

        // Le fil général est toujours là, même vide : c'est la porte d'entrée
        // pour écrire au bureau.
        $general = [
            'missionId'      => null,
            'dernierMessage' => $apercu($derniers->firstWhere('mission_id', null)),
            'nonLus'         => $nonLus['general'] ?? 0,
        ];

        $parMission = $derniers
            ->whereNotNull('mission_id')
            // Une mission supprimée ou d'une autre entreprise n'a rien à faire ici.
            ->filter(fn($m) => $missions->has($m->mission_id))
            ->sortByDesc('created_at')
            ->map(fn($m) => [
                'missionId' => $m->mission_id,
                'mission'   => [
                    'client'      => $missions[$m->mission_id]->client->nom,
                    'adresse'     => $missions[$m->mission_id]->adresse_livraison,
                    'statut'      => $missions[$m->mission_id]->statut,
                    'certifieeLe' => $missions[$m->mission_id]->certifiee_le,
                ],
                'dernierMessage' => $apercu($m),
                'nonLus'         => $nonLus[$m->mission_id] ?? 0,
            ])
            ->values();

        return response()->json(['data' => [$general, ...$parMission]]);
    }

    // ─── Désignation et contrôle d'accès ─────────────────────────────────────

    /**
     * Quel fil, et le demandeur y a-t-il droit ?
     *
     * Toute la sécurité de la messagerie tient dans cette fonction : les trois
     * points d'entrée passent par elle avant de lire ou d'écrire quoi que ce
     * soit.
     *
     * @return array{livreur: Utilisateur, mission: ?Mission}
     */
    private function resoudreFil(Request $request): array
    {
        $utilisateur = $request->user();

        $request->validate([
            'mission_id' => ['nullable', 'uuid'],
            'livreur_id' => ['nullable', 'uuid'],
        ]);

        $missionId = $request->input('mission_id');
        $livreurId = $request->input('livreur_id');

        // ⚠️ Les deux clés ensemble seraient ambiguës : s'il y a désaccord
        // entre elles, aucune réponse n'est plus juste que l'autre. On refuse
        // plutôt que de choisir en silence.
        if ($missionId && $livreurId) {
            abort(422, 'Indiquez soit une mission, soit un livreur, mais pas les deux.');
        }

        if ($missionId) {
            $mission = Mission::where('entreprise_id', $utilisateur->entreprise_id)
                ->findOrFail($missionId);

            if ($utilisateur->role === Role::LIVREUR && $mission->livreur_id !== $utilisateur->id) {
                abort(403, 'Cette mission ne vous est pas assignée.');
            }

            return ['livreur' => $mission->livreur, 'mission' => $mission];
        }

        // Pas de mission : c'est un fil général. Reste à savoir celui de qui.
        if ($livreurId) {
            if ($utilisateur->role === Role::LIVREUR && $livreurId !== $utilisateur->id) {
                abort(403, 'Vous ne pouvez ouvrir que vos propres conversations.');
            }

            $livreur = Utilisateur::where('entreprise_id', $utilisateur->entreprise_id)
                ->where('role', Role::LIVREUR)
                ->findOrFail($livreurId);

            return ['livreur' => $livreur, 'mission' => null];
        }

        // Rien de précisé : le livreur tombe sur son propre fil.
        if ($utilisateur->role === Role::LIVREUR) {
            return ['livreur' => $utilisateur, 'mission' => null];
        }

        // Un agent, lui, n'a pas de fil à soi : à qui écrirait-il ?
        abort(422, 'Précisez la mission ou le livreur concerné.');
    }

    /**
     * Marque comme lus les messages du camp d'en face dans ce fil.
     *
     * Une seule requête plutôt qu'un parcours message par message : un fil
     * ouvert après une journée d'absence en compte parfois des dizaines.
     */
    private function marquerLus(Utilisateur $lecteur, string $livreurId, ?string $missionId): void
    {
        Message::duFil($livreurId, $missionId)
            ->nonLusPour($lecteur->role)
            ->update([
                'lu_le'     => now(),
                'lu_par_id' => $lecteur->id,
            ]);
    }
}
