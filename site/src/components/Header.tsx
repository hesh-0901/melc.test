/**
 * Barre de navigation du site, présente sur toutes les pages.
 *
 * Le lien de la page courante est mis en évidence automatiquement : on compare
 * l'adresse affichée dans le navigateur à celle de chaque lien.
 *
 * Responsive :
 *  • Sur ordinateur (md et plus), les liens et le bouton « Nous contacter »
 *    sont affichés en ligne dans la barre.
 *  • Sur téléphone (< md), ils sont remplacés par un bouton « hamburger » (☰)
 *    qui ouvre / ferme un menu déroulant sous l'en-tête.
 */

import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';

const LIENS = [
  { chemin: '/', libelle: 'Accueil' },
  { chemin: '/services', libelle: 'Services' },
  { chemin: '/tarifs', libelle: 'Tarifs' },
  { chemin: '/comment-ca-marche', libelle: 'Comment ça marche' },
  { chemin: '/application', libelle: 'Application' },
  { chemin: '/a-propos', libelle: 'À propos' },
];

export default function Header() {
  const { pathname } = useLocation();

  // Ouverture du menu déroulant sur téléphone (fermé par défaut).
  const [menuOuvert, setMenuOuvert] = useState(false);

  // On referme automatiquement le menu dès qu'on change de page, pour ne pas
  // le laisser ouvert après avoir cliqué sur un lien.
  useEffect(() => {
    setMenuOuvert(false);
  }, [pathname]);

  return (
    <>
      <header className="flex items-center justify-between gap-6 bg-fond px-5 py-5 sm:px-8 lg:px-16">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 no-underline">
          <img src="/melc_icon.svg" alt="" className="block h-[30px] w-[30px]" />
          <span className="font-titre text-[21px] font-bold tracking-tight text-encre">
            MELC Express
          </span>
        </Link>

        {/* Navigation en ligne, visible seulement sur ordinateur (md et plus). */}
        <nav className="hidden min-w-0 items-center gap-0.5 md:flex">
          {LIENS.map((lien) => {
            const actif = pathname === lien.chemin;
            return (
              <Link
                key={lien.chemin}
                to={lien.chemin}
                className={`shrink-0 rounded-full px-[11px] py-[9px] text-[13.5px] whitespace-nowrap no-underline transition-colors ${
                  actif
                    ? 'bg-accent-tint font-bold text-accent'
                    : 'font-medium text-gris hover:bg-fond-doux'
                }`}
              >
                {lien.libelle}
              </Link>
            );
          })}
        </nav>

        {/* Bouton contact, visible seulement sur ordinateur (md et plus). */}
        <Link
          to="/contact"
          className="hidden h-[42px] shrink-0 items-center rounded-full bg-accent px-[22px] text-sm font-semibold text-white no-underline transition-colors hover:bg-accent-fonce md:flex"
        >
          Nous contacter
        </Link>

        {/* Bouton « hamburger », visible seulement sur téléphone (< md).
            Il bascule l'ouverture du menu déroulant. */}
        <button
          type="button"
          onClick={() => setMenuOuvert((ouvert) => !ouvert)}
          aria-label={menuOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOuvert}
          className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-encre transition-colors hover:bg-fond-doux md:hidden"
        >
          {menuOuvert ? (
            // Icône croix (menu ouvert → « fermer »).
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          ) : (
            // Icône hamburger (menu fermé → « ouvrir »).
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          )}
        </button>
      </header>

      {/* Menu déroulant du téléphone : n'apparaît que si le hamburger est
          ouvert, et uniquement sur petit écran (< md). */}
      {menuOuvert && (
        <nav className="flex flex-col gap-0.5 bg-fond px-5 pb-4 sm:px-8 md:hidden">
          {LIENS.map((lien) => {
            const actif = pathname === lien.chemin;
            return (
              <Link
                key={lien.chemin}
                to={lien.chemin}
                className={`rounded-lg px-4 py-3 text-[15px] no-underline transition-colors ${
                  actif
                    ? 'bg-accent-tint font-bold text-accent'
                    : 'font-medium text-gris hover:bg-fond-doux'
                }`}
              >
                {lien.libelle}
              </Link>
            );
          })}

          {/* Bouton contact repris dans le menu, en pleine largeur. */}
          <Link
            to="/contact"
            className="mt-1 flex items-center justify-center rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-accent-fonce"
          >
            Nous contacter
          </Link>
        </nav>
      )}

      {/* Filet pointillé sous l'en-tête, dans la couleur d'accent. Repris de la
          maquette : il évoque le trajet / le suivi du colis. Présent sur toutes
          les pages puisque l'en-tête l'est aussi. */}
      <div className="bg-fond px-5 sm:px-8 lg:px-16">
        <svg width="100%" height="2" preserveAspectRatio="none" className="block" aria-hidden="true">
          <line
            x1="0"
            y1="1"
            x2="100%"
            y2="1"
            className="stroke-accent"
            strokeOpacity="0.4"
            strokeWidth="2"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </>
  );
}
