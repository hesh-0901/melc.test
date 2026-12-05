<?php

namespace App\Http\Middleware;

use App\Enums\Role;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->role !== Role::ADMIN) {
            abort(403, 'Accès réservé aux administrateurs.');
        }

        return $next($request);
    }
}
