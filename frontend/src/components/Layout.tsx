import { useState } from 'react';
import { Users, Package, LogOut, ChevronLeft, ChevronRight, LayoutDashboard, UsersRound, Settings, BarChart2, Truck } from 'lucide-react';
import { removeToken } from '../lib/api';
import { fermerEcho } from '../lib/echo';

type Page = 'accueil' | 'clients' | 'colis' | 'livraisons' | 'scan' | 'equipe' | 'rapports' | 'parametres';

const NAV_ITEMS: { label: string; icon: React.ComponentType<{ size?: number; className?: string }>; page: Page; adminSeulement: boolean }[] = [
  { label: 'Tableau de bord', icon: LayoutDashboard, page: 'accueil',    adminSeulement: false },
  { label: 'Clients',         icon: Users,           page: 'clients',    adminSeulement: false },
  { label: 'Colis',           icon: Package,         page: 'colis',      adminSeulement: false },
  // Assigner une livraison est le travail quotidien d'un agent, pas d'un admin.
  { label: 'Livraisons',      icon: Truck,           page: 'livraisons', adminSeulement: false },
  { label: 'Équipe',          icon: UsersRound,      page: 'equipe',     adminSeulement: true  },
  { label: 'Rapports',        icon: BarChart2,        page: 'rapports',   adminSeulement: true  },
  { label: 'Paramètres',      icon: Settings,         page: 'parametres', adminSeulement: true  },
];

const PAGE_TITLES: Record<Page, string> = {
  accueil:    'Tableau de bord',
  clients:    'Clients',
  colis:      'Colis',
  livraisons: 'Livraisons',
  scan:       'Scanner un colis',
  equipe:     'Équipe',
  rapports:   'Rapports',
  parametres: 'Paramètres',
};

interface Props {
  page: Page;
  utilisateur: { nom: string; role: string };
  onNaviguer: (page: Page) => void;
  onDeconnecte: () => void;
  children: React.ReactNode;
}

export default function Layout({ page, utilisateur, onNaviguer, onDeconnecte, children }: Props) {
  const [retracte, setRetracte] = useState(false);

  async function deconnecter() {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('melc_token')}`,
          Accept: 'application/json',
        },
      });
    } finally {
      removeToken();
      // ⚠️ Couper aussi la liaison temps réel. Sans ça, elle resterait ouverte
      // avec le jeton de la session qui vient de se terminer, et l'utilisateur
      // suivant sur ce poste hériterait des conversations du précédent.
      fermerEcho();
      onDeconnecte();
    }
  }

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">

      {/* Sidebar */}
      <aside className={`${retracte ? 'w-14' : 'w-56'} flex-shrink-0 bg-white border-r border-gray-200 flex flex-col transition-all duration-200`}>

        {/* Logo — même hauteur que la topbar */}
        <div className="h-14 flex items-center gap-2.5 border-b border-gray-100 px-4">
          <img src="/melc_icon.svg" alt="MELC" className="h-7 w-7 flex-shrink-0" />
          {!retracte && (
            <span className="font-semibold text-gray-900 text-sm tracking-tight">MELC Express</span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-4 space-y-0.5">
          {NAV_ITEMS.filter((item) => !item.adminSeulement || ['ADMIN', 'SUPER_ADMIN'].includes(utilisateur.role)).map(({ label, icon: Icon, page: p }) => {
            const actif = page === p;
            return (
              <button
                key={p}
                onClick={() => onNaviguer(p)}
                title={retracte ? label : undefined}
                className={`w-full flex items-center py-2 rounded-md text-sm transition-colors ${
                  retracte ? 'justify-center px-2' : 'gap-3 px-3'
                } ${
                  actif
                    ? 'bg-primaire text-white font-medium'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon size={16} className="flex-shrink-0" />
                {!retracte && label}
              </button>
            );
          })}
        </nav>

        {/* Déconnexion */}
        <div className="px-2 py-4 border-t border-gray-100">
          <button
            onClick={deconnecter}
            title={retracte ? 'Se déconnecter' : undefined}
            className={`w-full flex items-center py-2 rounded-md text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors ${
              retracte ? 'justify-center px-2' : 'gap-3 px-3'
            }`}
          >
            <LogOut size={16} className="flex-shrink-0" />
            {!retracte && 'Se déconnecter'}
          </button>
        </div>

      </aside>

      {/* Colonne droite : topbar + contenu */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Topbar */}
        <header className="h-14 flex-shrink-0 bg-white border-b border-gray-200 flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setRetracte(!retracte)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label={retracte ? 'Déplier le menu' : 'Rétracter le menu'}
            >
              {retracte ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>
            <span className="text-sm font-semibold text-gray-900">{PAGE_TITLES[page]}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900 leading-tight">{utilisateur.nom}</p>
              <p className="text-xs text-gray-400 uppercase tracking-wide">{utilisateur.role}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-primaire flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
              {utilisateur.nom.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Contenu principal */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>

      </div>

    </div>
  );
}
