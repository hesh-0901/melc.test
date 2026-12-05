<?php

namespace App\Enums;

enum MoyenPaiement: string
{
    case CASH         = 'CASH';
    case MOBILE_MONEY = 'MOBILE_MONEY';
}
