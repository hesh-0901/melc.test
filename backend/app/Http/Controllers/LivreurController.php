<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Enums\StatutMission;
use App\Http\Resources\LivreurResource;
use App\Models\Utilisateur;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LivreurController extends Controller
{
    /**
     * Les livreurs de l'entreprise, avec leur charge du moment.
     *
     * C'est l'écran que l'agent regarde avant d'assigner une mission : qui est
     * libre, qui a déjà trois courses en cours.
     *
     * Volontairement séparé de `/utilisateurs`, qui est réservé aux admins :
     * assigner une mission est le travail quotidien d'un agent, il doit pouvoir
     * lire cette liste sans avoir les droits d'administration.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        if ($request->user()->role === Role::LIVREUR) {
            abort(403, 'Un livreur n\'a pas accès à la liste des livreurs.');
        }

        $livreurs = Utilisateur::where('entreprise_id', $request->user()->entreprise_id)
            ->where('role', Role::LIVREUR)
            ->where('actif', true)
            // Les livreurs désactivés sont exclus : on ne peut pas leur confier
            // de mission, les afficher n'inviterait qu'à essayer.
            ->withCount(['missions as missions_en_cours_count' => fn($q) =>
                $q->whereIn('statut', StatutMission::enCours())
            ])
            ->orderBy('nom')
            ->get();

        return LivreurResource::collection($livreurs);
    }
}
