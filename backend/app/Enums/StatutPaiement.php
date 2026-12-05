<?php

namespace App\Enums;

/**
 * Où en est le règlement d'un colis.
 *
 * ⚠️ Jamais stocké en base : toujours DÉDUIT de la somme des versements
 * comparée aux frais du colis (voir Colis::statutPaiement). Une colonne
 * « statut de paiement » finirait par mentir le jour où un versement est
 * ajouté, corrigé ou supprimé sans qu'on pense à la mettre à jour.
 */
enum StatutPaiement: string
{
    case NON_PAYE = 'NON_PAYE';
    case PARTIEL  = 'PARTIEL';
    case PAYE     = 'PAYE';
}
