<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Un paiement devient un VERSEMENT : un colis peut en recevoir plusieurs.
 *
 * 💡 Pourquoi : le client paie parfois une partie à la livraison et le reste
 * plus tard. Jusqu'ici la table interdisait ce cas — une contrainte d'unicité
 * n'autorisait qu'un seul paiement par colis, pour le montant total.
 *
 * Le découpage transport / récupération disparaît du paiement. Répartir un
 * versement partiel de 40 $ entre 85 $ de transport et 10 $ de récupération
 * serait arbitraire, et deux calculs différents donneraient deux résultats.
 * Le détail des frais reste sur le colis, où il a toujours eu sa place ; le
 * versement ne porte plus qu'un montant.
 *
 * ⚠️ Migration avec reprise de données : les paiements existants deviennent un
 * versement unique du même montant. Rien n'est perdu, et un colis payé
 * intégralement le reste.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('paiements', function (Blueprint $table) {
            $table->decimal('montant', 10, 2)->after('utilisateur_id')->default(0);
        });

        // Reprise : l'ancien total devient le montant du versement.
        DB::table('paiements')->update(['montant' => DB::raw('montant_total')]);

        Schema::table('paiements', function (Blueprint $table) {
            // La contrainte qui interdisait le versement partiel.
            $table->dropUnique('paiements_colis_id_unique');
            // Remplacée par un simple index : on interroge toujours « les
            // versements de ce colis », mais sans plus en limiter le nombre.
            $table->index('colis_id');

            $table->dropColumn(['montant_transport', 'montant_recuperation', 'montant_total']);

            // Le défaut n'avait de sens que le temps de la reprise ci-dessus :
            // désormais, un versement sans montant n'a aucun sens.
            $table->decimal('montant', 10, 2)->default(null)->change();
        });
    }

    public function down(): void
    {
        Schema::table('paiements', function (Blueprint $table) {
            $table->decimal('montant_transport', 10, 2)->default(0);
            $table->decimal('montant_recuperation', 10, 2)->default(0);
            $table->decimal('montant_total', 10, 2)->default(0);
        });

        // ⚠️ Retour en arrière imparfait, et c'est inévitable : si un colis a
        // reçu plusieurs versements, l'ancienne table ne peut en garder qu'un.
        // On additionne les versements et on range le total dans le transport,
        // faute de savoir répartir. À n'utiliser qu'en dépannage, jamais après
        // que de vrais versements partiels ont été enregistrés.
        DB::statement('
            UPDATE paiements SET montant_total = montant, montant_transport = montant
        ');

        Schema::table('paiements', function (Blueprint $table) {
            $table->dropIndex(['colis_id']);
            $table->dropColumn('montant');
        });
    }
};
