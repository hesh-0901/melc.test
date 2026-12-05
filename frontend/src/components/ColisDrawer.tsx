import { useEffect, useState } from 'react';
import { X, Printer, MapPin, Home, Warehouse, ChevronDown, Banknote, Smartphone } from 'lucide-react';
import { api } from '../lib/api';
import type { Colis, StatutColis, ModeRecuperation, MoyenPaiement } from '../types/colis';
import {
  STATUT_LABELS, MODE_LABELS, MOYEN_LABELS,
  STATUT_PAIEMENT_LABELS, STATUT_PAIEMENT_STYLES,
} from '../types/colis';
import type { PointRelais, ZoneLivraison } from '../types/recuperation';
import StatutBadge from './StatutBadge';
import PrioriteBadge from './PrioriteBadge';
import { imprimerEtiquette } from '../lib/etiquette';
import { codeBarreEnImage } from '../lib/codeBarre';
import { imprimerRecu } from '../lib/recu';

// Chaîne du workflow : chaque statut pointe vers le suivant
const STATUT_SUIVANT: Partial<Record<StatutColis, StatutColis>> = {
  COMMANDE:             'EN_TRANSIT',
  EN_TRANSIT:           'ARRIVE',
  ARRIVE:               'PREVENU',
  // PREVENU → RECUPERATION_CHOISIE se fait via le formulaire de récupération
  RECUPERATION_CHOISIE: 'PAYE',
  PAYE:                 'REMIS',
  REMIS:                'CLOTURE',
};

const ICONE_MODE: Record<ModeRecuperation, React.ComponentType<{ size?: number; className?: string }>> = {
  ENTREPOT:     Warehouse,
  POINT_RELAIS: MapPin,
  DOMICILE:     Home,
};

interface Props {
  colisId: string;
  onFermer: () => void;
  onStatutChange: (colis: Colis) => void;
}

