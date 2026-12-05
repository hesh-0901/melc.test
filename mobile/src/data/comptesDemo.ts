/**
 * Comptes de démonstration, utilisés uniquement quand AUTH_STATIQUE est à
 * `true` (voir config.ts).
 *
 * ⚠️ Ce ne sont PAS de vrais comptes : aucun mot de passe n'est vérifié et
 * rien n'est envoyé au serveur. Ils servent seulement à essayer l'app sans
 * backend. À supprimer quand la vraie connexion sera activée.
 *
 * On en propose un par rôle, car les onglets affichés en dépendent :
 * un livreur voit « Tournée », un agent voit « Colis » et « Scanner ».
 */

import type { UtilisateurConnecte } from '../types/utilisateur';

export const COMPTES_DEMO: { email: string; utilisateur: UtilisateurConnecte }[] = [
  {
    email: 'agent@melc.cd',
    utilisateur: { id: 'demo-agent', nom: 'Agent MELC', role: 'AGENT' },
  },
  {
    email: 'livreur@melc.cd',
    utilisateur: { id: 'demo-livreur', nom: 'Livreur MELC', role: 'LIVREUR' },
  },
  {
    email: 'admin@melc.cd',
    utilisateur: { id: 'demo-admin', nom: 'Admin MELC', role: 'ADMIN' },
  },
];

/** Cherche un compte de démonstration par son email (insensible à la casse). */
export function compteDemoPour(email: string) {
  const recherche = email.trim().toLowerCase();
  return COMPTES_DEMO.find((c) => c.email === recherche);
}
