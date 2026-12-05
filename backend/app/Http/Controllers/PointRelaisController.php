<?php

namespace App\Http\Controllers;

use App\Models\PointRelais;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PointRelaisController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = PointRelais::where('entreprise_id', $request->user()->entreprise_id)
            ->orderBy('nom')
            ->get();

        return response()->json(['data' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $donnees = $request->validate([
            'nom'     => ['required', 'string', 'max:255'],
            'adresse' => ['nullable', 'string', 'max:255'],
            'ville'   => ['nullable', 'string', 'max:100'],
            'frais'   => ['required', 'numeric', 'min:0'],
        ]);

        $item = PointRelais::create([
            ...$donnees,
            'entreprise_id' => $request->user()->entreprise_id,
        ]);

        return response()->json(['data' => $item], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $item = PointRelais::where('entreprise_id', $request->user()->entreprise_id)
            ->findOrFail($id);

        $donnees = $request->validate([
            'nom'     => ['required', 'string', 'max:255'],
            'adresse' => ['nullable', 'string', 'max:255'],
            'ville'   => ['nullable', 'string', 'max:100'],
            'frais'   => ['required', 'numeric', 'min:0'],
        ]);

        $item->update($donnees);

        return response()->json(['data' => $item]);
    }

    public function toggleActif(Request $request, string $id): JsonResponse
    {
        $item = PointRelais::where('entreprise_id', $request->user()->entreprise_id)
            ->findOrFail($id);

        $item->update(['actif' => !$item->actif]);

        return response()->json(['data' => $item]);
    }
}
