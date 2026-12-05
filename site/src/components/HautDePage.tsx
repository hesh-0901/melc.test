/**
 * Remet la fenêtre tout en haut à chaque changement de page.
 *
 * Dans un site en une seule page (SPA), le navigateur conserve la position de
 * défilement quand on passe d'une adresse à l'autre : on arriverait alors au
 * milieu de la nouvelle page. Ce composant corrige ça.
 *
 * Il n'affiche rien (retourne null) : il se contente de réagir au changement
 * d'adresse. On le place une seule fois, dans App.
 */

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function HautDePage() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
