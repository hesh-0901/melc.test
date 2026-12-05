<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\Entreprise;
use App\Models\Utilisateur;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Crée les données de départ nécessaires pour utiliser l'application :
     * une entreprise (le « tenant ») et un compte administrateur.
     *
     * Ce seeder est volontairement « ré-exécutable » : on utilise updateOrCreate
     * sur des identifiants uniques (le slug de l'entreprise, l'email de l'admin),
     * pour qu'on puisse relancer `php artisan db:seed` sans créer de doublon
     * ni provoquer d'erreur de contrainte d'unicité.
     */
    public function run(): void
    {
        // 1) L'entreprise MELC Express.
        //    Le slug sert d'identifiant stable (et d'identifiant URL pour le futur SaaS).
        $entreprise = Entreprise::updateOrCreate(
            ['slug' => 'melc'],
            [
                'nom'   => 'MELC Express',
                'actif' => true,
            ],
        );

        // 2) Le compte administrateur rattaché à cette entreprise.
        //    Le mot de passe est haché automatiquement par le modèle (cast 'hashed').
        //    Identifiants de développement — à changer plus tard depuis la page Équipe.
        Utilisateur::updateOrCreate(
            ['email' => 'admin@melc.local'],
            [
                'entreprise_id'     => $entreprise->id,
                'nom'               => 'Administrateur',
                'mot_de_passe_hash' => 'melc1234',
                'role'              => Role::ADMIN,
                'actif'             => true,
            ],
        );
    }
}
