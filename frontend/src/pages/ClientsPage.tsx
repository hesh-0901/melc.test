import { useEffect, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { VILLE_LABELS } from '../types/client';
import type { Client } from '../types/client';
import NouveauClientModal from '../components/NouveauClientModal';
import ClientDrawer from '../components/ClientDrawer';

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [modalOuvert, setModalOuvert] = useState(false);
  const [clientOuvert, setClientOuvert] = useState<string | null>(null);

  useEffect(() => { chargerClients(); }, []);

  async function chargerClients() {
    setChargement(true);
    try {
      const reponse = await api.get<{ data: Client[] }>('/clients');
      setClients(reponse.data);
    } finally {
      setChargement(false);
    }
  }

  function clientAjoute(client: Client) {
    setClients([...clients, client]);
    setModalOuvert(false);
  }

  const clientsFiltres = clients.filter((c) => {
    const t = recherche.toLowerCase();
    return (
      c.nom.toLowerCase().includes(t) ||
      c.codes.some((code) => code.toLowerCase().includes(t)) ||
      c.telephones.some((tel) => tel.numero.includes(t))
    );
  });

  return (
    <div className="p-8">

      {/* En-tête */}
      <div className="flex items-center justify-end mb-6">
        <button
          onClick={() => setModalOuvert(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
        >
          <Plus size={15} />
          Nouveau client
        </button>
      </div>

      {/* Recherche */}
      <div className="relative mb-4 w-72">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Nom, code ou téléphone…"
          className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-md focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
        />
      </div>

      {/* Tableau */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {chargement ? (
          <div className="py-16 text-center text-sm text-gray-400">Chargement…</div>
        ) : clients.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-600 font-medium">Aucun client pour l'instant.</p>
            <p className="mt-1 text-sm text-gray-400">Créez le premier client pour commencer à gérer les colis.</p>
            <button
              onClick={() => setModalOuvert(true)}
              className="mt-4 px-4 py-2 text-sm font-medium text-gray-900 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Créer un client
            </button>
          </div>
        ) : clientsFiltres.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-gray-500">Aucun client ne correspond à « {recherche} ».</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Nom</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Ville</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Codes</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Téléphone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {clientsFiltres.map((c) => {
                const tel = c.telephones.find((t) => t.principal);
                return (
                  <tr
                    key={c.id}
                    onClick={() => setClientOuvert(c.id)}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">{c.nom}</td>
                    <td className="px-4 py-3 text-gray-600">{c.autreVille ?? VILLE_LABELS[c.ville]}</td>
                    <td className="px-4 py-3 text-gray-600">{c.codes.join(', ')}</td>
                    <td className="px-4 py-3 text-gray-600 tabular-nums">{tel?.numero ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {!chargement && clients.length > 0 && (
        <p className="mt-3 text-xs text-gray-400">
          {clientsFiltres.length} client{clientsFiltres.length !== 1 ? 's' : ''}
          {recherche ? ` trouvé${clientsFiltres.length !== 1 ? 's' : ''}` : ' au total'}
        </p>
      )}

      {modalOuvert && (
        <NouveauClientModal onFermer={() => setModalOuvert(false)} onCreer={clientAjoute} />
      )}

      {clientOuvert && (
        <ClientDrawer clientId={clientOuvert} onFermer={() => setClientOuvert(null)} />
      )}
    </div>
  );
}
