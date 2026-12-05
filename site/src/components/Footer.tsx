/**
 * Pied de page, présent sur toutes les pages : marque, navigation et contact.
 *
 * Les coordonnées sont regroupées dans COORDONNEES pour n'avoir qu'un endroit
 * à modifier le jour où le numéro ou l'adresse changent.
 */

import { Link } from 'react-router-dom';

const COORDONNEES = [
  'Avenue du 30 Juin, N° 627',
  'Centre-ville, Lubumbashi',
  'Haut-Katanga, RDC',
  '+243 977 761 117',
];

const LIENS = [
  { chemin: '/services', libelle: 'Services' },
  { chemin: '/tarifs', libelle: 'Tarifs' },
  { chemin: '/comment-ca-marche', libelle: 'Comment ça marche' },
  { chemin: '/application', libelle: 'Application mobile' },
  { chemin: '/a-propos', libelle: 'À propos' },
  { chemin: '/confidentialite', libelle: 'Confidentialité' },
];

export default function Footer() {
  return (
    <footer className="bg-encre px-5 pt-[52px] pb-7 sm:px-8 lg:px-16">
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-10">
        <div className="max-w-[280px]">
          <div className="mb-3.5 flex items-center gap-2.5">
            {/* invert : le logo est noir, on l'affiche en blanc sur fond sombre. */}
            <img src="/melc_icon.svg" alt="" className="h-[26px] w-[26px] invert" />
            <span className="font-titre text-[19px] font-bold text-creme">MELC Express</span>
          </div>
          <p className="m-0 text-[13px] leading-[1.7] text-texte-sombre">
            Nous achetons, transportons et livrons vos marchandises depuis la Chine
            jusqu&apos;à votre porte à Lubumbashi. Sans que vous ayez à vous déplacer.
          </p>
        </div>

        <div>
          <ColonneTitre>Navigation</ColonneTitre>
          <div className="flex flex-col gap-[11px]">
            {LIENS.map((lien) => (
              <Link
                key={lien.chemin}
                to={lien.chemin}
                className="text-sm text-creme no-underline transition-colors hover:text-texte-sombre"
              >
                {lien.libelle}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <ColonneTitre>Contact</ColonneTitre>
          <div className="flex flex-col gap-[11px] text-sm text-creme">
            {COORDONNEES.map((ligne) => (
              <div key={ligne}>{ligne}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-[1200px] border-t border-bordure-sombre pt-5 text-xs text-gris-clair">
        © {new Date().getFullYear()} MELC Express. Tous droits réservés.
      </div>
    </footer>
  );
}

/** Petit intitulé de colonne, en majuscules espacées. */
function ColonneTitre({ children }: { children: string }) {
  return (
    <div className="mb-3.5 text-xs font-bold tracking-[0.08em] text-gris-clair uppercase">
      {children}
    </div>
  );
}
