<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('missions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('entreprise_id')->constrained('entreprises');

            // Le destinataire. Tous les colis de la mission lui appartiennent.
            $table->foreignUuid('client_id')->constrained('clients');

            // L'adresse écrite, recopiée depuis la fiche de récupération au
            // moment de créer la mission. C'est une photo à l'instant T : si le
            // client déménage plus tard, l'historique de cette livraison-ci
            // reste juste.
            $table->string('adresse_livraison');

            // Le point posé à la souris par l'agent. Nul tant qu'il ne l'a pas
            // posé — l'app mobile affiche alors l'adresse écrite sans carte.
            // 8 décimales : environ un millimètre, largement assez.
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();

            $table->foreignUuid('zone_livraison_id')->nullable()
                ->constrained('zones_livraison')->nullOnDelete();

            // À qui la mission est proposée, et quel agent l'a proposée : c'est
            // cet agent qu'on préviendra à la clôture.
            $table->foreignUuid('livreur_id')->constrained('utilisateurs');
            $table->foreignUuid('assignee_par_id')->constrained('utilisateurs');

            $table->enum('statut', [
                'PROPOSEE',
                'ACCEPTEE',
                'REFUSEE',
                'EN_COURS',
                'LIVREE',
                'ECHOUEE',
            ])->default('PROPOSEE');

            // Coché par l'agent quand le client paiera au livreur. Décoché, le
            // serveur exige que les colis soient déjà au statut PAYE.
            $table->boolean('paiement_a_la_livraison')->default(false);

            // Renseigné quand le livreur décline, pour qu'un refus systématique
            // se voie.
            $table->text('motif_refus')->nullable();

            // Les quatre moments qui comptent. Chacun reste nul tant qu'il n'a
            // pas eu lieu, ce qui permet de lire l'avancement sans deviner.
            $table->timestamp('proposee_le')->nullable();
            $table->timestamp('repondue_le')->nullable();
            $table->timestamp('demarree_le')->nullable();
            $table->timestamp('terminee_le')->nullable();

            // Remplis à l'arrivée (brique 5), vides avant.
            $table->string('photo_preuve')->nullable();
            $table->string('signature')->nullable();

            // Quand l'agent a accusé réception de la clôture (brique 6).
            $table->timestamp('certifiee_le')->nullable();

            $table->timestamps();

            // La question posée en permanence par l'app du livreur : « mes
            // missions en cours ». Sans cet index, elle balaierait toute la
            // table à chaque ouverture de l'écran.
            $table->index(['livreur_id', 'statut']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('missions');
    }
};
