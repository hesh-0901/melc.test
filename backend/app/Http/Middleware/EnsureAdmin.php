<?php

namespace App\\Http\\Middleware;

use App\\Enums\\Role;
use Closure;
use Illuminate\\Http\\Request;
use Symfony\\Component\\HttpFoundation\\Response;

class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! in_array($request->user()?->role, [Role::ADMIN, Role::SUPER_ADMIN], true)) {
            abort(403, 'Accès réservé aux administrateurs.');
        }

        return $next($request);
    }
}
