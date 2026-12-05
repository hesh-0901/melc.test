import type { Priorite, StatutColis, StatutPaiement } from './colis';

/**
 * Où en est une mission de livraison (côté backend : App\Enums\StatutMission).
 *
 * Parcours normal : PROPOSEE → ACCEPTEE → EN_COURS → LIVREE.
 * Deux sorties : REFUSEE (le livreur décline) et ECHOUEE (client absent).
 */
export type StatutMission =
  | 'PROPOSEE'
  | 'ACCEPTEE'
  | 'REFUSEE'
  | 'EN_COURS'
  | 'LIVREE'
  | 'ECHOUEE';

export const MISSION_STATUT_LABELS: Record<StatutMission, string> = {
  PROPOSEE: 'Proposée',
  ACCEPTEE: 'Acceptée',
  REFUSEE:  'Refusée',
  EN_COURS: 'En route',
  LIVREE:   'Livrée',
  ECHOUEE:  'Échouée',
};

// Le vert est réservé à ce qui s'est bien fini ; le rouge à ce qui a échoué.
// Un agent doit lire l'état d'une tournée à la couleur, sans lire le texte.
export const MISSION_STATUT_STYLES: Record<StatutMission, string> = {
  PROPOSEE: 'bg-amber-100 text-amber-700',   // en attente du livreur
  ACCEPTEE: 'bg-blue-100 text-blue-700',     // pris en charge
  REFUSEE:  'bg-gray-200 text-gray-600',     // classé sans suite
  EN_COURS: 'bg-indigo-100 text-indigo-700', // sur la route
  LIVREE:   'bg-green-100 text-green-700',   // terminé
  ECHOUEE:  'bg-red-100 text-red-700',       // à reprendre
};

/** Un colis vu depuis une mission. */
export interface ColisDeMission {
  id: string;
  referenceMelc: string;
  natureMarchandise: string;
  quantite: number;
  poids: string;
  priorite: Priorite;
  statut: StatutColis;
  /** Null tant que le livreur ne l'a pas scanné sur place (brique 5). */
  scanneLe: string | null;
}

export interface Mission {
  id: string;
  statut: StatutMission;
  /** Déduite des colis par le serveur : Express dès qu'un seul l'est. */
  priorite: Priorite;
  client: { id: string; nom: string; telephone: string | null };
  adresseLivraison: string;
  /** Null tant que l'agent n'a pas posé le point sur la carte. */
  latitude: string | null;
  longitude: string | null;
  zoneLivraison: { id: string; nom: string } | null;
  livreur: { id: string; nom: string };
  assigneePar: { id: string; nom: string };
  paiementALaLivraison: boolean;
  /** « 0.00 » quand l'argent a déjà été encaissé au bureau. */
  montantAEncaisser: string;
  motifRefus: string | null;
  /** Pourquoi la remise n'a pas eu lieu. Distinct du refus, qui précède le départ. */
  motifEchec: string | null;
  /**
   * Les trois preuves de la remise.
   *
   * ⚠️ `photo` est un indicateur, pas l'image : le cliché se lit sur
   * `GET /missions/{id}/photo`, une route authentifiée. `signature` est le
   * tracé vectoriel, à redessiner dans un <svg viewBox="0 0 1000 500">.
   */
  preuves: {
    photo: boolean;
    signature: string | null;
    colisScannes: number;
    colisTotal: number;
  };
  proposeeLe: string | null;
  repondueLe: string | null;
  demarreeLe: string | null;
  termineeLe: string | null;
  certifieeLe: string | null;
  /**
   * Qui a contrôlé la mission.
   *
   * Distinct d'`assigneePar` : c'est normalement le même agent, mais celui qui
   * a confié la mission peut être absent le lendemain et un collègue certifier
   * à sa place.
   */
  certifieePar: { id: string; nom: string } | null;
  colis: ColisDeMission[];
  creeLe: string;
  modifieLe: string;
}

/** Un livreur et sa charge du moment, pour l'écran d'assignation. */
export interface Livreur {
  id: string;
  nom: string;
  email: string;
  missionsEnCours: number;
  /** Calculé par le serveur, jamais saisi à la main. */
  libre: boolean;
}

/**
 * Un groupe de colis prêts à partir ensemble : même client, même adresse.
 *
 * Le regroupement est fait par le serveur — chaque groupe correspond
 * exactement à une mission possible, l'agent n'a rien à assembler lui-même.
 */
export interface GroupeAssignable {
  cle: string;
  client: { id: string; nom: string };
  adresseLivraison: string;
  zoneLivraison: { id: string; nom: string } | null;
  priorite: Priorite;
  tousPayes: boolean;
  /** La somme des SOLDES du groupe : un colis à moitié réglé n'y compte que pour son reste. */
  montantDu: string;
  /** Le point posé lors d'une livraison précédente à la même adresse, s'il existe. */
  pointSuggere: { latitude: string; longitude: string } | null;
  colis: (ColisDeMission & {
    statutPaiement: StatutPaiement;
    resteAPayer: string;
  })[];
}
