export type Role = 'ADMIN' | 'AGENT' | 'LIVREUR';

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN:   'Administrateur',
  AGENT:   'Agent',
  LIVREUR: 'Livreur',
};

export const ROLE_STYLES: Record<Role, string> = {
  ADMIN:   'bg-gray-900 text-white',
  AGENT:   'bg-blue-100 text-blue-700',
  LIVREUR: 'bg-amber-100 text-amber-700',
};

export interface Utilisateur {
  id: string;
  nom: string;
  email: string;
  role: Role;
  actif: boolean;
  creeLe: string;
}
