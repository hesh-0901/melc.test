<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Prépare les colonnes des preuves de livraison.
 *
 * Deux ajustements à ce que la brique 2 avait posé :
 *
 * 1. `signature` passe de 255 caractères à un texte libre. La signature n'est
 *    pas un chemin de fichier mais le TRACÉ du doigt, enregistré comme dessin
 *    vectoriel : quelques milliers de caractères. Stocké en base plutôt qu'en
 *    fichier, il est sauvegardé avec la ligne, ne peut pas se désolidariser
 *    d'elle, et le back-office le redessine sans rien télécharger.
 *
 * 2. `motif_echec` rejoint `motif_refus`. Deux champs distincts pour deux
 *    choses distinctes : refuser une mission avant de partir n'a rien à voir
 *    avec échouer à la livrer une fois sur place, et les confondre rendrait
 *    l'historique illisible.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('missions', function (Blueprint $table) {
            $table->text('signature')->nullable()->change();
            $table->text('motif_echec')->nullable()->after('motif_refus');
        });
    }

    public function down(): void
    {
        Schema::table('missions', function (Blueprint $table) {
            $table->dropColumn('motif_echec');
            // ⚠️ Retour en arrière destructeur : un tracé plus long que 255
            // caractères — c'est-à-dire toute vraie signature — serait tronqué.
            $table->string('signature', 255)->nullable()->change();
        });
    }
};
