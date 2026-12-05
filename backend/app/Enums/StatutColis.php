<?php

namespace App\Enums;

enum StatutColis: string
{
    case COMMANDE             = 'COMMANDE';
    case EN_TRANSIT           = 'EN_TRANSIT';
    case ARRIVE               = 'ARRIVE';
    case PREVENU              = 'PREVENU';
    case RECUPERATION_CHOISIE = 'RECUPERATION_CHOISIE';
    case PAYE                 = 'PAYE';
    case REMIS                = 'REMIS';
    case CLOTURE              = 'CLOTURE';
}
