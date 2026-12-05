import { useEffect, useState } from 'react';
import { Search, Plus, Upload } from 'lucide-react';
import { api } from '../lib/api';
import type { Colis, Priorite, StatutColis } from '../types/colis';
import { PRIORITE_LABELS, STATUT_LABELS } from '../types/colis';
import StatutBadge from '../components/StatutBadge';
import PrioriteBadge from '../components/PrioriteBadge';
import NouveauColisModal from '../components/NouveauColisModal';
import ColisDrawer from '../components/ColisDrawer';
import ImportColisModal from '../components/ImportColisModal';

const TOUS_LES_STATUTS = Object.keys(STATUT_LABELS) as StatutColis[];
const TOUTES_LES_PRIORITES = Object.keys(PRIORITE_LABELS) as Priorite[];

export default function ColisPage() {
  const [colis, setColis] = useState<Colis[]>([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState<StatutColis | ''>('');
  const [filtrePriorite, setFiltrePriorite] = useState<Priorite | ''>('');
  const [modalOuvert, setModalOuvert] = useState(false);
  const [importOuvert, setImportOuvert] = useState(false);
  const [colisOuvert, setColisOuvert] = useState<string | null>(null);

  useEffect(() => { chargerColis(); }, []);

  async function chargerColis() {
    setChargement(true);
    try {
      const reponse = await api.get<{ data: Colis[] }>('/colis');
      setColis(reponse.data);
    } finally {
      setChargement(false);
    }
  }

  function colisAjoute(c: Colis) {
    setColis([c, ...colis]);
    setModalOuvert(false);
  }

  function statutMisAJour(colisMaj: Colis) {
    setColis(colis.map((c) => c.id === colisMaj.id ? { ...c, statut: colisMaj.statut } : c));
  }

  const colisFiltres = colis.filter((c) => {
    const t = recherche.toLowerCase();
    const ok = !t ||
      c.referenceMelc.toLowerCase().includes(t) ||
      c.client.nom.toLowerCase().includes(t) ||
      c.envoi.reference.toLowerCase().includes(t) ||
      c.natureMarchandise.toLowerCase().includes(t);
    return ok
      && (!filtreStatut || c.statut === filtreStatut)
      && (!filtrePriorite || c.priorite === filtrePriorite);
  });

  return (
    <div className="p-8">

      {/* En-tête */}
      <div className="flex items-center justify-end gap-2 mb-6">
        <button
          onClick={() => setImportOuvert(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
        >
          <Upload size={15} />
          Importer
        </button>
        <button
          onClick={() => setModalOuvert(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
        >
          <Plus size={15} />
          Nouveau colis
        </button>
      </div>

      {/* Recherche + filtre */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Référence, client, envoi…"
            className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-md w-64 focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
          />
        </div>
        <select
          value={filtreStatut}
          onChange={(e) => setFiltreStatut(e.target.value as StatutColis | '')}
          className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
        >
          <option value="">Tous les statuts</option>
          {TOUS_LES_STATUTS.map((s) => (
            <option key={s} value={s}>{STATUT_LABELS[s]}</option>
          ))}
        </select>
        <select
          value={filtrePriorite}
          onChange={(e) => setFiltrePriorite(e.target.value as Priorite | '')}
          className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
        >
          <option value="">Toutes les priorités</option>
          {TOUTES_LES_PRIORITES.map((p) => (
            <option key={p} value={p}>{PRIORITE_LABELS[p]}</option>
          ))}
        </select>
      </div>

      {/* Tableau */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {chargement ? (
          <div className="py-16 text-center text-sm text-gray-400">Chargement…</div>
        ) : colis.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-600 font-medium">Aucun colis pour l'instant.</p>
            <p className="mt-1 text-sm text-gray-400">Créez un colis manuellement ou importez le fichier de la Chine.</p>
            <button
              onClick={() => setModalOuvert(true)}
              className="mt-4 px-4 py-2 text-sm font-medium text-gray-900 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Créer un colis
            </button>
          </div>
        ) : colisFiltres.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-gray-500">Aucun colis ne correspond à ces critères.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Référence</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Client</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Envoi</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Marchandise</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wide">Poids</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wide">Frais ($)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Priorité</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {colisFiltres.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setColisOuvert(c.id)}
                  className="hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <td className="px-4 py-3 font-mono text-xs text-gray-700 tabular-nums">{c.referenceMelc}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{c.client.nom}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{c.envoi.reference}</td>
                  <td className="px-4 py-3 text-gray-600">{c.natureMarchandise}</td>
                  <td className="px-4 py-3 text-right text-gray-600 tabular-nums">{c.poids} kg</td>
                  <td className="px-4 py-3 text-right text-gray-600 tabular-nums">{c.fraisTransport}</td>
                  <td className="px-4 py-3"><PrioriteBadge priorite={c.priorite} /></td>
                  <td className="px-4 py-3"><StatutBadge statut={c.statut} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!chargement && colis.length > 0 && (
        <p className="mt-3 text-xs text-gray-400">
          {colisFiltres.length} colis{colisFiltres.length !== colis.length ? ` sur ${colis.length}` : ' au total'}
        </p>
      )}

      {modalOuvert && (
        <NouveauColisModal onFermer={() => setModalOuvert(false)} onCreer={colisAjoute} />
      )}

      {importOuvert && (
        <ImportColisModal
          onFermer={() => setImportOuvert(false)}
          onImporte={chargerColis}
        />
      )}

      {colisOuvert && (
        <ColisDrawer
          colisId={colisOuvert}
          onFermer={() => setColisOuvert(null)}
          onStatutChange={statutMisAJour}
        />
      )}
    </div>
  );
}
