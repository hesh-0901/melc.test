export type StatutColis =
  | 'COMMANDE'
  | 'EN_TRANSIT'
  | 'ARRIVE'
  | 'PREVENU'
  | 'RECUPERATION_CHOISIE'
  | 'PAYE'
  | 'REMIS'
  | 'CLOTURE';

export const STATUT_LABELS: Record<StatutColis, string> = {
  COMMANDE:             'Commandé',
  EN_TRANSIT:           'En transit',
  ARRIVE:               'Arrivé',
  PREVENU:              'Client prévenu',
  RECUPERATION_CHOISIE: 'Mode choisi',
  PAYE:                 'Payé',
  REMIS:                'Remis',
  CLOTURE:              'Clôturé',
};

// Couleurs Tailwind pour chaque statut
export const STATUT_STYLES: Record<StatutColis, string> = {
  COMMANDE:             'bg-gray-100 text-gray-600',
  EN_TRANSIT:           'bg-blue-100 text-blue-700',
  ARRIVE:               'bg-indigo-100 text-indigo-700',
  PREVENU:              'bg-yellow-100 text-yellow-700',
  RECUPERATION_CHOISIE: 'bg-purple-100 text-purple-700',
  PAYE:                 'bg-green-100 text-green-700',
  REMIS:                'bg-teal-100 text-teal-700',
  CLOTURE:              'bg-gray-200 text-gray-500',
};

// Le niveau d'urgence, choisi à la création du colis. Contrairement au statut,
// il ne change pas au fil du parcours.
export type Priorite = 'EXPRESS' | 'STANDARD';

export const PRIORITE_LABELS: Record<Priorite, string> = {
  EXPRESS:  'Express',
  STANDARD: 'Standard',
};

export const PRIORITE_STYLES: Record<Priorite, string> = {
  EXPRESS:  'bg-orange-100 text-orange-700',
  STANDARD: 'bg-gray-100 text-gray-600',
};

export interface HistoriqueStatut {
  id: string;
  ancienStatut: StatutColis | null;
  nouveauStatut: StatutColis;
  note: string | null;
  creeLe: string;
  utilisateur: { id: string; nom: string } | null;
}

export type ModeRecuperation = 'ENTREPOT' | 'POINT_RELAIS' | 'DOMICILE';

export const MODE_LABELS: Record<ModeRecuperation, string> = {
  ENTREPOT:     'Retrait à l\'entrepôt',
  POINT_RELAIS: 'Point relais',
  DOMICILE:     'Livraison à domicile',
};

export interface RecuperationColis {
  mode: ModeRecuperation;
  fraisRecuperation: string;
  adresseLivraison: string | null;
  pointRelais: { id: string; nom: string; adresse: string | null } | null;
  zoneLivraison: { id: string; nom: string } | null;
}

export type MoyenPaiement = 'CASH' | 'MOBILE_MONEY';

export const MOYEN_LABELS: Record<MoyenPaiement, string> = {
  CASH:         'Espèces',
  MOBILE_MONEY: 'Mobile Money',
};

// Où en est le règlement d'un colis. Toujours CALCULÉ par le serveur à partir
// de la somme des versements — jamais stocké, donc jamais désynchronisé.
export type StatutPaiement = 'NON_PAYE' | 'PARTIEL' | 'PAYE';

export const STATUT_PAIEMENT_LABELS: Record<StatutPaiement, string> = {
  NON_PAYE: 'Non payé',
  PARTIEL:  'Partiel',
  PAYE:     'Payé',
};

export const STATUT_PAIEMENT_STYLES: Record<StatutPaiement, string> = {
  NON_PAYE: 'bg-red-100 text-red-700',
  PARTIEL:  'bg-amber-100 text-amber-700',
  PAYE:     'bg-green-100 text-green-700',
};

/** Un versement reçu. Un colis peut en avoir plusieurs. */
export interface Versement {
  id: string;
  montant: string;
  moyenPaiement: MoyenPaiement;
  referencePaiement: string | null;
  creeLe: string;
  enregistrePar: string | null;
}

/**
 * L'état du règlement d'un colis : les totaux, puis le détail des versements.
 *
 * Le découpage transport / récupération vient du colis et non des versements —
 * répartir un versement partiel entre les deux serait arbitraire.
 */
export interface Paiement {
  statut: StatutPaiement;
  montantTransport: string;
  montantRecuperation: string;
  montantDu: string;
  montantPaye: string;
  resteAPayer: string;
  versements: Versement[];
}

export interface Colis {
  id: string;
  referenceMelc: string;
  statut: StatutColis;
  natureMarchandise: string;
  quantite: number;
  poids: string;
  fraisTransport: string;
  priorite: Priorite;
  client: { id: string; nom: string };
  envoi: { id: string; reference: string };
  creeLe: string;
  // Présents seulement dans la réponse du endpoint détail
  historiques?: HistoriqueStatut[];
  recuperation?: RecuperationColis | null;
  paiement?: Paiement | null;
}
