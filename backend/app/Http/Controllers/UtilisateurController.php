<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Resources\UtilisateurResource;
use App\Models\Utilisateur;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class UtilisateurController extends Controller
{
    // Rôles qu'un admin peut créer ou attribuer (pas SUPER_ADMIN — réservé plateforme)
    private const ROLES_GÉRABLES = [Role::ADMIN->value, Role::AGENT->value, Role::LIVREUR->value];

    // Liste les utilisateurs de l'entreprise (sauf les super-admins plateforme)
    public function index(Request $request): AnonymousResourceCollection
    {
        $utilisateurs = Utilisateur::where('entreprise_id', $request->user()->entreprise_id)
            ->where('role', '!=', Role::SUPER_ADMIN)
            ->orderBy('nom')
            ->get();

        return UtilisateurResource::collection($utilisateurs);
    }

    // Crée un nouvel utilisateur dans la même entreprise
    public function store(Request $request): UtilisateurResource
    {
        $donnees = $request->validate([
            'nom'          => ['required', 'string', 'max:255'],
            'email'        => ['required', 'email', 'unique:utilisateurs,email'],
            'role'         => ['required', Rule::in(self::ROLES_GÉRABLES)],
            'mot_de_passe' => ['required', 'string', 'min:8'],
        ]);

        $utilisateur = Utilisateur::create([
            'entreprise_id'    => $request->user()->entreprise_id,
            'nom'              => $donnees['nom'],
            'email'            => $donnees['email'],
            'mot_de_passe_hash' => $donnees['mot_de_passe'],
            'role'             => $donnees['role'],
            'actif'            => true,
        ]);

        return new UtilisateurResource($utilisateur);
    }

    // Modifie le nom, l'email ou le rôle d'un utilisateur
    public function update(Request $request, string $id): UtilisateurResource
    {
        $utilisateur = Utilisateur::where('entreprise_id', $request->user()->entreprise_id)
            ->where('role', '!=', Role::SUPER_ADMIN)
            ->findOrFail($id);

        $donnees = $request->validate([
            'nom'   => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', Rule::unique('utilisateurs', 'email')->ignore($id)],
            'role'  => ['sometimes', Rule::in(self::ROLES_GÉRABLES)],
        ]);

        $utilisateur->update($donnees);

        return new UtilisateurResource($utilisateur->fresh());
    }

    // Active ou désactive un utilisateur (un admin ne peut pas se désactiver lui-même)
    public function toggleActif(Request $request, string $id): UtilisateurResource
    {
        if ($id === $request->user()->id) {
            abort(403, 'Vous ne pouvez pas désactiver votre propre compte.');
        }

        $utilisateur = Utilisateur::where('entreprise_id', $request->user()->entreprise_id)
            ->where('role', '!=', Role::SUPER_ADMIN)
            ->findOrFail($id);

        $utilisateur->update(['actif' => !$utilisateur->actif]);

        return new UtilisateurResource($utilisateur->fresh());
    }
}
