import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import type { Colis, Priorite } from '../types/colis';
import { PRIORITE_LABELS } from '../types/colis';
import type { Client } from '../types/client';

interface Props {
  onFermer: () => void;
  onCreer: (colis: Colis) => void;
}

export default function NouveauColisModal({ onFermer, onCreer }: Props) {
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState('');
  const [envoiReference, setEnvoiReference] = useState('');
  const [nature, setNature] = useState('');
  const [quantite, setQuantite] = useState('1');
  const [poids, setPoids] = useState('');
  const [fraisTransport, setFraisTransport] = useState('');
  const [priorite, setPriorite] = useState<Priorite>('STANDARD');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    api.get<{ data: Client[] }>('/clients').then((r) => setClients(r.data));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErreur('');
    setChargement(true);
    try {
      const reponse = await api.post<{ data: Colis }>('/colis', {
        client_id:          clientId,
        envoi_reference:    envoiReference,
        nature_marchandise: nature,
        quantite:           parseInt(quantite),
        poids:              parseFloat(poids),
        frais_transport:    parseFloat(fraisTransport),
        priorite,
      });
      onCreer(reponse.data);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setChargement(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onFermer()}
    >
      <div className="w-full max-w-lg bg-white rounded-lg shadow-xl flex flex-col max-h-[90vh]">

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">Nouveau colis</h2>
          <button onClick={onFermer} className="text-gray-400 hover:text-gray-600 transition-colors" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto">
          <div className="px-6 py-4 space-y-4">

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Client destinataire</label>
              <select
                required
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
              >
                <option value="">Sélectionner un client…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom} — {c.codes.join(', ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">
                Référence envoi <span className="font-normal text-gray-500">(ex : PA26D663)</span>
              </label>
              <input
                type="text"
                required
                value={envoiReference}
                onChange={(e) => setEnvoiReference(e.target.value.toUpperCase())}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                placeholder="PA26D663"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Nature de la marchandise</label>
              <input
                type="text"
                required
                value={nature}
                onChange={(e) => setNature(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
                placeholder="Ex : Vêtements, électronique…"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Priorité</label>
              <select
                value={priorite}
                onChange={(e) => setPriorite(e.target.value as Priorite)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
              >
                <option value="STANDARD">{PRIORITE_LABELS.STANDARD}</option>
                <option value="EXPRESS">{PRIORITE_LABELS.EXPRESS}</option>
              </select>
              <p className="text-xs text-gray-500">
                Un colis Express passe devant les autres dans les listes et les livraisons.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700">Quantité</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={quantite}
                  onChange={(e) => setQuantite(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700">Poids (kg)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.001"
                  value={poids}
                  onChange={(e) => setPoids(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire tabular-nums"
                  placeholder="0.000"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700">Frais ($)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={fraisTransport}
                  onChange={(e) => setFraisTransport(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire tabular-nums"
                  placeholder="0.00"
                />
              </div>
            </div>

            {erreur && (
              <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2">
                <p className="text-sm text-red-700">{erreur}</p>
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
            <button type="button" onClick={onFermer}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={chargement}
              className="px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors">
              {chargement ? 'Création…' : 'Créer le colis'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
