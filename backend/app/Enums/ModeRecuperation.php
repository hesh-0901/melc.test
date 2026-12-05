<?php

namespace App\Enums;

enum ModeRecuperation: string
{
    case ENTREPOT     = 'ENTREPOT';
    case POINT_RELAIS = 'POINT_RELAIS';
    case DOMICILE     = 'DOMICILE';
}
