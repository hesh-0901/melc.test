/**
 * Fabrique l'image d'aperçu de partage : public/apercu-partage.jpg
 *
 * C'est la photo qui s'affiche quand on envoie le lien du site sur WhatsApp,
 * Facebook ou LinkedIn. Elle est en 1200 × 630, le format que ces services
 * attendent, et compressée sous 300 Ko — au-delà, WhatsApp l'ignore.
 *
 * Composition : la photo d'entrepôt, un dégradé sombre pour la lisibilité,
 * le logo passé en blanc, et deux lignes d'accroche.
 *
 * À relancer si la photo ou l'accroche changent :
 *   node scripts/og.js
 *
 * Puis republier le site : l'image est servie depuis public/, donc elle part
 * telle quelle au prochain déploiement.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

// sharp n'est pas une dépendance du site (il ne sert qu'à ce script, lancé à
// la main). On réutilise celui déjà installé pour l'app mobile. S'il manque :
//   cd ../mobile && npm install sharp
//
// createRequire : sharp est écrit dans l'ancienne syntaxe Node, on a besoin de
// cet adaptateur pour le charger depuis un fichier moderne (« module »).
const require = createRequire(import.meta.url);

let sharp;
try {
  sharp = require('../../mobile/node_modules/sharp');
} catch {
  console.error('sharp est introuvable. Installe-le avec :\n  cd ../mobile && npm install sharp');
  process.exit(1);
}

const RACINE = path.join(import.meta.dirname, '..');
const LARGEUR = 1200;
const HAUTEUR = 630;

const PHOTO = path.join(RACINE, 'public/entrepot.png');
const LOGO = path.join(RACINE, 'public/melc_logo.svg');
const SORTIE = path.join(RACINE, 'public/apercu-partage.jpg');

const ACCROCHE = 'Achat, transport et livraison depuis la Chine';
const SOUS_TITRE = 'Guangzhou → Lubumbashi, sans vous déplacer';

// Le logo est noir dans le fichier source : on le passe en blanc pour qu'il
// ressorte sur la photo assombrie.
const logoBlanc = fs.readFileSync(LOGO, 'utf8').replace('fill="black"', 'fill="#ffffff"');

// Voile sombre + textes, en un seul calque posé par-dessus la photo. Le dégradé
// est opaque en bas (là où sont les textes) et presque transparent en haut,
// pour ne pas effacer la photo.
const calque = `
<svg width="${LARGEUR}" height="${HAUTEUR}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="voile" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%"   stop-color="#141721" stop-opacity="0.95" />
      <stop offset="48%"  stop-color="#141721" stop-opacity="0.62" />
      <stop offset="100%" stop-color="#141721" stop-opacity="0.15" />
    </linearGradient>
  </defs>
  <rect width="${LARGEUR}" height="${HAUTEUR}" fill="url(#voile)" />
  <text x="72" y="556" font-family="Inter, DejaVu Sans, sans-serif" font-size="34"
        font-weight="600" fill="#ffffff">${ACCROCHE}</text>
  <text x="72" y="598" font-family="Inter, DejaVu Sans, sans-serif" font-size="27"
        font-weight="400" fill="#CFCFCF">${SOUS_TITRE}</text>
</svg>`;

async function fabriquer() {
  const logo = await sharp(Buffer.from(logoBlanc)).resize({ width: 360 }).png().toBuffer();

  await sharp(PHOTO)
    .resize(LARGEUR, HAUTEUR, { fit: 'cover' })
    .composite([
      { input: Buffer.from(calque), top: 0, left: 0 },
      { input: logo, top: 316, left: 72 },
    ])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(SORTIE);

  const { size } = fs.statSync(SORTIE);
  console.log(`✓ public/apercu-partage.jpg — ${Math.round(size / 1024)} Ko`);
}

fabriquer().catch((erreur) => {
  console.error(erreur.message);
  process.exit(1);
});
