<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('colis_mission', function (Blueprint $table) {
            // Pas d'identifiant propre : une table de liaison est identifiée par
            // le couple qu'elle relie. C'est aussi ce qui permet à Laravel de
            // rattacher un colis sans avoir à inventer un UUID de plus.
            $table->foreignUuid('mission_id')->constrained('missions')->cascadeOnDelete();
            $table->foreignUuid('colis_id')->constrained('colis')->cascadeOnDelete();

            // Rempli à l'arrivée, quand le livreur scanne ce colis précis
            // (étape 1 des trois). Nul = pas encore scanné : c'est ce qui permet
            // à l'app d'afficher « 2 colis sur 3 scannés ».
            $table->timestamp('scanne_le')->nullable();

            $table->timestamps();

            // Un même colis ne peut figurer qu'une fois dans une mission donnée.
            // ⚠️ La contrainte s'arrête là exprès : un colis refusé par un
            // livreur doit pouvoir repartir dans une NOUVELLE mission. La règle
            // « pas deux missions en cours pour le même colis » ne peut donc pas
            // s'écrire ici — elle est vérifiée par MissionController::store.
            $table->primary(['mission_id', 'colis_id']);

            // Pour répondre vite à « ce colis est-il déjà en livraison ? ».
            $table->index('colis_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('colis_mission');
    }
};