export default function ColisDrawer({ colisId, onFermer, onStatutChange }: Props) {
  const [colis, setColis] = useState<Colis | null>(null);
  const [chargement, setChargement] = useState(true);
  const [enCours, setEnCours] = useState(false);

  // Formulaire récupération
  const [pointsRelais, setPointsRelais] = useState<PointRelais[]>([]);
  const [zones, setZones] = useState<ZoneLivraison[]>([]);
  const [modeChoisi, setModeChoisi] = useState<ModeRecuperation>('ENTREPOT');
  const [pointRelaisId, setPointRelaisId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [adresse, setAdresse] = useState('');
  const [enregistrement, setEnregistrement] = useState(false);
  const [formulaireOuvert, setFormulaireOuvert] = useState(false);

  // Formulaire paiement. `montantVerse` est vide au départ et pré-rempli avec
  // le solde dès que le colis est chargé : le cas courant reste « il paie
  // tout », mais l'agent peut corriger pour un versement partiel.
  const [montantVerse, setMontantVerse] = useState('');
  const [moyenPaiement, setMoyenPaiement] = useState<MoyenPaiement>('CASH');
  const [referencePaiement, setReferencePaiement] = useState('');
  const [paiementEnCours, setPaiementEnCours] = useState(false);
  const [erreurPaiement, setErreurPaiement] = useState('');

  useEffect(() => {
    setChargement(true);
    setColis(null);
    Promise.all([
      api.get<{ data: Colis }>(`/colis/${colisId}`),
      api.get<{ data: PointRelais[] }>('/points-relais'),
      api.get<{ data: ZoneLivraison[] }>('/zones-livraison'),
    ]).then(([rColis, rPoints, rZones]) => {
      setColis(rColis.data);
      setPointsRelais(rPoints.data.filter((p) => p.actif));
      setZones(rZones.data.filter((z) => z.actif));
      // Pré-remplir le formulaire si une récupération existe déjà
      if (rColis.data.recuperation) {
        const rec = rColis.data.recuperation;
        setModeChoisi(rec.mode);
        setPointRelaisId(rec.pointRelais?.id ?? '');
        setZoneId(rec.zoneLivraison?.id ?? '');
        setAdresse(rec.adresseLivraison ?? '');
      }
      // Le cas courant reste « le client règle tout » : on propose le solde,
      // que l'agent n'a qu'à corriger s'il ne reçoit qu'une partie.
      if (rColis.data.paiement) {
        setMontantVerse(rColis.data.paiement.resteAPayer);
      }
    }).finally(() => setChargement(false));
  }, [colisId]);

  async function avancerStatut() {
    if (!colis) return;
    const suivant = STATUT_SUIVANT[colis.statut];
    if (!suivant) return;

    setEnCours(true);
    try {
      const r = await api.patch<{ data: Colis }>(`/colis/${colisId}/statut`, { statut: suivant });
      setColis(r.data);
      onStatutChange(r.data);
    } finally {
      setEnCours(false);
    }
  }

  async function enregistrerRecuperation() {
    if (!colis) return;
    setEnregistrement(true);
    try {
      const body: Record<string, string> = { mode: modeChoisi };
      if (modeChoisi === 'POINT_RELAIS') body.point_relais_id = pointRelaisId;
      if (modeChoisi === 'DOMICILE') {
        body.zone_livraison_id = zoneId;
        if (adresse) body.adresse_livraison = adresse;
      }
      const r = await api.put<{ data: Colis }>(`/colis/${colisId}/recuperation`, body);
      setColis(r.data);
      onStatutChange(r.data);
      setFormulaireOuvert(false);
    } finally {
      setEnregistrement(false);
    }
  }

  async function enregistrerPaiement() {
    if (!colis) return;
    setPaiementEnCours(true);
    setErreurPaiement('');
    try {
      const body: Record<string, string> = {
        montant: montantVerse,
        moyen_paiement: moyenPaiement,
      };
      if (referencePaiement) body.reference_paiement = referencePaiement;
      const r = await api.post<{ data: Colis }>(`/colis/${colisId}/paiement`, body);
      setColis(r.data);
      onStatutChange(r.data);
      // Reproposer le nouveau solde : après un versement partiel, l'agent
      // enchaîne souvent sur le reste sans fermer le tiroir.
      setMontantVerse(r.data.paiement?.resteAPayer ?? '');
      setReferencePaiement('');
    } catch (e) {
      setErreurPaiement(e instanceof Error ? e.message : 'Enregistrement impossible.');
    } finally {
      setPaiementEnCours(false);
    }
  }

  const montrerFormRecup = colis?.statut === 'PREVENU' || colis?.statut === 'RECUPERATION_CHOISIE';
  // Le formulaire reste ouvert tant qu'il reste quelque chose à encaisser :
  // c'est ce qui permet d'enregistrer un second versement.
  const resteAPayer = Number(colis?.paiement?.resteAPayer ?? '0');
  const montrerPaiement =
    (colis?.statut === 'RECUPERATION_CHOISIE' || colis?.statut === 'PAYE') && resteAPayer > 0;
  // Depuis PAYE, le bouton d'avancement reprend la main (vers REMIS puis CLOTURE)
  const suivant = colis && colis.statut !== 'PREVENU' && colis.statut !== 'RECUPERATION_CHOISIE'
    ? STATUT_SUIVANT[colis.statut]
    : undefined;

  // Frais affichés en temps réel selon la sélection
  function fraisSelectionnes(): string | null {
    if (modeChoisi === 'ENTREPOT') return '0 $';
    if (modeChoisi === 'POINT_RELAIS' && pointRelaisId) {
      const p = pointsRelais.find((x) => x.id === pointRelaisId);
      return p ? `${p.frais} $` : null;
    }
    if (modeChoisi === 'DOMICILE' && zoneId) {
      const z = zones.find((x) => x.id === zoneId);
      return z ? `${z.frais} $` : null;
    }
    return null;
  }

  return (
    <>
      {/* Fond semi-transparent — clic pour fermer */}
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onFermer} />

      {/* Panneau latéral */}
      <div className="fixed inset-y-0 right-0 z-50 w-[460px] bg-white shadow-xl flex flex-col">

        {/* En-tête */}
        <div className="h-14 flex items-center justify-between px-6 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {chargement ? (
              <span className="text-sm text-gray-400">Chargement…</span>
            ) : colis ? (
              <>
                <span className="font-mono text-sm font-semibold text-gray-900 truncate">
                  {colis.referenceMelc}
                </span>
                <StatutBadge statut={colis.statut} />
                <PrioriteBadge priorite={colis.priorite} />
              </>
            ) : null}
          </div>
          <button onClick={onFermer} className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Corps scrollable */}
        <div className="flex-1 overflow-y-auto">
          {!chargement && colis && (
            <div className="px-6 py-5 space-y-7">

              {/* Informations */}
              <section>
                <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
                  Informations
                </h3>
                <dl className="space-y-2.5">
                  <LigneInfo label="Client"          valeur={colis.client.nom} />
                  <LigneInfo label="Envoi"           valeur={colis.envoi.reference} mono />
                  <LigneInfo label="Marchandise"     valeur={colis.natureMarchandise} />
                  <LigneInfo
                    label="Quantité"
                    valeur={`${colis.quantite} unité${colis.quantite > 1 ? 's' : ''}`}
                  />
                  <LigneInfo label="Poids"           valeur={`${colis.poids} kg`} />
                  <LigneInfo label="Frais transport" valeur={`${colis.fraisTransport} $`} />
                </dl>
              </section>

              {/* Récupération — visible depuis PREVENU */}
              {montrerFormRecup && (
                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                      Récupération
                    </h3>
                    {/* Bouton pour ouvrir/fermer le formulaire de modification */}
                    <button
                      onClick={() => setFormulaireOuvert(!formulaireOuvert)}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-900 transition-colors"
                    >
                      {colis.recuperation ? 'Modifier' : 'Enregistrer'}
                      <ChevronDown size={12} className={`transition-transform ${formulaireOuvert ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {/* Récupération enregistrée — résumé */}
                  {colis.recuperation && !formulaireOuvert && (
                    <RecuperationResume recuperation={colis.recuperation} />
                  )}

                  {/* Formulaire */}
                  {(formulaireOuvert || !colis.recuperation) && (
                    <div className="space-y-3 p-4 bg-gray-50 rounded-lg border border-gray-200">

                      {/* Choix du mode */}
                      <div className="grid grid-cols-3 gap-2">
                        {(['ENTREPOT', 'POINT_RELAIS', 'DOMICILE'] as ModeRecuperation[]).map((m) => {
                          const Icone = ICONE_MODE[m];
                          return (
                            <button
                              key={m}
                              onClick={() => setModeChoisi(m)}
                              className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg border text-xs font-medium transition-colors ${
                                modeChoisi === m
                                  ? 'border-primaire bg-primaire text-white'
                                  : 'border-gray-200 text-gray-600 hover:border-gray-400 hover:text-gray-900 bg-white'
                              }`}
                            >
                              <Icone size={16} />
                              <span className="text-center leading-tight">
                                {m === 'ENTREPOT' ? 'Entrepôt' : m === 'POINT_RELAIS' ? 'Point relais' : 'Domicile'}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Entrepôt — info gratuit */}
                      {modeChoisi === 'ENTREPOT' && (
                        <p className="text-xs text-gray-500 px-1">
                          Le client vient récupérer à ses propres frais — aucun frais MELC.
                        </p>
                      )}

                      {/* Point relais — sélection */}
                      {modeChoisi === 'POINT_RELAIS' && (
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">Point relais</label>
                          <select
                            value={pointRelaisId}
                            onChange={(e) => setPointRelaisId(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white"
                          >
                            <option value="">Choisir un point relais…</option>
                            {pointsRelais.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.nom}{p.adresse ? ` — ${p.adresse}` : ''} ({p.frais} $)
                              </option>
                            ))}
                          </select>
                          {pointsRelais.length === 0 && (
                            <p className="text-xs text-amber-600 mt-1">
                              Aucun point relais configuré. Un administrateur doit en ajouter dans les paramètres.
                            </p>
                          )}
                        </div>
                      )}

                      {/* Domicile — zone + adresse */}
                      {modeChoisi === 'DOMICILE' && (
                        <div className="space-y-2">
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Zone de livraison</label>
                            <select
                              value={zoneId}
                              onChange={(e) => setZoneId(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white"
                            >
                              <option value="">Choisir une zone…</option>
                              {zones.map((z) => (
                                <option key={z.id} value={z.id}>
                                  {z.nom}{z.description ? ` — ${z.description}` : ''} ({z.frais} $)
                                </option>
                              ))}
                            </select>
                            {zones.length === 0 && (
                              <p className="text-xs text-amber-600 mt-1">
                                Aucune zone configurée. Un administrateur doit en ajouter dans les paramètres.
                              </p>
                            )}
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Adresse de livraison (optionnel)</label>
                            <input
                              type="text"
                              value={adresse}
                              onChange={(e) => setAdresse(e.target.value)}
                              placeholder="Ex : Avenue Sendwe, N°42, C/Lubumbashi"
                              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire"
                            />
                          </div>
                        </div>
                      )}

                      {/* Frais calculés + bouton */}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-gray-500">
                          Frais récupération :{' '}
                          <span className="font-semibold text-gray-900">
                            {fraisSelectionnes() ?? '—'}
                          </span>
                        </span>
                        <button
                          onClick={enregistrerRecuperation}
                          disabled={
                            enregistrement ||
                            (modeChoisi === 'POINT_RELAIS' && !pointRelaisId) ||
                            (modeChoisi === 'DOMICILE' && !zoneId)
                          }
                          className="px-4 py-1.5 text-xs font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-50 transition-colors"
                        >
                          {enregistrement ? 'Enregistrement…' : 'Confirmer'}
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Paiement — dès qu'il y a quelque chose à encaisser ou déjà versé */}
              {(montrerPaiement || (colis.paiement && colis.paiement.versements.length > 0)) && colis.paiement && (
                <section>
                  <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
                    Paiement
                  </h3>

                  <div className="space-y-3">

                    {/* Où en est le règlement */}
                    <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUT_PAIEMENT_STYLES[colis.paiement.statut]}`}>
                          {STATUT_PAIEMENT_LABELS[colis.paiement.statut]}
                        </span>
                        <span className="text-sm font-semibold text-gray-900 tabular-nums">
                          {colis.paiement.montantPaye} / {colis.paiement.montantDu} $
                        </span>
                      </div>

                      <div className="space-y-1 text-xs text-gray-600">
                        <div className="flex justify-between">
                          <span>Transport</span>
                          <span className="tabular-nums">{colis.paiement.montantTransport} $</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Récupération</span>
                          <span className="tabular-nums">{colis.paiement.montantRecuperation} $</span>
                        </div>
                        {resteAPayer > 0 && (
                          <div className="flex justify-between font-semibold text-amber-700 pt-1 border-t border-gray-200">
                            <span>Reste à encaisser</span>
                            <span className="tabular-nums">{colis.paiement.resteAPayer} $</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Le détail des versements, dans l'ordre où ils sont arrivés */}
                    {colis.paiement.versements.length > 0 && (
                      <ul className="space-y-1.5">
                        {colis.paiement.versements.map((v) => (
                          <li key={v.id} className="flex items-start justify-between gap-3 text-xs px-3 py-2 bg-white border border-gray-200 rounded-md">
                            <div className="min-w-0">
                              <span className="flex items-center gap-1.5 text-gray-700">
                                {v.moyenPaiement === 'CASH' ? <Banknote size={12} /> : <Smartphone size={12} />}
                                {MOYEN_LABELS[v.moyenPaiement]}
                              </span>
                              {v.referencePaiement && (
                                <p className="text-gray-400 font-mono mt-0.5">Réf : {v.referencePaiement}</p>
                              )}
                              <p className="text-gray-400 mt-0.5">
                                {new Date(v.creeLe).toLocaleDateString('fr-FR')}
                                {v.enregistrePar && ` · ${v.enregistrePar}`}
                              </p>
                            </div>
                            <span className="font-semibold text-gray-900 tabular-nums flex-shrink-0">
                              {v.montant} $
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Enregistrer un versement, tant qu'il reste quelque chose */}
                    {montrerPaiement && (
                      <div className="space-y-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Montant reçu ($)
                          </label>
                          <input
                            type="number"
                            min="0.01"
                            max={colis.paiement.resteAPayer}
                            step="0.01"
                            value={montantVerse}
                            onChange={(e) => setMontantVerse(e.target.value)}
                            placeholder={colis.paiement.resteAPayer}
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white tabular-nums"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Laissez tel quel pour le solde entier, ou saisissez moins
                            si le client ne règle qu'une partie.
                          </p>
                        </div>

                        {/* Moyen de paiement */}
                        <div>
                          <label className="block text-xs text-gray-500 mb-2">Moyen de paiement</label>
                          <div className="grid grid-cols-2 gap-2">
                            {(['CASH', 'MOBILE_MONEY'] as MoyenPaiement[]).map((m) => (
                              <button
                                key={m}
                                onClick={() => setMoyenPaiement(m)}
                                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                                  moyenPaiement === m
                                    ? 'border-primaire bg-primaire text-white'
                                    : 'border-gray-200 text-gray-600 hover:border-gray-400 bg-white'
                                }`}
                              >
                                {m === 'CASH' ? <Banknote size={14} /> : <Smartphone size={14} />}
                                {MOYEN_LABELS[m]}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Référence transaction (Mobile Money) */}
                        {moyenPaiement === 'MOBILE_MONEY' && (
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">
                              Référence transaction (optionnel)
                            </label>
                            <input
                              type="text"
                              value={referencePaiement}
                              onChange={(e) => setReferencePaiement(e.target.value)}
                              placeholder="Ex : MP-20260618-00123"
                              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white"
                            />
                          </div>
                        )}

                        {erreurPaiement && (
                          <p className="text-xs text-red-700">{erreurPaiement}</p>
                        )}

                        <button
                          onClick={enregistrerPaiement}
                          disabled={paiementEnCours}
                          className="w-full py-2.5 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-50 transition-colors"
                        >
                          {paiementEnCours ? 'Enregistrement…' : 'Enregistrer le versement'}
                        </button>
                      </div>
                    )}

                    {/* Le reçu n'a de sens qu'une fois de l'argent reçu */}
                    {colis.paiement.versements.length > 0 && (
                      <button
                        onClick={() => imprimerRecu(colis)}
                        className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                      >
                        <Printer size={13} />
                        Imprimer le reçu
                      </button>
                    )}
                  </div>
                </section>
              )}
              {/* Code-barres + impression */}
              <section>
                <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
                  Étiquette
                </h3>
                <div className="flex flex-col items-center gap-3 p-5 bg-gray-50 rounded-lg border border-gray-200">
                  <img
                    src={codeBarreEnImage(colis.referenceMelc, 60)}
                    alt={`Code-barres ${colis.referenceMelc}`}
                    className="w-full max-w-[260px] rounded border border-gray-200 bg-white"
                  />
                  <span className="font-mono text-sm font-semibold text-gray-700 tracking-wide">
                    {colis.referenceMelc}
                  </span>
                  <button
                    onClick={() => imprimerEtiquette(colis)}
                    className="flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-white transition-colors"
                  >
                    <Printer size={13} />
                    Imprimer l'étiquette
                  </button>
                </div>
              </section>

              {/* Historique des statuts */}
              {colis.historiques && colis.historiques.length > 0 && (
                <section>
                  <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
                    Historique
                  </h3>
                  <ol>
                    {colis.historiques.map((h, i) => {
                      const estDernier = i === colis.historiques!.length - 1;
                      return (
                        <li key={h.id} className="flex gap-3">
                          <div className="flex flex-col items-center flex-shrink-0">
                            <div className={`w-2 h-2 rounded-full mt-1.5 ${estDernier ? 'bg-primaire' : 'bg-gray-300'}`} />
                            {!estDernier && <div className="w-px flex-1 bg-gray-200 my-1 min-h-[16px]" />}
                          </div>
                          <div className={`${estDernier ? 'pb-0' : 'pb-4'}`}>
                            <p className="text-sm font-medium text-gray-900">
                              {h.ancienStatut
                                ? `${STATUT_LABELS[h.ancienStatut]} → ${STATUT_LABELS[h.nouveauStatut]}`
                                : STATUT_LABELS[h.nouveauStatut]
                              }
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {new Date(h.creeLe).toLocaleString('fr-FR', {
                                day: 'numeric', month: 'short',
                                hour: '2-digit', minute: '2-digit',
                              })}
                              {h.utilisateur && ` · ${h.utilisateur.nom}`}
                            </p>
                            {h.note && (
                              <p className="text-xs text-gray-500 mt-1 italic">{h.note}</p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )}

            </div>
          )}
        </div>

        {/* Pied — action */}
        {!chargement && colis && (
          <div className="px-6 py-4 border-t border-gray-200 flex-shrink-0">
            {colis.statut === 'PREVENU' ? (
              <p className="text-center text-sm text-gray-400">
                Enregistrez le mode de récupération ci-dessus pour avancer.
              </p>
            ) : colis.statut === 'RECUPERATION_CHOISIE' ? (
              <p className="text-center text-sm text-gray-400">
                Enregistrez le paiement ci-dessus pour avancer.
              </p>
            ) : suivant ? (
              <button
                onClick={avancerStatut}
                disabled={enCours}
                className="w-full py-2.5 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors"
              >
                {enCours ? 'Mise à jour…' : `Passer à : ${STATUT_LABELS[suivant]}`}
              </button>
            ) : (
              <p className="text-center text-sm text-gray-400">Colis clôturé</p>
            )}
          </div>
        )}

      </div>
    </>
  );
}

function RecuperationResume({ recuperation }: { recuperation: NonNullable<Colis['recuperation']> }) {
  const Icone = ICONE_MODE[recuperation.mode];
  return (
    <div className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-lg border border-gray-200">
      <div className="w-8 h-8 rounded-md bg-primaire flex items-center justify-center flex-shrink-0">
        <Icone size={14} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{MODE_LABELS[recuperation.mode]}</p>
        {recuperation.pointRelais && (
          <p className="text-xs text-gray-500 mt-0.5">
            {recuperation.pointRelais.nom}
            {recuperation.pointRelais.adresse ? ` — ${recuperation.pointRelais.adresse}` : ''}
          </p>
        )}
        {recuperation.zoneLivraison && (
          <p className="text-xs text-gray-500 mt-0.5">{recuperation.zoneLivraison.nom}</p>
        )}
        {recuperation.adresseLivraison && (
          <p className="text-xs text-gray-500 mt-0.5">{recuperation.adresseLivraison}</p>
        )}
        <p className="text-xs font-medium text-gray-700 mt-1">
          Frais : {recuperation.fraisRecuperation} $
        </p>
      </div>
    </div>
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
