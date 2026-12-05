<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sequences_colis', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('entreprise_id')->constrained('entreprises');
            $table->smallInteger('annee');
            // incrémenté à chaque nouveau colis pour générer la référence MELC-{annee}-{compteur}
            $table->integer('compteur')->default(0);

            $table->unique(['entreprise_id', 'annee']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sequences_colis');
    }
};
