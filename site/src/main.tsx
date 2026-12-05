/**
 * Point d'entrée du site.
 *
 * BrowserRouter donne de vraies adresses (/tarifs plutôt que /#tarifs), ce qui
 * est important pour le référencement Google. En contrepartie, le serveur doit
 * renvoyer index.html pour toute adresse du site : c'est prévu dans la
 * configuration de déploiement.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import App from './App';
import './index.css';

// Préfixe d'adresses, aligné sur le « base » défini dans vite.config.
// Vaut « / » en local et sur un domaine dédié, « /Melc/ » sur GitHub Pages.
// (On retire le « / » final, forme attendue par le routeur.)
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
