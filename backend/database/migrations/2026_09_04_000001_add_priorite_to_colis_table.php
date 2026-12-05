<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('colis', function (Blueprint $table) {
            // Les colis déjà en base deviennent STANDARD : c'était le rythme
            // par défaut avant que la distinction existe.
            $table->enum('priorite', ['EXPRESS', 'STANDARD'])
                ->default('STANDARD')
                ->after('frais_transport');
        });
    }

    public function down(): void
    {
        Schema::table('colis', function (Blueprint $table) {
            $table->dropColumn('priorite');
        });
    }
};
