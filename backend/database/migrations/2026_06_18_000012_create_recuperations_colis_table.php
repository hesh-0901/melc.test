<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recuperations_colis', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('colis_id')->unique()->constrained('colis')->cascadeOnDelete();
            $table->enum('mode', ['ENTREPOT', 'POINT_RELAIS', 'DOMICILE']);
            $table->foreignUuid('point_relais_id')->nullable()->constrained('points_relais')->nullOnDelete();
            $table->foreignUuid('zone_livraison_id')->nullable()->constrained('zones_livraison')->nullOnDelete();
            $table->string('adresse_livraison')->nullable();
            $table->decimal('frais_recuperation', 10, 2)->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recuperations_colis');
    }
};
