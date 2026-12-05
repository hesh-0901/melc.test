export type Ville = 'LUBUMBASHI' | 'LIKASI' | 'KOLWEZI' | 'AUTRE';

export const VILLE_LABELS: Record<Ville, string> = {
  LUBUMBASHI: 'Lubumbashi',
  LIKASI: 'Likasi',
  KOLWEZI: 'Kolwezi',
  AUTRE: 'Autre',
};

export interface Telephone {
  id: string;
  numero: string;
  principal: boolean;
}

export interface Client {
  id: string;
  nom: string;
  ville: Ville;
  autreVille: string | null;
  codes: string[];
  telephones: Telephone[];
  creeLe: string;
}
