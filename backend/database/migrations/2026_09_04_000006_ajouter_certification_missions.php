<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Qui a certifié la mission.
 *
 * `certifiee_le` existait déjà (brique 2) ; il lui manquait le nom de la
 * personne. Sans lui, on saurait qu'une livraison a été vérifiée sans savoir
 * par qui — inutile le jour où un client conteste une remise.
 *
 * ⚠️ Distinct de `assignee_par_id` : c'est normalement le même agent, mais pas
 * toujours. Celui qui a confié la mission le lundi peut être absent le mardi,
 * et un collègue certifie à sa place. Réutiliser le même champ effacerait qui
 * a réellement contrôlé.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('missions', function (Blueprint $table) {
            $table->foreignUuid('certifiee_par_id')->nullable()
                ->after('certifiee_le')
                ->constrained('utilisateurs')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('missions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('certifiee_par_id');
        });
    }
};
