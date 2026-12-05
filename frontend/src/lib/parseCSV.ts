// Parser CSV minimal : gère les guillemets, virgules et BOM UTF-8.
export function parseCSV(texte: string): Record<string, string>[] {
  // Supprimer le BOM UTF-8 si présent
  const contenu = texte.replace(/^﻿/, '').trim();
  const lignes = contenu.split(/\r?\n/).filter((l) => l.trim());
  if (lignes.length < 2) return [];

  const enTetes = splitLigne(lignes[0]).map((h) => h.trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '') // enlève les accents
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
  );

  return lignes.slice(1).map((ligne) => {
    const cellules = splitLigne(ligne);
    const row: Record<string, string> = {};
    enTetes.forEach((h, i) => { row[h] = (cellules[i] ?? '').trim(); });
    return row;
  });
}

// Découpe une ligne CSV en tenant compte des guillemets
function splitLigne(ligne: string): string[] {
  const cellules: string[] = [];
  let courant = '';
  let dansGuillements = false;

  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i];
    if (c === '"') {
      if (dansGuillements && ligne[i + 1] === '"') {
        courant += '"'; i++;
      } else {
        dansGuillements = !dansGuillements;
      }
    } else if (c === ',' && !dansGuillements) {
      cellules.push(courant);
      courant = '';
    } else {
      courant += c;
    }
  }
  cellules.push(courant);
  return cellules;
}
