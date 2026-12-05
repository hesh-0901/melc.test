<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    /**
     * L'autorisation d'accès aux conversations en temps réel.
     *
     * 💡 Déclarée ici plutôt que par `channels:` ci-dessus pour lui donner
     * `auth:sanctum`. Par défaut, Laravel place cette route derrière le groupe
     * « web », qui reconnaît l'utilisateur à son cookie de session — or nos
     * deux applications s'authentifient par JETON. Sous « web », le serveur ne
     * verrait personne et refuserait toutes les conversations.
     *
     * Le préfixe « api » la range avec le reste : /api/broadcasting/auth.
     */
    ->withBroadcasting(
        __DIR__.'/../routes/channels.php',
        attributes: ['prefix' => 'api', 'middleware' => ['api', 'auth:sanctum']],
    )
    ->withMiddleware(function (Middleware $middleware): void {
        //
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*'),
        );
    })->create();
