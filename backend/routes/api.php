<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\ColisController;
use App\Http\Controllers\ColisImportController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EntrepriseController;
use App\Http\Controllers\ItineraireController;
use App\Http\Controllers\LivraisonController;
use App\Http\Controllers\LivreurController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\MissionController;
use App\Http\Controllers\PaiementController;
use App\Http\Controllers\PointRelaisController;
use App\Http\Controllers\RapportController;
use App\Http\Controllers\RecuperationColisController;
use App\Http\Controllers\UtilisateurController;
use App\Http\Controllers\ZoneLivraisonController;
use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\EnsureBureau;
use Illuminate\Support\Facades\Route;

// ─── Authentification (sans token requis) ────────────────────────────────────

Route::post('/auth/login', [AuthController::class, 'login']);

// ─── Routes protégées (token Sanctum requis) ─────────────────────────────────
//
// Trois cercles, du plus large au plus étroit :
//
//   1. ce fichier            → tout compte connecté (donc le livreur aussi)
//   2. EnsureBureau          → agent, admin, super-admin — pas le livreur
//   3. EnsureAdmin           → administrateur seulement
//
// ⚠️ Tout ce qui est écrit hors d'EnsureBureau est atteignable par un livreur
// avec son jeton, même si son application ne lui montre aucun bouton pour le
// faire. Avant d'ajouter une route ici, se demander : « est-ce que j'accepte
// qu'un livreur l'appelle ? »

