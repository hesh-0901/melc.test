<?php

namespace App\\Http\\Controllers\\Auth;

use App\\Enums\\Role;
use App\\Http\\Controllers\\Controller;
use App\\Models\\Entreprise;
use App\\Models\\Utilisateur;
use Illuminate\\Http\\Client\\ConnectionException;
use Illuminate\\Http\\JsonResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Hash;
use Illuminate\\Support\\Facades\\Http;
use Illuminate\\Support\\Str;
use Illuminate\\Validation\\ValidationException;

class AuthController extends Controller
{
    /**
     * Firebase Auth vérifie l'adresse et le mot de passe.
     *
     * Sanctum reste temporairement le format de jeton API afin de préserver
     * les contrôleurs, les relations Eloquent et les canaux Reverb existants.
     * L'identifiant métier UUID de utilisateurs n'est jamais remplacé par
     * l'UID Firebase : la correspondance de connexion se fait par e-mail.
     */
    public function login(Request $request): JsonResponse
    {
        $donnees = $request->validate([
            'email' => ['required', 'email'],
            'mot_de_passe' => ['required', 'string'],
        ]);

        $apiKey = (string) config('services.firebase.web_api_key');

        if ($apiKey === '') {
            abort(503, 'Firebase Authentication n’est pas configuré sur le serveur.');
        }

        try {
            $firebaseResponse = Http::acceptJson()
                ->asJson()
                ->timeout(12)
                ->post(
                    'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='.$apiKey,
                    [
                        'email' => $donnees['email'],
                        'password' => $donnees['mot_de_passe'],
                        'returnSecureToken' => true,
                    ],
                );
        } catch (ConnectionException $exception) {
            report($exception);
            abort(503, 'Le service Firebase Authentication est temporairement inaccessible.');
        }

        if (! $firebaseResponse->successful()) {
            $code = (string) $firebaseResponse->json('error.message', '');

            if (in_array($code, [
                'EMAIL_NOT_FOUND',
                'INVALID_PASSWORD',
                'INVALID_LOGIN_CREDENTIALS',
                'USER_DISABLED',
                'INVALID_EMAIL',
            ], true)) {
                throw ValidationException::withMessages([
                    'email' => ['Adresse e-mail ou mot de passe incorrect, ou compte désactivé.'],
                ]);
            }

            report(new \\RuntimeException('Firebase Authentication a répondu avec le code : '.($code ?: $firebaseResponse->status())));
            abort(503, 'Firebase Authentication n’a pas pu valider la connexion.');
        }

        $firebaseUser = $firebaseResponse->json();

        if (empty($firebaseUser['localId']) || empty($firebaseUser['email'])) {
            abort(503, 'La réponse de Firebase Authentication est incomplète.');
        }

        $email = mb_strtolower((string) $firebaseUser['email']);
        $superAdminEmail = mb_strtolower((string) config('services.firebase.super_admin_email'));

        if ($superAdminEmail !== '' && hash_equals($superAdminEmail, $email)) {
            $utilisateur = DB::transaction(function () use ($email, $firebaseUser) {
                $entreprise = Entreprise::where('slug', 'melc')->first();

                if (! $entreprise) {
                    abort(503, 'L’entreprise MELC doit être initialisée avant la première connexion du super-administrateur.');
                }

                $utilisateur = Utilisateur::where('email', $email)->lockForUpdate()->first();

                if (! $utilisateur) {
                    $utilisateur = Utilisateur::create([
                        'entreprise_id' => $entreprise->id,
                        'nom' => $firebaseUser['displayName']
                            ?: config('services.firebase.super_admin_name', 'Super Administrateur'),
                        'email' => $email,
                        // Le mot de passe reste exclusivement géré par Firebase.
                        'mot_de_passe_hash' => Str::random(64),
                        'role' => Role::SUPER_ADMIN,
                        'actif' => true,
                    ]);
                } else {
                    // Seule l'adresse explicitement autorisée par la configuration
                    // serveur peut recevoir ce rôle. L'UUID existant est conservé.
                    $modifications = [];

                    if ($utilisateur->role !== Role::SUPER_ADMIN) {
                        $modifications['role'] = Role::SUPER_ADMIN;
                    }

                    if (! $utilisateur->entreprise_id) {
                        $modifications['entreprise_id'] = $entreprise->id;
                    }

                    if ($modifications !== []) {
                        $utilisateur->forceFill($modifications)->save();
                    }
                }

                return $utilisateur->fresh();
            });
        } else {
            // Les autres comptes doivent déjà exister dans le référentiel métier.
            $utilisateur = Utilisateur::where('email', $email)->first();
        }

        if (! $utilisateur || ! $utilisateur->actif) {
            throw ValidationException::withMessages([
                'email' => ['Ce compte MELC est introuvable ou désactivé. Contactez un administrateur.'],
            ]);
        }

        $token = $utilisateur->createToken('session')->plainTextToken;

        return response()->json([
            'token' => $token,
            'utilisateur' => [
                'id' => $utilisateur->id,
                'nom' => $utilisateur->nom,
                'role' => $utilisateur->role,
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
