export interface PointRelais {
  id: string;
  nom: string;
  adresse: string | null;
  ville: string | null;
  frais: string;
  actif: boolean;
}

export interface ZoneLivraison {
  id: string;
  nom: string;
  description: string | null;
  frais: string;
  actif: boolean;
}