Route::middleware('auth:sanctum')->group(function () {

    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // ─── Cercle 1 : bureau ET terrain ────────────────────────────────────────

    // Missions. La liste et le détail sont filtrés par rôle dans le contrôleur :
    // un livreur ne reçoit que les siennes. Répondre et démarrer sont réservés
    // au livreur assigné — un agent ne peut pas accepter à sa place.
    //
    // ⚠️ `whereUuid` n'est pas décoratif : sans lui, « /missions/assignables »
    // (déclarée plus bas, réservée au bureau) serait avalée par « /missions/{id} »
    // et ne répondrait jamais. En exigeant un identifiant, cette route-ci laisse
    // passer tout ce qui n'en est pas un.
    Route::get('/missions', [MissionController::class, 'index']);
    Route::get('/missions/{id}',            [MissionController::class, 'show'])->whereUuid('id');
    Route::patch('/missions/{id}/reponse',  [MissionController::class, 'reponse'])->whereUuid('id');
    Route::patch('/missions/{id}/demarrer', [MissionController::class, 'demarrer'])->whereUuid('id');

    // L'arrivée chez le client : les trois preuves, puis la clôture.
    // Réservées au livreur assigné, et seulement sur une mission démarrée —
    // LivraisonController le vérifie à chaque appel.
    Route::patch('/missions/{id}/scanner',   [LivraisonController::class, 'scanner'])->whereUuid('id');
    Route::post('/missions/{id}/photo',      [LivraisonController::class, 'photo'])->whereUuid('id');
    Route::put('/missions/{id}/signature',   [LivraisonController::class, 'signature'])->whereUuid('id');
    Route::patch('/missions/{id}/livrer',    [LivraisonController::class, 'livrer'])->whereUuid('id');
    Route::patch('/missions/{id}/echouer',   [LivraisonController::class, 'echouer'])->whereUuid('id');

    // La photo se lit ici, jamais par une adresse publique : ces clichés
    // montrent le domicile des clients.
    Route::get('/missions/{id}/photo', [LivraisonController::class, 'voirPhoto'])->whereUuid('id');

    // Le trajet jusqu'au client, calculé par un service extérieur dont la clé
    // reste ici. Limité à 20 demandes par minute et par personne : chaque
    // calcul consomme le quota gratuit du jour (voir ItineraireController).
    Route::get('/missions/{id}/itineraire', [ItineraireController::class, 'show'])
        ->whereUuid('id')
        ->middleware('throttle:20,1');

    // Messagerie livreur ↔ bureau. Volontairement hors d'EnsureBureau : le
    // livreur est la moitié de la conversation.
    //
    // Le fil visé se désigne par « mission_id » OU « livreur_id », jamais par
    // l'adresse — un livreur qui ne précise rien tombe sur son propre fil.
    // MessageController::resoudreFil() vérifie l'accès avant toute lecture ou
    // écriture ; routes/channels.php applique les mêmes règles à l'écoute en
    // temps réel.
    Route::get('/messages/resume', [MessageController::class, 'resume']);
    Route::get('/messages/conversations', [MessageController::class, 'conversations']);
    Route::get('/messages',        [MessageController::class, 'index']);
    Route::post('/messages',       [MessageController::class, 'store']);

    // Colis, en LECTURE seulement. Pour un livreur, ColisController restreint
    // la liste et le détail aux colis de ses propres missions : c'est ce qui
    // fait que son scanner ne trouve rien en dehors de ce qui lui est confié.
    Route::get('/colis',      [ColisController::class, 'index']);
    Route::get('/colis/{id}', [ColisController::class, 'show']);

    // ─── Cercle 2 : bureau seulement ─────────────────────────────────────────

    Route::middleware(EnsureBureau::class)->group(function () {

        Route::get('/dashboard', [DashboardController::class, 'stats']);
        Route::get('/entreprise', [EntrepriseController::class, 'show']);

        // Clients : noms et téléphones de toute la clientèle.
        Route::get('/clients',      [ClientController::class, 'index']);
        Route::post('/clients',     [ClientController::class, 'store']);
        Route::get('/clients/{id}', [ClientController::class, 'show']);
        Route::put('/clients/{id}', [ClientController::class, 'update']);

        // Colis, en ÉCRITURE.
        // Le paiement est ici volontairement : l'encaissement d'un livreur
        // passera par la clôture de sa mission, pas par cette route générale.
        Route::post('/colis/import',           [ColisImportController::class, 'store']);
        Route::post('/colis',                  [ColisController::class, 'store']);
        Route::patch('/colis/{id}/statut',     [ColisController::class, 'updateStatut']);
        Route::put('/colis/{id}/recuperation', [RecuperationColisController::class, 'upsert']);
        Route::post('/colis/{id}/paiement',    [PaiementController::class, 'store']);

        // Assigner une livraison : voir qui est libre, et ce qui est à livrer.
        // Le bureau accuse réception d'une mission terminée : c'est la boucle
        // qui se referme avec le livreur.
        Route::patch('/missions/{id}/certifier', [LivraisonController::class, 'certifier'])->whereUuid('id');

        Route::get('/livreurs',             [LivreurController::class, 'index']);
        Route::get('/missions/assignables', [MissionController::class, 'assignables']);
        Route::post('/missions',            [MissionController::class, 'store']);

        // Points relais et zones (lecture : bureau ; écriture : admin).
        Route::get('/points-relais',   [PointRelaisController::class, 'index']);
        Route::get('/zones-livraison', [ZoneLivraisonController::class, 'index']);

        // ─── Cercle 3 : administrateur seulement ─────────────────────────────

        Route::middleware(EnsureAdmin::class)->group(function () {

            Route::put('/entreprise', [EntrepriseController::class, 'update']);

            Route::get('/rapports/stats', [RapportController::class, 'stats']);
            Route::get('/rapports/colis', [RapportController::class, 'colis']);

            Route::get('/utilisateurs',              [UtilisateurController::class, 'index']);
            Route::post('/utilisateurs',             [UtilisateurController::class, 'store']);
            Route::put('/utilisateurs/{id}',         [UtilisateurController::class, 'update']);
            Route::patch('/utilisateurs/{id}/actif', [UtilisateurController::class, 'toggleActif']);

            Route::post('/points-relais',             [PointRelaisController::class, 'store']);
            Route::put('/points-relais/{id}',         [PointRelaisController::class, 'update']);
            Route::patch('/points-relais/{id}/actif', [PointRelaisController::class, 'toggleActif']);

            Route::post('/zones-livraison',             [ZoneLivraisonController::class, 'store']);
            Route::put('/zones-livraison/{id}',         [ZoneLivraisonController::class, 'update']);
            Route::patch('/zones-livraison/{id}/actif', [ZoneLivraisonController::class, 'toggleActif']);
        });
    });
});
