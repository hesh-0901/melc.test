import { useState } from 'react';
import { Download, TrendingUp, Package, Banknote, Smartphone, Clock } from 'lucide-react';
import { api } from '../lib/api';
import { exporterCSV } from '../lib/csv';
import {
  STATUT_LABELS, MODE_LABELS, MOYEN_LABELS,
  STATUT_PAIEMENT_LABELS, STATUT_PAIEMENT_STYLES,
} from '../types/colis';
import type {
  StatutColis, ModeRecuperation, MoyenPaiement, StatutPaiement,
} from '../types/colis';

// Raccourcis de période
type Raccourci = 'aujourd_hui' | 'cette_semaine' | 'ce_mois' | 'custom';

function dateAujourdHui(): string {
  return new Date().toISOString().slice(0, 10);
}

function dateDebutSemaine(): string {
  const d = new Date();
  const jour = d.getDay() || 7; // lundi = 1
  d.setDate(d.getDate() - jour + 1);
  return d.toISOString().slice(0, 10);
}

function dateDebutMois(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

interface Stats {
  periode: { du: string; au: string };
  colis: { total: number; livres: number; enCours: number };
  paiements: {
    total: number;
    totalEncaisse: string;
    totalTransport: string;
    totalRecuperation: string;
    cash: number;
    mobileMoney: number;
  };
}

interface LigneColis {
  referenceMelc: string;
  client: string;
  envoi: string;
  natureMarchandise: string;
  quantite: number;
  poids: string;
  statut: StatutColis;
  fraisTransport: string;
  modeRecuperation: ModeRecuperation | null;
  fraisRecuperation: string;
  montantDu: string;
  montantPaye: string;
  resteAPayer: string;
  statutPaiement: StatutPaiement;
  nombreVersements: number;
  /** Les moyens réellement utilisés, séparés par une virgule si le client a mélangé. */
  moyenPaiement: string | null;
  referencePaiement: string | null;
  /** Date du DERNIER versement. */
  datePaiement: string | null;
  creeLe: string;
}

export default function RapportsPage() {
  const today = dateAujourdHui();
  const [raccourci, setRaccourci] = useState<Raccourci>('ce_mois');
  const [du, setDu] = useState(dateDebutMois());
  const [au, setAu] = useState(today);

  const [stats, setStats] = useState<Stats | null>(null);
  const [lignes, setLignes] = useState<LigneColis[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const [exporting, setExporting] = useState(false);

  function choisirRaccourci(r: Raccourci) {
    setRaccourci(r);
    if (r === 'aujourd_hui') { setDu(today); setAu(today); }
    else if (r === 'cette_semaine') { setDu(dateDebutSemaine()); setAu(today); }
    else if (r === 'ce_mois') { setDu(dateDebutMois()); setAu(today); }
  }

  async function generer() {
    setChargement(true);
    setErreur('');
    setStats(null);
    setLignes([]);
    try {
      const [rStats, rColis] = await Promise.all([
        api.get<Stats>(`/rapports/stats?du=${du}&au=${au}`),
        api.get<{ data: LigneColis[] }>(`/rapports/colis?du=${du}&au=${au}`),
      ]);
      setStats(rStats);
      setLignes(rColis.data);
    } catch (e: unknown) {
      setErreur(e instanceof Error ? e.message : 'Erreur lors du chargement.');
    } finally {
      setChargement(false);
    }
  }

  function exporter() {
    if (lignes.length === 0) return;
    setExporting(true);

    const donnees = lignes.map((l) => ({
      'Référence MELC':      l.referenceMelc,
      'Client':              l.client,
      'Envoi':               l.envoi,
      'Marchandise':         l.natureMarchandise,
      'Quantité':            l.quantite,
      'Poids (kg)':          l.poids,
      'Statut':              STATUT_LABELS[l.statut],
      'Frais transport ($)': l.fraisTransport,
      'Mode récupération':   l.modeRecuperation ? MODE_LABELS[l.modeRecuperation] : '',
      'Frais récup. ($)':    l.fraisRecuperation,
      'Total dû ($)':        l.montantDu,
      'Déjà payé ($)':       l.montantPaye,
      'Reste à payer ($)':   l.resteAPayer,
      'État paiement':       STATUT_PAIEMENT_LABELS[l.statutPaiement],
      'Nb versements':       l.nombreVersements,
      'Moyen paiement':      l.moyenPaiement ?? '',
      'Réf. transaction':    l.referencePaiement ?? '',
      'Dernier versement':   l.datePaiement ?? '',
      'Date création':       l.creeLe,
    }));

    const nomFichier = `MELC_rapport_${du}_${au}.csv`;
    exporterCSV(donnees, nomFichier);
    setExporting(false);
  }

  const formatDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">

      {/* Sélecteur de période */}
      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Période</h3>

        {/* Raccourcis */}
        <div className="flex flex-wrap gap-2 mb-4">
          {([
            { id: 'aujourd_hui',  label: "Aujourd'hui" },
            { id: 'cette_semaine', label: 'Cette semaine' },
            { id: 'ce_mois',      label: 'Ce mois' },
            { id: 'custom',       label: 'Personnalisé' },
          ] as { id: Raccourci; label: string }[]).map(({ id, label }) => (
            <button
              key={id}
              onClick={() => choisirRaccourci(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                raccourci === id
                  ? 'bg-primaire text-white border-primaire'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Dates */}
        <div className="flex items-end gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Du</label>
            <input
              type="date"
              value={du}
              max={au}
              onChange={(e) => { setDu(e.target.value); setRaccourci('custom'); }}
              className="px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Au</label>
            <input
              type="date"
              value={au}
              min={du}
              max={today}
              onChange={(e) => { setAu(e.target.value); setRaccourci('custom'); }}
              className="px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire"
            />
          </div>
          <button
            onClick={generer}
            disabled={chargement}
            className="px-5 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors"
          >
            {chargement ? 'Chargement…' : 'Générer'}
          </button>
        </div>

        {erreur && <p className="text-xs text-red-600 mt-3">{erreur}</p>}
      </div>

      {/* KPIs */}
      {stats && (
        <>
          <div>
            <p className="text-xs text-gray-400 mb-3">
              Résultats du {formatDate(stats.periode.du)} au {formatDate(stats.periode.au)}
            </p>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <CarteKpi
                icone={Package}
                label="Colis créés"
                valeur={String(stats.colis.total)}
                sous={`${stats.colis.livres} livrés · ${stats.colis.enCours} en cours`}
              />
              <CarteKpi
                icone={TrendingUp}
                label="Total encaissé"
                valeur={`${stats.paiements.totalEncaisse} $`}
                sous={`${stats.paiements.total} versement${stats.paiements.total > 1 ? 's' : ''}`}
              />
              {/* ⚠️ « Facturé », pas « dont » : depuis le paiement partiel, ces
                  deux montants mesurent ce que valent les colis de la période,
                  pas la ventilation de l'argent encaissé. Les additionner à
                  « Total encaissé » n'aurait aucun sens. */}
              <CarteKpi
                icone={Banknote}
                label="Transport facturé"
                valeur={`${stats.paiements.totalTransport} $`}
                sous={`${stats.paiements.cash} versement${stats.paiements.cash > 1 ? 's' : ''} en espèces`}
              />
              <CarteKpi
                icone={Smartphone}
                label="Récupération facturée"
                valeur={`${stats.paiements.totalRecuperation} $`}
                sous={`${stats.paiements.mobileMoney} par Mobile Money`}
              />
            </div>
          </div>

          {/* Tableau + export */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <span className="text-sm font-medium text-gray-900">
                {lignes.length} colis sur la période
              </span>
              {lignes.length > 0 && (
                <button
                  onClick={exporter}
                  disabled={exporting}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  <Download size={13} />
                  Exporter CSV
                </button>
              )}
            </div>

            {lignes.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400 flex flex-col items-center gap-2">
                <Clock size={28} className="text-gray-300" />
                Aucun colis sur cette période.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500 whitespace-nowrap">Référence</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500">Client</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500">Marchandise</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500 whitespace-nowrap">Statut</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500 text-right whitespace-nowrap">Transport</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500 text-right whitespace-nowrap">Récup.</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500 text-right whitespace-nowrap">Payé</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500 whitespace-nowrap">Paiement</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-gray-500 whitespace-nowrap">Créé le</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {lignes.map((l) => (
                      <tr key={l.referenceMelc} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-2.5 font-mono text-xs text-gray-900 whitespace-nowrap">{l.referenceMelc}</td>
                        <td className="px-4 py-2.5 text-gray-900 max-w-[140px] truncate">{l.client}</td>
                        <td className="px-4 py-2.5 text-gray-600 max-w-[140px] truncate">{l.natureMarchandise}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="text-xs text-gray-600">{STATUT_LABELS[l.statut]}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-gray-900 whitespace-nowrap">{l.fraisTransport} $</td>
                        <td className="px-4 py-2.5 text-right text-gray-900 whitespace-nowrap">{l.fraisRecuperation} $</td>
                        <td className="px-4 py-2.5 text-right font-medium text-gray-900 whitespace-nowrap">
                          {l.montantPaye} $
                          {/* Le solde n'apparaît que s'il en reste un : sur un
                              colis soldé, l'afficher ne ferait qu'encombrer. */}
                          {Number(l.resteAPayer) > 0 && (
                            <span className="block text-xs font-normal text-amber-700">
                              reste {l.resteAPayer} $
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUT_PAIEMENT_STYLES[l.statutPaiement]}`}>
                            {STATUT_PAIEMENT_LABELS[l.statutPaiement]}
                          </span>
                          {l.moyenPaiement && (
                            <span className="block text-xs text-gray-500 mt-0.5">
                              {l.moyenPaiement.split(', ')
                                .map((m) => MOYEN_LABELS[m as MoyenPaiement] ?? m)
                                .join(', ')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-400 whitespace-nowrap">{l.creeLe}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function CarteKpi({
  icone: Icone, label, valeur, sous,
}: {
  icone: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  valeur: string;
  sous: string;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icone size={15} className="text-gray-400" />
        <span className="text-xs text-gray-500">{label}</span>
      </div>
      <p className="text-xl font-semibold text-gray-900">{valeur}</p>
      <p className="text-xs text-gray-400 mt-0.5">{sous}</p>
    </div>
  );
}
