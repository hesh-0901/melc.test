import { useState, lazy, Suspense } from 'react';
import LoginPage from './pages/LoginPage';
import Layout from './components/Layout';
import AccueilPage from './pages/AccueilPage';
import ClientsPage from './pages/ClientsPage';
import ColisPage from './pages/ColisPage';
import EquipePage from './pages/EquipePage';
import RapportsPage from './pages/RapportsPage';
import ParametresPage from './pages/ParametresPage';

// Chargé en différé : html5-qrcode est lourd, inutile de le charger au démarrage
const ScanPage = lazy(() => import('./pages/ScanPage'));
// Même raison : Leaflet et sa feuille de style ne servent que sur cette page.
const LivraisonsPage = lazy(() => import('./pages/LivraisonsPage'));

interface Utilisateur { id: string; nom: string; role: string; entrepriseId: string; }
type Page = 'accueil' | 'clients' | 'colis' | 'livraisons' | 'scan' | 'equipe' | 'rapports' | 'parametres';

export default function App() {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [page, setPage] = useState<Page>('accueil');

  if (!utilisateur) {
    return <LoginPage onConnecte={setUtilisateur} />;
  }

  return (
    <Layout page={page} utilisateur={utilisateur} onNaviguer={setPage} onDeconnecte={() => setUtilisateur(null)}>
      {page === 'accueil'     && <AccueilPage />}
      {page === 'clients'     && <ClientsPage />}
      {page === 'colis'       && <ColisPage />}
      {page === 'livraisons'  && <Suspense fallback={<div className="p-8 text-sm text-gray-400">Chargement…</div>}><LivraisonsPage entrepriseId={utilisateur.entrepriseId} /></Suspense>}
      {page === 'scan'        && <Suspense fallback={<div className="p-8 text-sm text-gray-400">Chargement…</div>}><ScanPage /></Suspense>}
      {page === 'equipe'      && <EquipePage moiId={utilisateur.id} />}
      {page === 'rapports'    && <RapportsPage />}
      {page === 'parametres'  && <ParametresPage />}
    </Layout>
  );
}
