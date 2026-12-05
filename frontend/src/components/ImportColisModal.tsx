import { useCallback, useRef, useState } from 'react';
import { X, Upload, Download, CheckCircle, AlertCircle, ChevronRight } from 'lucide-react';
import { parseCSV } from '../lib/parseCSV';
import { api } from '../lib/api';
import { exporterCSV } from '../lib/csv';
import type { Priorite } from '../types/colis';
import { PRIORITE_LABELS } from '../types/colis';

// Colonnes attendues dans le fichier (insensibles à la casse)
const COLONNES_ATTENDUES = [
  'envoi_reference',
  'client',
  'nature_marchandise',
  'quantite',
  'poids',
  'frais_transport',
];

/**
 * Colonnes acceptées mais pas obligatoires : un fichier qui ne les contient pas
 * s'importe quand même. C'est ce qui permet de continuer à utiliser les anciens
 * fichiers de la Chine sans les retoucher.
 */
const COLONNES_OPTIONNELLES = ['priorite'];

// L'ordre d'affichage du tableau d'aperçu : les obligatoires, puis le reste.
const COLONNES_AFFICHEES = [...COLONNES_ATTENDUES, ...COLONNES_OPTIONNELLES];

const COLONNES_AFFICHAGE: Record<string, string> = {
  envoi_reference:    'Référence envoi',
  client:             'Client (nom ou code)',
  nature_marchandise: 'Marchandise',
  quantite:           'Quantité',
  poids:              'Poids (kg)',
  frais_transport:    'Frais transport ($)',
  priorite:           'Priorité (optionnel)',
};

interface LigneImport {
  envoi_reference: string;
  client: string;
  nature_marchandise: string;
  quantite: number;
  poids: number;
  frais_transport: number;
  priorite: Priorite;
}

/**
 * Lit la cellule « priorite » avec indulgence : « express », « EXPRESS » ou
 * « Express » donnent tous EXPRESS. Toute autre valeur — y compris une cellule
 * vide ou une colonne absente — donne STANDARD.
 */
function lirePriorite(valeur: string | undefined): Priorite {
  return valeur?.trim().toUpperCase() === 'EXPRESS' ? 'EXPRESS' : 'STANDARD';
}

interface ResultatLigne {
  ligne: number;
  statut: 'ok' | 'erreur';
  referenceMelc?: string;
  client?: string;
  message?: string;
}

interface ResultatImport {
  totalOk: number;
  totalErreurs: number;
  resultats: ResultatLigne[];
}

type Etape = 'upload' | 'preview' | 'resultats';

interface Props {
  onFermer: () => void;
  onImporte: () => void;
}

