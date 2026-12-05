<?php

namespace App\Enums;

/**
 * Niveau d'urgence d'un colis, choisi à sa création.
 *
 * EXPRESS remonte le colis en tête des listes et des missions de livraison ;
 * STANDARD est le rythme normal. C'est un choix commercial, pas un statut : il
 * ne change pas au fil du parcours du colis.
 */
enum Priorite: string
{
    case EXPRESS  = 'EXPRESS';
    case STANDARD = 'STANDARD';
}
