import { useEffect, useState } from 'react';
import { X, MapPin, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';
import CartePoint from './CartePoint';
import PrioriteBadge from './PrioriteBadge';
import type { GroupeAssignable, Livreur, Mission } from '../types/mission';

interface Props {
  groupe: GroupeAssignable;
  onFermer: () => void;
  onAssigne: (mission: Mission) => void;
}

/**
 * Confier un groupe de colis à un livreur.
 *
 * Le groupe est déjà constitué par le serveur (même client, même adresse) :
 * l'agent n'a que trois décisions à prendre — qui livre, qui encaisse, et où
 * se trouve exactement la porte.
 */
export default function AssignerMissionModal({ groupe, onFermer, onAssigne }: Props) {
  const [livreurs, setLivreurs] = useState<Livreur[]>([]);
  const [livreurId, setLivreurId] = useState('');
  const [aLaLivraison, setALaLivraison] = useState(!groupe.tousPayes);
  const [latitude, setLatitude] = useState<number | null>(
    groupe.pointSuggere ? Number(groupe.pointSuggere.latitude) : null
  );
  const [longitude, setLongitude] = useState<number | null>(
    groupe.pointSuggere ? Number(groupe.pointSuggere.longitude) : null
  );
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    api.get<{ data: Livreur[] }>('/livreurs')
      .then((r) => setLivreurs(r.data))
      .catch((e) => setErreur(e instanceof Error ? e.message : 'Impossible de charger les livreurs.'));
  }, []);

  async function assigner(e: React.FormEvent) {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const reponse = await api.post<{ data: Mission }>('/missions', {
        colis_ids: groupe.colis.map((c) => c.id),
        livreur_id: livreurId,
        paiement_a_la_livraison: aLaLivraison,
        latitude,
        longitude,
      });
      onAssigne(reponse.data);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Impossible de créer la mission.');
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onFermer()}
    >
      <div className="w-full max-w-2xl bg-white rounded-lg shadow-xl flex flex-col max-h-[92vh]">

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-base font-semibold text-gray-900 truncate">
              Assigner à un livreur
            </h2>
            <PrioriteBadge priorite={groupe.priorite} />
          </div>
          <button onClick={onFermer} className="text-gray-400 hover:text-gray-600 transition-colors" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={assigner} className="overflow-y-auto">
          <div className="px-6 py-4 space-y-5">

            {/* Ce qu'on livre, et où */}
            <div className="rounded-md bg-gray-50 border border-gray-100 px-4 py-3">
              <p className="text-sm font-medium text-gray-900">{groupe.client.nom}</p>
              <p className="text-sm text-gray-600 mt-0.5">{groupe.adresseLivraison}</p>
              {groupe.zoneLivraison && (
                <p className="text-xs text-gray-400 mt-0.5">Zone : {groupe.zoneLivraison.nom}</p>
              )}
              <ul className="mt-3 space-y-1">
                {groupe.colis.map((c) => (
                  <li key={c.id} className="flex items-center justify-between text-xs">
                    <span className="font-mono text-gray-700">{c.referenceMelc}</span>
                    <span className="text-gray-500 truncate px-2 flex-1">{c.natureMarchandise}</span>
                    {/* Le solde plutôt qu'un simple « payé / non payé » :
                        l'agent doit voir combien il reste sur chaque colis
                        avant de décider qui encaisse. */}
                    <span className={
                      c.statutPaiement === 'PAYE' ? 'text-green-600'
                      : c.statutPaiement === 'PARTIEL' ? 'text-amber-700'
                      : 'text-gray-400'
                    }>
                      {c.statutPaiement === 'PAYE' ? 'payé' : `reste ${c.resteAPayer} $`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Qui livre */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">Livreur</label>
              <select
                required
                value={livreurId}
                onChange={(e) => setLivreurId(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
              >
                <option value="">Sélectionner un livreur…</option>
                {livreurs.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nom} — {l.libre ? 'libre' : `${l.missionsEnCours} en cours`}
                  </option>
                ))}
              </select>
              {livreurs.length === 0 && (
                <p className="text-xs text-gray-500">
                  Aucun livreur actif. Créez-en un depuis la page Équipe.
                </p>
              )}
            </div>

            {/* Qui encaisse */}
            <div className="space-y-1.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aLaLivraison}
                  onChange={(e) => setALaLivraison(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primaire focus:ring-primaire"
                />
                <span className="text-sm text-gray-700">
                  Le livreur encaisse à la livraison
                  {aLaLivraison && Number(groupe.montantDu) > 0 && (
                    <span className="font-medium text-gray-900"> — {groupe.montantDu} $ à réclamer</span>
                  )}
                </span>
              </label>
              {!aLaLivraison && !groupe.tousPayes && (
                <p className="flex items-start gap-1.5 text-xs text-amber-700">
                  <AlertCircle size={13} className="flex-shrink-0 mt-0.5" />
                  Ces colis ne sont pas tous payés. Sans cette case, le serveur
                  refusera la mission : encaissez-les d'abord, ou cochez.
                </p>
              )}
            </div>

            {/* Où exactement */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  Point de livraison <span className="font-normal text-gray-500">(facultatif)</span>
                </label>
                {latitude !== null && (
                  <button
                    type="button"
                    onClick={() => { setLatitude(null); setLongitude(null); }}
                    className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Retirer le point
                  </button>
                )}
              </div>
              <CartePoint
                latitude={latitude}
                longitude={longitude}
                onPoser={(lat, lng) => { setLatitude(lat); setLongitude(lng); }}
              />
              <p className="flex items-start gap-1.5 text-xs text-gray-500">
                <MapPin size={13} className="flex-shrink-0 mt-0.5" />
                {latitude !== null ? (
                  <>
                    Point posé : {latitude.toFixed(5)}, {longitude!.toFixed(5)}.
                    {groupe.pointSuggere && ' Repris d\'une livraison précédente à cette adresse — vérifiez qu\'il est juste.'}
                  </>
                ) : (
                  <>Cliquez sur la carte pour placer la porte du client. Sans point, le livreur n'aura que l'adresse écrite.</>
                )}
              </p>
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
            <button type="submit" disabled={envoi || !livreurId}
              className="px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors">
              {envoi ? 'Assignation…' : 'Assigner la mission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
