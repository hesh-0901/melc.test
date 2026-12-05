<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EntrepriseController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $entreprise = $request->user()->entreprise;

        return response()->json([
            'data' => [
                'id'  => $entreprise->id,
                'nom' => $entreprise->nom,
                'slug' => $entreprise->slug,
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $entreprise = $request->user()->entreprise;

        $donnees = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
        ]);

        $entreprise->update(['nom' => $donnees['nom']]);

        return response()->json([
            'data' => [
                'id'  => $entreprise->id,
                'nom' => $entreprise->nom,
                'slug' => $entreprise->slug,
            ],
        ]);
    }
}
