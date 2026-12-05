import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../lib/api';
import type { Utilisateur } from '../types/utilisateur';
import { ROLE_LABELS, ROLE_STYLES } from '../types/utilisateur';
import NouvelUtilisateurModal from '../components/NouvelUtilisateurModal';
import UtilisateurDrawer from '../components/UtilisateurDrawer';

interface Props {
  moiId: string; // ID de l'utilisateur connecté
}

export default function EquipePage({ moiId }: Props) {
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [chargement, setChargement] = useState(true);
  const [modalOuvert, setModalOuvert] = useState(false);
  const [utilisateurOuvert, setUtilisateurOuvert] = useState<string | null>(null);

  useEffect(() => { charger(); }, []);

  async function charger() {
    setChargement(true);
    try {
      const r = await api.get<{ data: Utilisateur[] }>('/utilisateurs');
      setUtilisateurs(r.data);
    } finally {
      setChargement(false);
    }
  }

  function utilisateurAjoute(u: Utilisateur) {
    setUtilisateurs([...utilisateurs, u].sort((a, b) => a.nom.localeCompare(b.nom)));
    setModalOuvert(false);
  }

  function utilisateurMisAJour(u: Utilisateur) {
    setUtilisateurs(utilisateurs.map((x) => x.id === u.id ? u : x));
  }

  return (
    <div className="p-8">

      <div className="flex items-center justify-end mb-6">
        <button
          onClick={() => setModalOuvert(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
        >
          <Plus size={15} />
          Nouvel utilisateur
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {chargement ? (
          <div className="py-16 text-center text-sm text-gray-400">Chargement…</div>
        ) : utilisateurs.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-600 font-medium">Aucun utilisateur pour l'instant.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Nom</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">E-mail</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Rôle</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {utilisateurs.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => setUtilisateurOuvert(u.id)}
                  className="hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {u.nom}
                    {u.id === moiId && (
                      <span className="ml-2 text-xs text-gray-400 font-normal">vous</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${ROLE_STYLES[u.role]}`}>
                      {ROLE_LABELS[u.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${u.actif ? 'bg-green-500' : 'bg-gray-300'}`} />
                      <span className={`text-xs ${u.actif ? 'text-gray-600' : 'text-gray-400'}`}>
                        {u.actif ? 'Actif' : 'Désactivé'}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!chargement && utilisateurs.length > 0 && (
        <p className="mt-3 text-xs text-gray-400">
          {utilisateurs.length} utilisateur{utilisateurs.length > 1 ? 's' : ''}
        </p>
      )}

      {modalOuvert && (
        <NouvelUtilisateurModal onFermer={() => setModalOuvert(false)} onCreer={utilisateurAjoute} />
      )}

      {utilisateurOuvert && (
        <UtilisateurDrawer
          utilisateurId={utilisateurOuvert}
          moi={moiId}
          onFermer={() => setUtilisateurOuvert(null)}
          onMisAJour={utilisateurMisAJour}
        />
      )}
    </div>
  );
}
