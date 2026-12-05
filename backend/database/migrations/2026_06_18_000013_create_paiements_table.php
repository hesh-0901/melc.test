<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('paiements', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('colis_id')->unique()->constrained('colis')->cascadeOnDelete();
            $table->foreignUuid('utilisateur_id')->constrained('utilisateurs');
            $table->decimal('montant_transport', 10, 2);
            $table->decimal('montant_recuperation', 10, 2)->default(0);
            $table->decimal('montant_total', 10, 2);
            $table->enum('moyen_paiement', ['CASH', 'MOBILE_MONEY']);
            $table->string('reference_paiement')->nullable(); // ex : numéro transaction M-Pesa
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paiements');
    }
};
