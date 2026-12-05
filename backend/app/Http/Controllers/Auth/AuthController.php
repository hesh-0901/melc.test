<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email'      => ['required', 'email'],
            'mot_de_passe' => ['required', 'string'],
        ]);

        $utilisateur = Utilisateur::where('email', $request->email)->first();

        if (! $utilisateur || ! Hash::check($request->mot_de_passe, $utilisateur->mot_de_passe_hash)) {
            throw ValidationException::withMessages([
                'email' => ['Email ou mot de passe incorrect.'],
            ]);
        }

        if (! $utilisateur->actif) {
            throw ValidationException::withMessages([
                'email' => ['Ce compte est désactivé.'],
            ]);
        }

        $token = $utilisateur->createToken('session')->plainTextToken;

        return response()->json([
            'token'       => $token,
            'utilisateur' => [
                'id'   => $utilisateur->id,
                'nom'  => $utilisateur->nom,
                'role' => $utilisateur->role,
                // Nécessaire au back-office pour écouter la ligne d'alerte de
                // la messagerie, « bureau.{entreprise} ». Ce n'est pas un
                // secret : le serveur vérifie de toute façon que le demandeur
                // appartient bien à cette entreprise avant de l'y laisser
                // entrer (voir routes/channels.php).
                'entrepriseId' => $utilisateur->entreprise_id,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Déconnecté avec succès.']);
    }
}
