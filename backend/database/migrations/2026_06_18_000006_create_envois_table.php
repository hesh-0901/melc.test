<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('envois', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('entreprise_id')->constrained('entreprises');
            $table->string('reference'); // ex: "PA26D663" — identifiant du fichier chinois
            $table->date('date_import');
            $table->timestamps();

            // on ne peut pas importer le même envoi deux fois
            $table->unique(['entreprise_id', 'reference']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('envois');
    }
};
