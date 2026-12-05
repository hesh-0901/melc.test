import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { api } from '../lib/api';
import type { Colis, StatutColis } from '../types/colis';
import { STATUT_LABELS } from '../types/colis';
import StatutBadge from '../components/StatutBadge';

const STATUT_SUIVANT: Partial<Record<StatutColis, StatutColis>> = {
  COMMANDE:             'EN_TRANSIT',
  EN_TRANSIT:           'ARRIVE',
  ARRIVE:               'PREVENU',
  PREVENU:              'RECUPERATION_CHOISIE',
  RECUPERATION_CHOISIE: 'PAYE',
  PAYE:                 'REMIS',
  REMIS:                'CLOTURE',
};

type Mode = 'scanning' | 'chargement' | 'trouve' | 'introuvable' | 'succes' | 'erreur_camera';

// Sous-composant isolé pour le cycle de vie du scanner caméra.
// Monté = caméra active. Démonté = caméra arrêtée.
function CameraScanner({ onDetecte }: { onDetecte: (texte: string) => void }) {
  const appelé = useRef(false); // évite le double appel en mode strict React

  useEffect(() => {
    if (appelé.current) return;
    appelé.current = true;

    const scanner = new Html5Qrcode('camera-view');
    scanner.start(
      { facingMode: 'environment' },
      // Cadre plus large que haut : un code-barres est une bande horizontale.
      // Le QR code y tient aussi.
      { fps: 10, qrbox: { width: 280, height: 180 } },
      (texte) => { onDetecte(texte); },
      () => {},
    ).catch(() => {});

    return () => {
      scanner.stop().catch(() => {});
    };
  }, []);

  return (
    <div className="relative w-full max-w-sm mx-auto">
      <div id="camera-view" className="w-full rounded-lg overflow-hidden" />
      <p className="mt-3 text-center text-sm text-gray-400">
        Placez le code-barres dans le cadre
      </p>
    </div>
  );
}

export default function ScanPage() {
  const [mode, setMode] = useState<Mode>('scanning');
  const [scanKey, setScanKey] = useState(0); // incrémenter pour forcer le remontage du scanner
  const [colis, setColis] = useState<Colis | null>(null);
  const [reference, setReference] = useState('');
  const [avancement, setAvancement] = useState(false);

  async function handleDetecte(texte: string) {
    // Passe en mode chargement immédiatement pour ne pas déclencher plusieurs fois
    setMode('chargement');
    setReference(texte);

    try {
      const r = await api.get<{ data: Colis[] }>(`/colis?q=${encodeURIComponent(texte)}`);
      const trouve = r.data.find((c) => c.referenceMelc === texte);
      if (!trouve) {
        setMode('introuvable');
        return;
      }
      // Charge le détail complet (avec historique)
      const detail = await api.get<{ data: Colis }>(`/colis/${trouve.id}`);
      setColis(detail.data);
      setMode('trouve');
    } catch {
      setMode('introuvable');
    }
  }

  async function avancerStatut() {
    if (!colis) return;
    const suivant = STATUT_SUIVANT[colis.statut];
    if (!suivant) return;

    setAvancement(true);
    try {
      await api.patch(`/colis/${colis.id}/statut`, { statut: suivant });
      setMode('succes');
    } catch {
      // en cas d'erreur, rester sur 'trouve'
    } finally {
      setAvancement(false);
    }
  }

  function rescanner() {
    setColis(null);
    setReference('');
    setScanKey((k) => k + 1); // force le remontage du CameraScanner
    setMode('scanning');
  }

  const suivant = colis ? STATUT_SUIVANT[colis.statut] : undefined;

  return (
    <div className="p-8 flex flex-col items-center gap-6 max-w-lg mx-auto">

      {/* Caméra — montée uniquement quand on est en mode scanning */}
      {mode === 'scanning' && (
        <CameraScanner key={scanKey} onDetecte={handleDetecte} />
      )}

      {/* Chargement */}
      {mode === 'chargement' && (
        <div className="text-center space-y-2">
          <p className="text-sm text-gray-500">Recherche de <span className="font-mono font-semibold">{reference}</span>…</p>
        </div>
      )}

      {/* Colis introuvable */}
      {mode === 'introuvable' && (
        <div className="w-full bg-white border border-gray-200 rounded-lg p-6 text-center space-y-4">
          <p className="text-sm font-medium text-gray-900">Colis introuvable</p>
          <p className="text-xs text-gray-400">
            Aucun colis avec la référence <span className="font-mono">{reference}</span>.
          </p>
          <button
            onClick={rescanner}
            className="px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
          >
            Rescanner
          </button>
        </div>
      )}

      {/* Colis trouvé */}
      {mode === 'trouve' && colis && (
        <div className="w-full space-y-4">
          <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-4">

            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-semibold text-gray-900">{colis.referenceMelc}</span>
              <StatutBadge statut={colis.statut} />
            </div>

            <dl className="space-y-2">
              <LigneInfo label="Client"      valeur={colis.client.nom} />
              <LigneInfo label="Marchandise" valeur={colis.natureMarchandise} />
              <LigneInfo label="Poids"       valeur={`${colis.poids} kg`} />
            </dl>
          </div>

          {suivant ? (
            <button
              onClick={avancerStatut}
              disabled={avancement}
              className="w-full py-3 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors"
            >
              {avancement ? 'Mise à jour…' : `Passer à : ${STATUT_LABELS[suivant]}`}
            </button>
          ) : (
            <p className="text-center text-sm text-gray-400">Ce colis est clôturé.</p>
          )}

          <button
            onClick={rescanner}
            className="w-full py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
          >
            Annuler — rescanner
          </button>
        </div>
      )}

      {/* Succès */}
      {mode === 'succes' && colis && (
        <div className="w-full bg-white border border-gray-200 rounded-lg p-6 text-center space-y-4">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mx-auto">
            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">{colis.referenceMelc}</p>
            <p className="text-xs text-gray-500 mt-1">
              Statut mis à jour : <strong>{STATUT_LABELS[STATUT_SUIVANT[colis.statut] ?? colis.statut]}</strong>
            </p>
          </div>
          <button
            onClick={rescanner}
            className="px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
          >
            Scanner le suivant
          </button>
        </div>
      )}

    </div>
  );
}

function LigneInfo({ label, valeur }: { label: string; valeur: string }) {
  return (
    <div className="flex gap-4">
      <dt className="text-sm text-gray-400 w-28 flex-shrink-0">{label}</dt>
      <dd className="text-sm text-gray-900">{valeur}</dd>
    </div>
  );
}
