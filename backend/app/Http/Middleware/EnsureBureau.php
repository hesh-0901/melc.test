<?php

namespace App\Http\Middleware;

use App\Enums\Role;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Réserve une route au personnel de bureau : agent, administrateur, super-admin.
 *
 * 💡 Pourquoi côté serveur et pas seulement dans l'application : masquer un
 * bouton n'empêche personne d'appeler l'API directement avec son jeton. Un
 * livreur — ou quelqu'un qui met la main sur son téléphone — pourrait sinon
 * marquer un colis comme payé sans avoir touché l'argent.
 *
 * ⚠️ La liste est une liste d'autorisés, pas une liste d'interdits. Écrite à
 * l'envers (« refuser si LIVREUR »), tout rôle ajouté plus tard — un compte
 * client, par exemple — passerait au travers sans que personne y pense.
 */
class EnsureBureau
{
    private const ROLES_AUTORISES = [
        Role::SUPER_ADMIN,
        Role::ADMIN,
        Role::AGENT,
    ];

    public function handle(Request $request, Closure $next): Response
    {
        if (! in_array($request->user()?->role, self::ROLES_AUTORISES, true)) {
            abort(403, 'Action réservée au personnel de bureau.');
        }

        return $next($request);
    }
}
