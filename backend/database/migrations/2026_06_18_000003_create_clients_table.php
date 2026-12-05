<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('entreprise_id')->constrained('entreprises');
            $table->string('nom');
            $table->enum('ville', ['LUBUMBASHI', 'LIKASI', 'KOLWEZI', 'AUTRE']);
            // rempli seulement si ville = AUTRE
            $table->string('autre_ville')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clients');
    }
};
