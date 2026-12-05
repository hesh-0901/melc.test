<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('codes_client', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('client_id')->constrained('clients');
            // copie dénormalisée pour pouvoir poser la contrainte d'unicité par entreprise
            $table->foreignUuid('entreprise_id')->constrained('entreprises');
            $table->string('code'); // ex: "54100"

            // un même code ne peut pas appartenir à deux clients dans la même entreprise
            $table->unique(['entreprise_id', 'code']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('codes_client');
    }
};
