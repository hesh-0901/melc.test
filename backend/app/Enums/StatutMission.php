<?php

namespace App\Enums;

/**
 * Où en est une mission de livraison.
 *
 * Le parcours normal :
 *   PROPOSEE → ACCEPTEE → EN_COURS → LIVREE
 *
 * Les deux sorties possibles :
 *   PROPOSEE → REFUSEE   (le livreur décline : les colis redeviennent assignables)
 *   EN_COURS → ECHOUEE   (client absent, adresse introuvable, colis refusé)
 *
 * ECHOUEE existe dès la première version volontairement : sans elle, un livreur
 * face à un client absent n'aurait le choix qu'entre mentir et laisser la
 * mission ouverte indéfiniment.
 */
enum StatutMission: string
{
    case PROPOSEE = 'PROPOSEE';
    case ACCEPTEE = 'ACCEPTEE';
    case REFUSEE  = 'REFUSEE';
    case EN_COURS = 'EN_COURS';
    case LIVREE   = 'LIVREE';
    case ECHOUEE  = 'ECHOUEE';

    /**
     * Les statuts qui « occupent » un livreur.
     *
     * Sert à deux choses : dire à l'agent si un livreur est libre, et empêcher
     * qu'un colis parte dans deux missions à la fois.
     */
    public static function enCours(): array
    {
        return [self::PROPOSEE, self::ACCEPTEE, self::EN_COURS];
    }

    /** Une mission terminée ne bouge plus : ni acceptation, ni scan, ni photo. */
    public function estTerminee(): bool
    {
        return in_array($this, [self::REFUSEE, self::LIVREE, self::ECHOUEE], true);
    }
}
