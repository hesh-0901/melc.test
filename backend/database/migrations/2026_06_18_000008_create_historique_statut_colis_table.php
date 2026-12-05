<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('historique_statut_colis', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('colis_id')->constrained('colis');
            // null si c'est la création initiale du colis
            $table->enum('ancien_statut', [
                'COMMANDE', 'EN_TRANSIT', 'ARRIVE', 'PREVENU',
                'RECUPERATION_CHOISIE', 'PAYE', 'REMIS', 'CLOTURE',
            ])->nullable();
            $table->enum('nouveau_statut', [
                'COMMANDE', 'EN_TRANSIT', 'ARRIVE', 'PREVENU',
                'RECUPERATION_CHOISIE', 'PAYE', 'REMIS', 'CLOTURE',
            ]);
            // null si changement automatique (ex: import)
            $table->foreignUuid('utilisateur_id')->nullable()->constrained('utilisateurs');
            // obligatoire en pratique quand le statut recule
            $table->text('note')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('historique_statut_colis');
    }
};
