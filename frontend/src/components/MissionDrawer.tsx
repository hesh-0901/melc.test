import { useState } from 'react';
import { X, Check, Camera, PenLine, MapPin, MessageSquare, Phone, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import PrioriteBadge from './PrioriteBadge';
import PhotoPreuve from './PhotoPreuve';
import FilMessages from './FilMessages';
import { MISSION_STATUT_LABELS, MISSION_STATUT_STYLES } from '../types/mission';
import type { Mission } from '../types/mission';

/**
 * Le détail d'une mission, côté bureau : ce qui a été livré, par qui, et les
 * trois preuves rapportées du terrain.
 *
 * C'est ici que l'agent certifie — qu'il déclare avoir contrôlé la remise.
 */

interface Props {
  mission: Mission;
  onFermer: () => void;
  onCertifiee: (mission: Mission) => void;
  /** Prévient la page que la conversation vient d'être lue. */
  onMessagesLus?: (missionId: string) => void;
}

/** Le repère fixe dans lequel l'application mobile enregistre les signatures. */
const VUE_SIGNATURE = '0 0 1000 500';

export default function MissionDrawer({ mission, onFermer, onCertifiee, onMessagesLus }: Props) {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  const terminee = ['LIVREE', 'ECHOUEE', 'REFUSEE'].includes(mission.statut);

  async function certifier() {
    setEnvoi(true);
    setErreur('');
    try {
      const r = await api.patch<{ data: Mission }>(`/missions/${mission.id}/certifier`, {});
      onCertifiee(r.data);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Certification impossible.');
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onFermer}>
      <div
        className="w-full max-w-lg bg-white h-full flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >

        <div className="h-14 flex items-center justify-between px-6 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-semibold text-gray-900 truncate">{mission.client.nom}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${MISSION_STATUT_STYLES[mission.statut]}`}>
              {MISSION_STATUT_LABELS[mission.statut]}
            </span>
            <PrioriteBadge priorite={mission.priorite} />
          </div>
          <button onClick={onFermer} className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">

          {/* Où, et par qui */}
          <section className="space-y-2">
            <p className="flex items-start gap-2 text-sm text-gray-700">
              <MapPin size={14} className="mt-0.5 flex-shrink-0 text-gray-400" />
              {mission.adresseLivraison}
            </p>
            {mission.client.telephone && (
              <p className="flex items-center gap-2 text-sm text-gray-500">
                <Phone size={13} className="text-gray-400" />
                {mission.client.telephone}
              </p>
            )}
            <p className="text-xs text-gray-500">
              Confiée à <span className="font-medium text-gray-700">{mission.livreur.nom}</span>
              {' '}par {mission.assigneePar.nom}
            </p>
          </section>

          {/* Le motif, quand ça ne s'est pas passé comme prévu */}
          {(mission.motifRefus || mission.motifEchec) && (
            <section className="rounded-lg bg-red-50 border border-red-200 px-4 py-3">
              <p className="text-xs font-medium text-red-900 mb-1">
                {mission.motifRefus ? 'Mission refusée' : 'Livraison échouée'}
              </p>
              <p className="text-sm text-red-800">{mission.motifRefus ?? mission.motifEchec}</p>
            </section>
          )}

          {/* Les colis, et lesquels ont été scannés à l'arrivée */}
          <section>
            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
              Colis — {mission.preuves.colisScannes} sur {mission.preuves.colisTotal} scannés
            </h3>
            <ul className="space-y-1.5">
              {mission.colis.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-3 py-2 border border-gray-200 rounded-md">
                  <span className={`flex items-center justify-center w-5 h-5 rounded-full flex-shrink-0 ${
                    c.scanneLe ? 'bg-green-600 text-white' : 'border-2 border-gray-300'
                  }`}>
                    {c.scanneLe && <Check size={11} strokeWidth={3} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs text-gray-900">{c.referenceMelc}</p>
                    <p className="text-xs text-gray-500 truncate">{c.natureMarchandise}</p>
                  </div>
                  <PrioriteBadge priorite={c.priorite} />
                </li>
              ))}
            </ul>
          </section>

          {/* L'argent */}
          <section>
            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
              Encaissement
            </h3>
            <div className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm">
              {mission.paiementALaLivraison ? (
                Number(mission.montantAEncaisser) > 0 ? (
                  <p className="text-amber-700">
                    <span className="font-semibold">{mission.montantAEncaisser} $</span> restent dus
                    après cette livraison.
                  </p>
                ) : (
                  <p className="text-green-700">Tout a été encaissé.</p>
                )
              ) : (
                <p className="text-gray-600">Colis réglés au bureau avant le départ.</p>
              )}
            </div>
          </section>

          {/* Les preuves rapportées du terrain */}
          {(mission.preuves.photo || mission.preuves.signature) && (
            <section className="space-y-4">
              <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                Preuves de la remise
              </h3>

              {mission.preuves.photo && (
                <div className="space-y-1.5">
                  <p className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Camera size={12} /> Photo prise sur place
                  </p>
                  <PhotoPreuve missionId={mission.id} />
                </div>
              )}

              {mission.preuves.signature && (
                <div className="space-y-1.5">
                  <p className="flex items-center gap-1.5 text-xs text-gray-500">
                    <PenLine size={12} /> Signature de {mission.client.nom}
                  </p>
                  {/* Le tracé est redessiné, pas affiché comme image : c'est
                      exactement ce que le doigt du client a parcouru, à
                      l'échelle près. */}
                  <svg
                    viewBox={VUE_SIGNATURE}
                    className="w-full h-40 bg-gray-50 border border-gray-200 rounded-lg"
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <path
                      d={mission.preuves.signature}
                      stroke="#111827"
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  </svg>
                </div>
              )}
            </section>
          )}

          {/* La conversation avec le livreur */}
          <section>
            <h3 className="flex items-center gap-1.5 text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
              <MessageSquare size={12} />
              Messages
            </h3>
            <FilMessages
              missionId={mission.id}
              onLu={() => onMessagesLus?.(mission.id)}
            />
          </section>

          {/* Le fil du temps */}
          <section>
            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
              Déroulé
            </h3>
            <ul className="space-y-1.5 text-xs text-gray-600">
              <Moment libelle="Proposée" date={mission.proposeeLe} />
              <Moment libelle="Réponse du livreur" date={mission.repondueLe} />
              <Moment libelle="Départ" date={mission.demarreeLe} />
              <Moment libelle="Terminée" date={mission.termineeLe} />
              <Moment
                libelle={mission.certifieePar ? `Certifiée par ${mission.certifieePar.nom}` : 'Certifiée'}
                date={mission.certifieeLe}
              />
            </ul>
          </section>

          {erreur && (
            <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2">
              <p className="text-sm text-red-700">{erreur}</p>
            </div>
          )}
        </div>

        {/* La certification : l'agent déclare avoir contrôlé */}
        {terminee && (
          <div className="px-6 py-4 border-t border-gray-200 flex-shrink-0">
            {mission.certifieeLe ? (
              <p className="flex items-center justify-center gap-2 text-sm text-green-700">
                <ShieldCheck size={15} />
                Certifiée{mission.certifieePar ? ` par ${mission.certifieePar.nom}` : ''}
              </p>
            ) : (
              <button
                onClick={certifier}
                disabled={envoi}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-60 transition-colors"
              >
                <ShieldCheck size={15} />
                {envoi ? 'Enregistrement…' : "J'ai contrôlé cette mission"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Une ligne du déroulé. Les moments qui n'ont pas eu lieu restent visibles, en gris. */
function Moment({ libelle, date }: { libelle: string; date: string | null }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className={date ? 'text-gray-700' : 'text-gray-300'}>{libelle}</span>
      <span className={date ? 'text-gray-500 tabular-nums' : 'text-gray-300'}>
        {date
          ? new Date(date).toLocaleString('fr-FR', {
              day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
            })
          : '—'}
      </span>
    </li>
  );
}
