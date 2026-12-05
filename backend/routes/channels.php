<?php

use App\Enums\Role;
use App\Models\Mission;
use App\Models\Utilisateur;
use Illuminate\Support\Facades\Broadcast;

/**
 * Qui a le droit d'écouter quelle conversation.
 *
 * 💡 Ces trois fonctions sont la serrure du temps réel. Un canal WebSocket est
 * ouvert par le navigateur ou le téléphone, pas par nous : sans elles,
 * n'importe qui muni d'un jeton valide pourrait s'abonner au canal d'un autre
 * livreur et lire ses échanges avec le bureau en direct.
 *
 * ⚠️ Chaque fonction vérifie d'abord l'ENTREPRISE. Le logiciel est prévu pour
 * en héberger plusieurs : sans ce contrôle, un identifiant deviné donnerait
 * accès aux conversations d'une autre société.
 *
 * Elles renvoient `true` pour autoriser, `false` pour refuser.
 */

/** Le personnel de bureau : agents, administrateurs, super-administrateurs. */
$estDuBureau = fn(Utilisateur $utilisateur) => in_array(
    $utilisateur->role,
    [Role::SUPER_ADMIN, Role::ADMIN, Role::AGENT],
    true,
);

/**
 * Le fil d'une livraison précise.
 *
 * Ouvert au livreur assigné et à tout le bureau. Un autre livreur est refusé,
 * même sur une mission de sa propre entreprise.
 */
Broadcast::channel('mission.{missionId}', function (Utilisateur $utilisateur, string $missionId) use ($estDuBureau) {
    $mission = Mission::find($missionId);

    if (! $mission || $mission->entreprise_id !== $utilisateur->entreprise_id) {
        return false;
    }

    if ($utilisateur->role === Role::LIVREUR) {
        return $mission->livreur_id === $utilisateur->id;
    }

    return $estDuBureau($utilisateur);
});

/**
 * Le fil général d'un livreur, et sa ligne d'alerte.
 *
 * Ce canal sert deux choses : la conversation hors mission, et la notification
 * de tout nouveau message du bureau — c'est ce qui allume la pastille dans
 * l'application même quand le livreur n'a aucun fil ouvert.
 */
Broadcast::channel('livreur.{livreurId}', function (Utilisateur $utilisateur, string $livreurId) use ($estDuBureau) {
    $livreur = Utilisateur::find($livreurId);

    if (! $livreur || $livreur->entreprise_id !== $utilisateur->entreprise_id) {
        return false;
    }

    return $utilisateur->id === $livreurId || $estDuBureau($utilisateur);
});

/**
 * La ligne d'alerte du bureau.
 *
 * 💡 Pourquoi elle existe : les messages d'un livreur partent sur le canal de
 * leur mission. Pour voir arriver un message, le back-office devrait donc
 * s'abonner aux canaux des dizaines de missions du jour — intenable. Ce canal
 * unique par entreprise reçoit une copie de tout message venant du terrain, et
 * suffit à allumer les pastilles de la page Livraisons.
 *
 * ⚠️ Fermé aux livreurs : ils y liraient les messages de tous leurs collègues.
 */
Broadcast::channel('bureau.{entrepriseId}', function (Utilisateur $utilisateur, string $entrepriseId) use ($estDuBureau) {
    return $utilisateur->entreprise_id === $entrepriseId && $estDuBureau($utilisateur);
});
