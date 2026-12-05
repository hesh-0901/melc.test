<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('colis', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('entreprise_id')->constrained('entreprises');
            $table->foreignUuid('envoi_id')->constrained('envois');
            $table->foreignUuid('client_id')->constrained('clients');
            $table->string('reference_melc')->unique(); // ex: "MELC-2026-00123"
            $table->string('nature_marchandise');
            $table->integer('quantite');
            $table->decimal('poids', 10, 3); // kg
            $table->decimal('frais_transport', 10, 2);
            $table->enum('statut', [
                'COMMANDE',
                'EN_TRANSIT',
                'ARRIVE',
                'PREVENU',
                'RECUPERATION_CHOISIE',
                'PAYE',
                'REMIS',
                'CLOTURE',
            ])->default('COMMANDE');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('colis');
    }
};
