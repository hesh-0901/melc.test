/**
 * Structure du site : le Header et le Footer encadrent toutes les pages,
 * seul le contenu central change selon l'adresse visitée.
 *
 * Pour ajouter une page : créer le fichier dans src/pages/, l'importer ici,
 * et ajouter une ligne <Route>. Penser aussi au lien dans Header/Footer.
 */

import { Route, Routes } from 'react-router-dom';

import Header from './components/Header';
import Footer from './components/Footer';
import HautDePage from './components/HautDePage';
import Accueil from './pages/Accueil';
import Services from './pages/Services';
import Tarifs from './pages/Tarifs';
import CommentCaMarche from './pages/CommentCaMarche';
import Application from './pages/Application';
import APropos from './pages/APropos';
import Contact from './pages/Contact';
import Confidentialite from './pages/Confidentialite';

export default function App() {
  return (
    // min-h-screen + flex-col : le pied de page reste en bas même si la page
    // est plus courte que l'écran.
    <div className="flex min-h-screen flex-col">
      {/* Remonte en haut de page à chaque changement d'adresse. */}
      <HautDePage />
      <Header />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/services" element={<Services />} />
          <Route path="/tarifs" element={<Tarifs />} />
          <Route path="/comment-ca-marche" element={<CommentCaMarche />} />
          <Route path="/application" element={<Application />} />
          <Route path="/a-propos" element={<APropos />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/confidentialite" element={<Confidentialite />} />
          {/* Adresse inconnue : on renvoie l'accueil plutôt qu'une page d'erreur. */}
          <Route path="*" element={<Accueil />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}
