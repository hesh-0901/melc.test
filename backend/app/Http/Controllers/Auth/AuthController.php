<?php

namespace App\Http\Controllers\Auth;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\Entreprise;
use App\Models\Utilisateur;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Firebase valide les identifiants. Sanctum conserve les jetons API
     * existants afin de préserver les contrôleurs et les canaux Reverb.
     * Les UUID métier restent ceux de la base MELC.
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

        $email = mb_strtolower($donnees['email']);
        $firebaseUser = $this->firebaseSignIn($apiKey, $email, $donnees['mot_de_passe']);

        if ($firebaseUser === null) {
            // Migration progressive : un compte métier existant peut créer
            // son compte Firebase à sa première connexion, après vérification
            // stricte de son ancien mot de passe bcrypt côté Laravel.
            $utilisateurLegacy = Utilisateur::where('email', $email)->first();

            if (
                ! $utilisateurLegacy
                || ! $utilisateurLegacy->actif
                || ! Hash::check($donnees['mot_de_passe'], $utilisateurLegacy->mot_de_passe_hash)
            ) {
                throw ValidationException::withMessages([
                    'email' => ['Adresse e-mail ou mot de passe incorrect, ou compte désactivé.'],
                ]);
            }

            $firebaseUser = $this->firebaseCreateOrSignIn(
                $apiKey,
                $email,
                $donnees['mot_de_passe'],
            );
        }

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
                            ?? config('services.firebase.super_admin_name', 'Super Administrateur'),
                        'email' => $email,
                        // Le mot de passe reste exclusivement géré par Firebase.
                        'mot_de_passe_hash' => Str::random(64),
                        'role' => Role::SUPER_ADMIN,
                        'actif' => true,
                    ]);
                } else {
                    // L'adresse explicitement autorisée par la configuration
                    // serveur est la seule pouvant recevoir ce rôle.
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

    /**
     * Retourne les données Firebase en cas de succès, null pour des
     * identifiants non reconnus. Les erreurs de service restent des 503.
     */
    private function firebaseSignIn(string $apiKey, string $email, string $password): ?array
    {
        try {
            $response = Http::acceptJson()
                ->asJson()
                ->timeout(12)
                ->post(
                    'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='.$apiKey,
                    [
                        'email' => $email,
                        'password' => $password,
                        'returnSecureToken' => true,
                    ],
                );
        } catch (ConnectionException $exception) {
            report($exception);
            abort(503, 'Le service Firebase Authentication est temporairement inaccessible.');
        }

        if ($response->successful()) {
            return $response->json();
        }

        $code = (string) $response->json('error.message', '');

        if (in_array($code, [
            'EMAIL_NOT_FOUND',
            'INVALID_PASSWORD',
            'INVALID_LOGIN_CREDENTIALS',
            'INVALID_EMAIL',
        ], true)) {
            return null;
        }

        if ($code === 'USER_DISABLED') {
            throw ValidationException::withMessages([
                'email' => ['Ce compte Firebase est désactivé. Contactez un administrateur.'],
            ]);
        }

        report(new \RuntimeException(
            'Firebase Authentication a répondu avec le code : '.($code ?: $response->status())
        ));

        abort(503, 'Firebase Authentication n’a pas pu valider la connexion.');
    }

    /**
     * Crée le compte Firebase seulement après validation de l'ancien hash SQL.
     * Si le compte existe déjà (création concurrente ou compte préprovisionné),
     * retente une connexion normale pour ne jamais contourner son mot de passe.
     */
    private function firebaseCreateOrSignIn(string $apiKey, string $email, string $password): array
    {
        try {
            $response = Http::acceptJson()
                ->asJson()
                ->timeout(12)
                ->post(
                    'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='.$apiKey,
                    [
                        'email' => $email,
                        'password' => $password,
                        'returnSecureToken' => true,
                    ],
                );
        } catch (ConnectionException $exception) {
            report($exception);
            abort(503, 'Le service Firebase Authentication est temporairement inaccessible.');
        }

        if ($response->successful()) {
            return $response->json();
        }

        $code = (string) $response->json('error.message', '');

        if ($code === 'EMAIL_EXISTS') {
            $firebaseUser = $this->firebaseSignIn($apiKey, $email, $password);

            if ($firebaseUser !== null) {
                return $firebaseUser;
            }

            throw ValidationException::withMessages([
                'email' => ['Adresse e-mail ou mot de passe incorrect.'],
            ]);
        }

        report(new \RuntimeException(
            'La création du compte Firebase a échoué : '.($code ?: $response->status())
        ));

        abort(503, 'Le compte Firebase n’a pas pu être initialisé.');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Déconnecté avec succès.']);
    }
}
