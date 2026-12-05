// Génère et télécharge un fichier CSV à partir d'un tableau d'objets.
export function exporterCSV(donnees: Record<string, unknown>[], nomFichier: string): void {
  if (donnees.length === 0) return;

  const colonnes = Object.keys(donnees[0]);

  const echapper = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    const s = String(val);
    // Encadrer de guillemets si la valeur contient une virgule, guillemet ou saut de ligne
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lignes = [
    colonnes.join(','),
    ...donnees.map((row) => colonnes.map((col) => echapper(row[col])).join(',')),
  ];

  const contenu = '﻿' + lignes.join('\r\n'); // BOM UTF-8 pour Excel
  const blob = new Blob([contenu], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nomFichier;
  lien.click();
  URL.revokeObjectURL(url);
}
