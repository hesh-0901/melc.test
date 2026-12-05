/**
 * Types des missions de livraison, calqués sur ce que renvoie l'API.
 *
 * La référence est `MissionResource` côté Laravel : si un champ n'y figure pas,
 * il ne figure pas ici.
 *
 * ⚠️ Comme pour les colis, les décimales de Laravel arrivent en JSON sous forme
 * de CHAÎNES ("115.00"). Utiliser `nombre()` de types/colis avant tout calcul.
 */

import type { Decimal, Priorite, StatutColis } from './colis';

/** Les six états d'une mission (côté backend : App\Enums\StatutMission). */
export type StatutMission =
  | 'PROPOSEE'
  | 'ACCEPTEE'
  | 'REFUSEE'
  | 'EN_COURS'
  | 'LIVREE'
  | 'ECHOUEE';

export const LIBELLES_MISSION: Record<StatutMission, string> = {
  PROPOSEE: 'À accepter',
  ACCEPTEE: 'Acceptée',
  REFUSEE:  'Refusée',
  EN_COURS: 'En route',
  LIVREE:   'Livrée',
  ECHOUEE:  'Échouée',
};

/**
 * Une mission qui demande encore quelque chose au livreur.
 *
 * Sert à séparer « ce que j'ai à faire » de « ce qui est derrière moi » dans la
 * liste, et à savoir si l'écran doit afficher des boutons d'action.
 */
export function estEnCours(statut: StatutMission): boolean {
  return statut === 'PROPOSEE' || statut === 'ACCEPTEE' || statut === 'EN_COURS';
}

/**
 * Séparateur entre le motif coché et la précision écrite, dans le motif
 * d'échec envoyé au serveur : « Client absent — Sonné trois fois ».
 * L'écran de détail le relit pour afficher les deux séparément.
 */
export const SEPARATEUR_MOTIF = ' — ';

/** Un colis à l'intérieur d'une mission. */
export interface ColisDeMission {
  id: string;
  referenceMelc: string;
  natureMarchandise: string;
  quantite: number;
  poids: Decimal;
  priorite: Priorite;
  statut: StatutColis;
  /** Null tant que le livreur ne l'a pas scanné à l'arrivée (brique 5). */
  scanneLe: string | null;
}

export interface Mission {
  id: string;
  statut: StatutMission;
  /** Déduite des colis par le serveur : Express dès qu'un seul l'est. */
  priorite: Priorite;
  client: { id: string; nom: string; telephone: string | null };
  adresseLivraison: string;
  /** Nulles si l'agent n'a pas posé le point : l'écran se rabat sur l'adresse écrite. */
  latitude: Decimal | null;
  longitude: Decimal | null;
  zoneLivraison: { id: string; nom: string } | null;
  livreur: { id: string; nom: string };
  assigneePar: { id: string; nom: string };
  paiementALaLivraison: boolean;
  /** « 0.00 » quand l'argent a déjà été encaissé au bureau. */
  montantAEncaisser: Decimal;
  /** Ce que valent tous les colis de la mission (transport + récupération). */
  montantDu: Decimal;
  /** Ce qui en a déjà été réglé, au bureau comme au livreur. */
  montantPaye: Decimal;
  motifRefus: string | null;
  /** Pourquoi la remise n'a pas eu lieu. Distinct du refus, qui précède le départ. */
  motifEchec: string | null;
  /** Où en sont les trois preuves de la remise. */
  preuves: {
    /**
     * Un simple indicateur, pas l'image : le cliché se lit sur
     * `GET /missions/{id}/photo`. L'inclure ici alourdirait chaque liste.
     */
    photo: boolean;
    /** Le tracé vectoriel lui-même, assez léger pour voyager avec la mission. */
    signature: string | null;
    colisScannes: number;
    colisTotal: number;
  };
  proposeeLe: string | null;
  repondueLe: string | null;
  demarreeLe: string | null;
  termineeLe: string | null;
  certifieeLe: string | null;
  /** L'agent du bureau qui a contrôlé la mission une fois terminée. */
  certifieePar: { id: string; nom: string } | null;
  colis: ColisDeMission[];
  creeLe: string;
  modifieLe: string;
}
