/**
 * Les dates telles que le livreur les lit : « 5 oct. à 11:42 ».
 *
 * Écrites à la main plutôt qu'avec toLocaleDateString : le format des dates
 * dépend des réglages du téléphone, et on veut la même écriture partout.
 */

const MOIS_COURTS = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
];

/** « 5 oct. à 11:42 », à l'heure du téléphone. Vide si la date manque. */
export function dateEtHeure(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';

  const heure = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${d.getDate()} ${MOIS_COURTS[d.getMonth()]} à ${heure}`;
}

/** « 07:58 », à l'heure du téléphone. */
export function heure(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Le même jour du calendrier, à l'heure du téléphone. */
export function memeJour(a: string, b: string): boolean {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

/** « Aujourd'hui », « Hier », ou « 5 oct. » — l'en-tête d'une journée de messages. */
export function jourLisible(iso: string): string {
  const maintenant = new Date().toISOString();
  if (memeJour(iso, maintenant)) return "Aujourd'hui";

  const hier = new Date();
  hier.setDate(hier.getDate() - 1);
  if (memeJour(iso, hier.toISOString())) return 'Hier';

  const d = new Date(iso);
  return `${d.getDate()} ${MOIS_COURTS[d.getMonth()]}`;
}
