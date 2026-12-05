/** Rôles définis côté backend (App\Enums\Role). */
export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'AGENT' | 'LIVREUR';

export const LIBELLES_ROLE: Record<Role, string> = {
  SUPER_ADMIN: 'Super administrateur',
  ADMIN:       'Administrateur',
  AGENT:       'Agent',
  LIVREUR:     'Livreur',
};

/**
 * Utilisateur connecté, tel que /auth/login le renvoie.
 *
 * Volontairement réduit à ce dont l'application a besoin. La connexion renvoie
 * aussi `entrepriseId`, utile au back-office pour écouter la ligne d'alerte de
 * la messagerie ; ici, le livreur écoute son propre canal, identifié par son
 * `id`, et n'a donc rien à en faire.
 */
export interface UtilisateurConnecte {
  id: string;
  nom: string;
  role: Role;
}
