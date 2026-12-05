import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { STATUT_LABELS, STATUT_STYLES } from '../types/colis';
import type { StatutColis } from '../types/colis';

interface Stats {
  colisParStatut: Record<StatutColis, number>;
  totalClients: number;
  totalColis: number;
}

// Cartes d'action : statuts qui demandent une intervention aujourd'hui
const CARTES_ACTION: { statut: StatutColis; titre: string; description: string }[] = [
  { statut: 'EN_TRANSIT',           titre: 'En transit',        description: 'Colis en route depuis la Chine' },
  { statut: 'ARRIVE',               titre: 'À prévenir',        description: 'Arrivés, clients pas encore contactés' },
  { statut: 'PREVENU',              titre: 'En attente',         description: 'Clients prévenus, mode de récupération non choisi' },
  { statut: 'RECUPERATION_CHOISIE', titre: 'Prêts à remettre',  description: 'Mode choisi, en attente de paiement' },
];

// Tous les statuts pour la répartition complète
const TOUS_STATUTS = Object.keys(STATUT_LABELS) as StatutColis[];

export default function AccueilPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    api.get<Stats>('/dashboard')
      .then(setStats)
      .finally(() => setChargement(false));
  }, []);

  if (chargement) {
    return (
      <div className="p-8 text-sm text-gray-400">Chargement…</div>
    );
  }

  if (!stats) return null;

  const colisActifs = stats.totalColis
    - (stats.colisParStatut['REMIS'] ?? 0)
    - (stats.colisParStatut['CLOTURE'] ?? 0);

  return (
    <div className="p-8 space-y-8">

      {/* Chiffres clés */}
      <div className="grid grid-cols-2 gap-4">
        <CarteChiffre
          titre="Colis actifs"
          valeur={colisActifs}
          detail={`${stats.totalColis} au total`}
        />
        <CarteChiffre
          titre="Clients"
          valeur={stats.totalClients}
          detail="enregistrés"
        />
      </div>

      {/* Actions du jour */}
      <section>
        <h2 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
          À traiter aujourd'hui
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {CARTES_ACTION.map(({ statut, titre, description }) => {
            const nb = stats.colisParStatut[statut] ?? 0;
            return (
              <div
                key={statut}
                className={`rounded-lg border p-4 ${nb > 0 ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-100'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${nb > 0 ? 'text-gray-900' : 'text-gray-400'}`}>
                      {titre}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5 leading-snug">{description}</p>
                  </div>
                  <span className={`text-2xl font-semibold tabular-nums flex-shrink-0 ${nb > 0 ? 'text-gray-900' : 'text-gray-300'}`}>
                    {nb}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Répartition complète */}
      <section>
        <h2 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
          Répartition par statut
        </h2>
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {TOUS_STATUTS.map((statut) => {
                const nb = stats.colisParStatut[statut] ?? 0;
                const total = stats.totalColis || 1;
                const pct = Math.round((nb / total) * 100);
                return (
                  <tr key={statut} className="px-4">
                    <td className="px-4 py-3 w-48">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUT_STYLES[statut]}`}>
                        {STATUT_LABELS[statut]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                          <div
                            className="bg-gray-400 h-1.5 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-sm tabular-nums text-gray-600 w-8 text-right">
                          {nb}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  );
}

function CarteChiffre({ titre, valeur, detail }: { titre: string; valeur: number; detail: string }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5">
      <p className="text-sm text-gray-500">{titre}</p>
      <p className="text-3xl font-semibold text-gray-900 mt-1 tabular-nums">{valeur}</p>
      <p className="text-xs text-gray-400 mt-1">{detail}</p>
    </div>
  );
}
