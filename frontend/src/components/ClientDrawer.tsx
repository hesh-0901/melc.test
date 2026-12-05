import { useEffect, useState } from 'react';
import { X, Phone } from 'lucide-react';
import { api } from '../lib/api';
import type { Client } from '../types/client';
import { VILLE_LABELS } from '../types/client';
import type { Colis } from '../types/colis';
import StatutBadge from './StatutBadge';

interface Props {
  clientId: string;
  onFermer: () => void;
}

export default function ClientDrawer({ clientId, onFermer }: Props) {
  const [client, setClient] = useState<Client | null>(null);
  const [colis, setColis] = useState<Colis[]>([]);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    setChargement(true);
    setClient(null);
    setColis([]);

    // Charge les infos du client et ses colis en parallèle
    Promise.all([
      api.get<{ data: Client }>(`/clients/${clientId}`),
      api.get<{ data: Colis[] }>(`/colis?client_id=${clientId}`),
    ])
      .then(([resClient, resColis]) => {
        setClient(resClient.data);
        setColis(resColis.data);
      })
      .finally(() => setChargement(false));
  }, [clientId]);

  return (
    <>
      {/* Fond semi-transparent */}
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onFermer} />

      {/* Panneau latéral */}
      <div className="fixed inset-y-0 right-0 z-50 w-[460px] bg-white shadow-xl flex flex-col">

        {/* En-tête */}
        <div className="h-14 flex items-center justify-between px-6 border-b border-gray-200 flex-shrink-0">
          <span className="text-sm font-semibold text-gray-900 truncate">
            {chargement ? 'Chargement…' : client?.nom}
          </span>
          <button
            onClick={onFermer}
            className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Corps scrollable */}
        <div className="flex-1 overflow-y-auto">
          {!chargement && client && (
            <div className="px-6 py-5 space-y-7">

              {/* Informations */}
              <section>
                <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
                  Informations
                </h3>
                <dl className="space-y-2.5">
                  <LigneInfo
                    label="Ville"
                    valeur={client.autreVille ?? VILLE_LABELS[client.ville]}
                  />
                  <LigneInfo
                    label="Codes client"
                    valeur={client.codes.join(', ')}
                    mono
                  />
                  <LigneInfo
                    label="Client depuis"
                    valeur={new Date(client.creeLe).toLocaleDateString('fr-FR', {
                      day: 'numeric', month: 'long', year: 'numeric',
                    })}
                  />
                </dl>
              </section>

              {/* Téléphones */}
              <section>
                <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
                  Téléphones
                </h3>
                <ul className="space-y-2">
                  {client.telephones.map((tel) => (
                    <li key={tel.id} className="flex items-center gap-3">
                      <Phone size={14} className="text-gray-400 flex-shrink-0" />
                      <span className="text-sm text-gray-900 tabular-nums">{tel.numero}</span>
                      {tel.principal && (
                        <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                          principal
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>

              {/* Colis */}
              <section>
                <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
                  Colis ({colis.length})
                </h3>
                {colis.length === 0 ? (
                  <p className="text-sm text-gray-400">Aucun colis pour ce client.</p>
                ) : (
                  <ul className="space-y-2">
                    {colis.map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                      >
                        <div>
                          <p className="text-sm font-mono text-gray-700">{c.referenceMelc}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{c.natureMarchandise}</p>
                        </div>
                        <StatutBadge statut={c.statut} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

            </div>
          )}
        </div>

      </div>
    </>
  );
}

function LigneInfo({ label, valeur, mono = false }: { label: string; valeur: string; mono?: boolean }) {
  return (
    <div className="flex gap-4">
      <dt className="text-sm text-gray-400 w-36 flex-shrink-0">{label}</dt>
      <dd className={`text-sm text-gray-900 ${mono ? 'font-mono' : ''}`}>{valeur}</dd>
    </div>
  );
}
