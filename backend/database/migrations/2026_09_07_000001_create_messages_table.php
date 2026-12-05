<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * La messagerie entre le livreur et le bureau (brique 7).
 *
 * 💡 Une seule table pour DEUX sortes de conversations, distinguées par
 * `mission_id` :
 *
 *   — renseigné → le fil d'une livraison précise. « Portail fermé », « le
 *     client conteste le montant ». Le contexte est automatique : l'agent lit
 *     ces messages dans le tiroir de la mission, à côté des preuves.
 *
 *   — nul → le fil général du livreur. Ce qui ne concerne aucune livraison :
 *     une panne de moto, un retard, une fin de journée. Sans lui, un livreur
 *     bloqué n'aurait nulle part où le dire.
 *
 * ⚠️ Deux tables auraient dupliqué toutes les requêtes (compter les non-lus,
 * lister les fils d'un livreur) et tout l'écran mobile. Une colonne nullable
 * les réunit sans rien coûter.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('messages', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('entreprise_id')->constrained('entreprises');

            // Nul = le fil général du livreur. Voir l'en-tête de ce fichier.
            //
            // Effacement en cascade : une mission supprimée emporte sa
            // conversation, qui n'aurait plus de sens seule.
            $table->foreignUuid('mission_id')->nullable()
                ->constrained('missions')->cascadeOnDelete();

            // De quel livreur est ce fil. Toujours renseigné, y compris sur un
            // fil de mission — où il vaut forcément le livreur assigné.
            //
            // 💡 C'est une recopie assumée : elle permet de répondre à « tous
            // les fils de ce livreur » et « combien de non-lus pour lui » sans
            // jointure, deux questions posées à chaque ouverture de l'app. Elle
            // est sûre parce qu'une mission ne change jamais de livreur : un
            // refus ferme la mission et l'agent en crée une autre.
            $table->foreignUuid('livreur_id')->constrained('utilisateurs');

            // Qui a écrit. Distinct de `livreur_id` : sur le fil d'un livreur,
            // l'auteur est tantôt lui, tantôt un agent du bureau.
            $table->foreignUuid('auteur_id')->constrained('utilisateurs');

            $table->text('texte');

            // Quand le camp d'en face a vu le message, et qui l'a vu.
            //
            // ⚠️ « Lu » vaut pour tout un camp, pas par personne. Un message du
            // livreur lu par un agent est lu pour le bureau entier. C'est
            // volontaire : dans un bureau de quelques personnes, ce qui compte
            // est « quelqu'un a-t-il vu ça », pas « qui exactement ne l'a pas
            // encore ouvert ». Le nom est gardé pour savoir à qui s'adresser.
            $table->timestamp('lu_le')->nullable();
            $table->foreignUuid('lu_par_id')->nullable()
                ->constrained('utilisateurs')->nullOnDelete();

            $table->timestamps();

            // Lire un fil, dans l'ordre : la requête de chaque ouverture d'écran.
            $table->index(['livreur_id', 'mission_id', 'created_at']);

            // Compter les non-lus : « les messages que ce camp n'a pas vus ».
            // Sans cet index, chaque rafraîchissement balaierait toute la table.
            $table->index(['entreprise_id', 'lu_le']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('messages');
    }
};
