/**
 * Ce que l'application sait des colis : leurs statuts, leur priorité, et les
 * montants.
 *
 * Depuis que l'app est réservée aux livreurs, elle ne lit plus les colis un
 * par un : elle les reçoit à l'intérieur des missions (voir types/mission).
 * Les types de la liste et du détail des colis, devenus inutiles, ont été
 * retirés ; ils restent dans l'historique git si l'app y revient un jour.
 *
 * ⚠️ Piège des montants. Les colonnes `decimal` de Laravel arrivent en JSON
 * sous forme de CHAÎNES ("120.00"), pas de nombres. Additionner deux chaînes en
 * JavaScript les colle bout à bout : "120.00" + "15.00" donnerait "120.0015.00".
 * D'où le type `Decimal` ci-dessous et la fonction `nombre()` à utiliser avant
 * tout calcul ou tout affichage arrondi.
 */

/** Les huit statuts du parcours (côté backend : App\Enums\StatutColis). */
export type StatutColis =
  | 'COMMANDE'
  | 'EN_TRANSIT'
  | 'ARRIVE'
  | 'PREVENU'
  | 'RECUPERATION_CHOISIE'
  | 'PAYE'
  | 'REMIS'
  | 'CLOTURE';

/**
 * Le niveau d'urgence, fixé à la création du colis (côté backend : App\Enums\Priorite).
 *
 * Contrairement au statut, il ne bouge pas au fil du parcours : c'est un choix
 * commercial, pas une étape.
 */
export type Priorite = 'EXPRESS' | 'STANDARD';

/** Un montant ou un poids venant de l'API : toujours une chaîne. Voir `nombre()`. */
export type Decimal = string;

/** Convertit un décimal de l'API en nombre utilisable. `null` devient 0. */
export function nombre(valeur: Decimal | null | undefined): number {
  if (valeur == null) return 0;
  const n = Number(valeur);
  return Number.isFinite(n) ? n : 0;
}

/** Formate un montant pour l'affichage, ex. « 120,00 $ ». */
export function montant(valeur: Decimal | null | undefined): string {
  return `${nombre(valeur).toFixed(2)} $`;
}

/**
 * Où en est le règlement d'un colis (côté backend : App\Enums\StatutPaiement).
 *
 * Toujours CALCULÉ par le serveur à partir de la somme des versements — jamais
 * stocké, donc jamais désynchronisé.
 */
export type StatutPaiement = 'NON_PAYE' | 'PARTIEL' | 'PAYE';

export const LIBELLES_PAIEMENT: Record<StatutPaiement, string> = {
  NON_PAYE: 'Non payé',
  PARTIEL:  'Partiel',
  PAYE:     'Payé',
};