export default function ImportColisModal({ onFermer, onImporte }: Props) {
  const [etape, setEtape] = useState<Etape>('upload');
  const [lignes, setLignes] = useState<LigneImport[]>([]);
  const [erreurFichier, setErreurFichier] = useState('');
  const [nomFichier, setNomFichier] = useState('');
  const [glisser, setGlisser] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [resultats, setResultats] = useState<ResultatImport | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function telechargerModele() {
    exporterCSV(
      [{
        envoi_reference:    'ENV-2026-001',
        client:             'Jean Mukeba',
        nature_marchandise: 'Téléphones',
        quantite:           10,
        poids:              5.5,
        frais_transport:    150,
        priorite:           'STANDARD',
      }],
      'modele_import_colis.csv'
    );
  }

  function lireFichier(file: File) {
    setErreurFichier('');

    if (!file.name.endsWith('.csv')) {
      setErreurFichier('Seuls les fichiers CSV sont acceptés. Exportez votre Excel en CSV d\'abord.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const texte = e.target!.result as string;
        const rows = parseCSV(texte);

        if (rows.length === 0) {
          setErreurFichier('Le fichier est vide ou mal formaté.');
          return;
        }

        // Vérifier que les colonnes requises sont présentes
        const keysPresentes = Object.keys(rows[0]);
        const colonnesManquantes = COLONNES_ATTENDUES.filter(
          (c) => !keysPresentes.includes(c)
        );

        if (colonnesManquantes.length > 0) {
          setErreurFichier(
            `Colonnes manquantes : ${colonnesManquantes.map((c) => COLONNES_AFFICHAGE[c]).join(', ')}`
          );
          return;
        }

        const parsed: LigneImport[] = rows.map((row) => ({
          envoi_reference:    row.envoi_reference?.trim() ?? '',
          client:             row.client?.trim() ?? '',
          nature_marchandise: row.nature_marchandise?.trim() ?? '',
          quantite:           parseInt(row.quantite ?? '0', 10),
          poids:              parseFloat(row.poids ?? '0'),
          frais_transport:    parseFloat(row.frais_transport ?? '0'),
          priorite:           lirePriorite(row.priorite),
        })).filter((l) => l.client && l.envoi_reference && l.nature_marchandise);

        if (parsed.length === 0) {
          setErreurFichier('Aucune ligne valide dans le fichier.');
          return;
        }

        setNomFichier(file.name);
        setLignes(parsed);
        setEtape('preview');
      } catch {
        setErreurFichier('Impossible de lire le fichier. Vérifiez le format.');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  const surDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setGlisser(false);
    const file = e.dataTransfer.files[0];
    if (file) lireFichier(file);
  }, []);

  async function importer() {
    setEnvoi(true);
    try {
      const r = await api.post<ResultatImport>('/colis/import', { lignes });
      setResultats(r);
      setEtape('resultats');
      if (r.totalOk > 0) onImporte();
    } catch (e: unknown) {
      setErreurFichier(e instanceof Error ? e.message : 'Erreur lors de l\'import.');
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onFermer} />

      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col mx-4">

        {/* En-tête */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-gray-900">Import groupé de colis</h2>
            {/* Indicateur d'étape */}
            <div className="flex items-center gap-1 text-xs text-gray-400">
              {(['upload', 'preview', 'resultats'] as Etape[]).map((e, i) => (
                <span key={e} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight size={11} />}
                  <span className={etape === e ? 'text-gray-900 font-medium' : ''}>
                    {e === 'upload' ? 'Fichier' : e === 'preview' ? 'Vérification' : 'Résultats'}
                  </span>
                </span>
              ))}
            </div>
          </div>
          <button onClick={onFermer} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Corps */}
        <div className="flex-1 overflow-y-auto px-6 py-5">

          {/* ── Étape 1 : Upload ── */}
          {etape === 'upload' && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm text-gray-600">
                  Importez un fichier <strong>CSV ou Excel (.xlsx)</strong> avec les colonnes ci-dessous.
                  Chaque ligne crée un nouveau colis au statut <span className="font-medium">Commandé</span>.
                </p>
                <button
                  onClick={telechargerModele}
                  className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  <Download size={12} />
                  Modèle CSV
                </button>
              </div>

              {/* Colonnes attendues */}
              <div className="grid grid-cols-3 gap-2">
                {COLONNES_AFFICHEES.map((c) => {
                  const facultative = COLONNES_OPTIONNELLES.includes(c);
                  return (
                    <div key={c} className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-md border border-gray-100">
                      {/* Pastille pleine = obligatoire, creuse = facultative. */}
                      <span
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                          facultative ? 'border border-gray-400' : 'bg-gray-400'
                        }`}
                      />
                      <span className={`text-xs ${facultative ? 'text-gray-500' : 'text-gray-700'}`}>
                        {COLONNES_AFFICHAGE[c]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Zone de drop */}
              <div
                onDragOver={(e) => { e.preventDefault(); setGlisser(true); }}
                onDragLeave={() => setGlisser(false)}
                onDrop={surDrop}
                onClick={() => inputRef.current?.click()}
                className={`flex flex-col items-center justify-center gap-3 h-44 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                  glisser
                    ? 'border-primaire bg-primaire-doux'
                    : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                }`}
              >
                <Upload size={28} className={glisser ? 'text-gray-900' : 'text-gray-400'} />
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-700">
                    Glissez un fichier ici ou cliquez pour choisir
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">CSV uniquement — max 500 lignes</p>
                </div>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) lireFichier(f); e.target.value = ''; }}
              />

              {erreurFichier && (
                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle size={15} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-700">{erreurFichier}</p>
                </div>
              )}
            </div>
          )}

          {/* ── Étape 2 : Preview ── */}
          {etape === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">{lignes.length} ligne{lignes.length > 1 ? 's' : ''}</span>{' '}
                  détectées dans <span className="font-mono text-xs">{nomFichier}</span>
                </p>
                <button
                  onClick={() => { setEtape('upload'); setLignes([]); }}
                  className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
                >
                  Changer de fichier
                </button>
              </div>

              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-3 py-2 text-left text-gray-500 font-medium">#</th>
                      {COLONNES_AFFICHEES.map((c) => (
                        <th key={c} className="px-3 py-2 text-left text-gray-500 font-medium whitespace-nowrap">
                          {COLONNES_AFFICHAGE[c]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {lignes.map((l, i) => {
                      const invalide = !l.client || !l.envoi_reference || !l.nature_marchandise ||
                        isNaN(l.quantite) || isNaN(l.poids) || isNaN(l.frais_transport);
                      return (
                        <tr key={i} className={invalide ? 'bg-red-50' : 'hover:bg-gray-50'}>
                          <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                          <td className="px-3 py-2 font-mono text-gray-700">{l.envoi_reference || <span className="text-red-500">—</span>}</td>
                          <td className="px-3 py-2 text-gray-900">{l.client || <span className="text-red-500">—</span>}</td>
                          <td className="px-3 py-2 text-gray-700">{l.nature_marchandise || <span className="text-red-500">—</span>}</td>
                          <td className="px-3 py-2 text-right text-gray-700">{l.quantite}</td>
                          <td className="px-3 py-2 text-right text-gray-700">{l.poids}</td>
                          <td className="px-3 py-2 text-right text-gray-700">{l.frais_transport}</td>
                          <td className="px-3 py-2 text-gray-700">{PRIORITE_LABELS[l.priorite]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {erreurFichier && (
                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle size={15} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-700">{erreurFichier}</p>
                </div>
              )}
            </div>
          )}

          {/* ── Étape 3 : Résultats ── */}
          {etape === 'resultats' && resultats && (
            <div className="space-y-4">
              {/* Résumé */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle size={20} className="text-green-600 flex-shrink-0" />
                  <div>
                    <p className="text-xl font-bold text-green-900">{resultats.totalOk}</p>
                    <p className="text-xs text-green-700">colis créés</p>
                  </div>
                </div>
                <div className={`flex items-center gap-3 p-4 rounded-lg border ${
                  resultats.totalErreurs > 0
                    ? 'bg-red-50 border-red-200'
                    : 'bg-gray-50 border-gray-200'
                }`}>
                  <AlertCircle size={20} className={resultats.totalErreurs > 0 ? 'text-red-500' : 'text-gray-400'} />
                  <div>
                    <p className={`text-xl font-bold ${resultats.totalErreurs > 0 ? 'text-red-900' : 'text-gray-400'}`}>
                      {resultats.totalErreurs}
                    </p>
                    <p className={`text-xs ${resultats.totalErreurs > 0 ? 'text-red-700' : 'text-gray-400'}`}>
                      erreurs
                    </p>
                  </div>
                </div>
              </div>

              {/* Détail ligne par ligne */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
                  {resultats.resultats.map((r) => (
                    <div key={r.ligne} className={`flex items-center gap-3 px-4 py-2.5 text-xs ${
                      r.statut === 'ok' ? 'bg-white' : 'bg-red-50'
                    }`}>
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                        r.statut === 'ok' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                      }`}>
                        {r.ligne}
                      </span>
                      {r.statut === 'ok' ? (
                        <>
                          <CheckCircle size={13} className="text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">{r.client}</span>
                          <span className="font-mono text-gray-500 ml-auto">{r.referenceMelc}</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle size={13} className="text-red-500 flex-shrink-0" />
                          <span className="text-red-700">{r.message}</span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Pied */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 flex-shrink-0">
          {etape === 'upload' && (
            <button onClick={onFermer} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
              Annuler
            </button>
          )}
          {etape === 'preview' && (
            <>
              <button
                onClick={() => { setEtape('upload'); setLignes([]); }}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                Retour
              </button>
              <button
                onClick={importer}
                disabled={envoi || lignes.length === 0}
                className="px-5 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors"
              >
                {envoi ? 'Import en cours…' : `Importer ${lignes.length} colis`}
              </button>
            </>
          )}
          {etape === 'resultats' && (
            <button
              onClick={onFermer}
              className="px-5 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
            >
              Fermer
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
