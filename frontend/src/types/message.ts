/** Un message échangé entre un livreur et le bureau. Reflète MessageResource. */
export interface Message {
  id: string;
  texte: string;
  auteur: { id: string; nom: string; role: string };
  /** De quel côté vient le message — calculé par le serveur, pas ici. */
  duLivreur: boolean;
  /** Nul sur le fil général d'un livreur. */
  missionId: string | null;
  livreurId: string;
  luLe: string | null;
  creeLe: string;
}

/**
 * Combien de messages attendent une réponse, et où.
 *
 * Les deux dictionnaires sont indexés par identifiant : `missions[idMission]`
 * et `livreurs[idLivreur]`. C'est ce qui permet d'allumer une pastille sur la
 * bonne ligne sans recharger toute la page.
 */
export interface ResumeMessages {
  total: number;
  missions: Record<string, number>;
  livreurs: Record<string, number>;
}

/** Un résumé vide, pour éviter d'avoir à tester la nullité partout. */
export const RESUME_VIDE: ResumeMessages = { total: 0, missions: {}, livreurs: {} };
