<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('utilisateurs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            // null = super-admin plateforme, sans entreprise
            $table->foreignUuid('entreprise_id')->nullable()->constrained('entreprises');
            $table->string('nom');
            $table->string('email')->unique();
            $table->string('mot_de_passe_hash');
            $table->enum('role', ['SUPER_ADMIN', 'ADMIN', 'AGENT', 'LIVREUR']);
            $table->boolean('actif')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('utilisateurs');
    }
};
