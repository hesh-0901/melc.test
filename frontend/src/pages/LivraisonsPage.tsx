import { useEffect, useState } from 'react';
import { MapPin, MessageSquare, Package, Phone, Truck } from 'lucide-react';
import { api } from '../lib/api';
import { echo } from '../lib/echo';
import PrioriteBadge from '../components/PrioriteBadge';
import AssignerMissionModal from '../components/AssignerMissionModal';
import MissionDrawer from '../components/MissionDrawer';
import FilMessages from '../components/FilMessages';
import {
  MISSION_STATUT_LABELS,
  MISSION_STATUT_STYLES,
} from '../types/mission';
import type { GroupeAssignable, Livreur, Mission, StatutMission } from '../types/mission';
import { RESUME_VIDE } from '../types/message';
import type { Message, ResumeMessages } from '../types/message';

type Onglet = 'a_assigner' | 'a_certifier' | 'missions' | 'messages';

/**
 * Une mission terminée que personne n'a encore contrôlée.
 *
 * C'est la boucle du terrain qui se referme : le livreur a fait sa remise, un
 * humain du bureau doit la valider. Tant que ce n'est pas fait, la mission
 * reste en tête pour qu'on ne l'oublie pas.
 */
function attendCertification(m: Mission): boolean {
  return ['LIVREE', 'ECHOUEE', 'REFUSEE'].includes(m.statut) && m.certifieeLe === null;
}

const TOUS_LES_STATUTS = Object.keys(MISSION_STATUT_LABELS) as StatutMission[];

interface Props {
  /** Sert à écouter la ligne d'alerte de la messagerie. */
  entrepriseId: string;
}

export default function LivraisonsPage({ entrepriseId }: Props) {
  const [onglet, setOnglet] = useState<Onglet>('a_assigner');
  const [groupes, setGroupes] = useState<GroupeAssignable[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [livreurs, setLivreurs] = useState<Livreur[]>([]);
  const [nonLus, setNonLus] = useState<ResumeMessages>(RESUME_VIDE);
  const [chargement, setChargement] = useState(true);
  const [filtreStatut, setFiltreStatut] = useState<StatutMission | ''>('');
  const [aAssigner, setAAssigner] = useState<GroupeAssignable | null>(null);
  const [ouverte, setOuverte] = useState<Mission | null>(null);
  const [filLivreur, setFilLivreur] = useState<Livreur | null>(null);

  useEffect(() => { charger(); }, []);

  /**
   * La ligne d'alerte du bureau.
   *
   * 💡 Elle reçoit une copie de TOUT message venant du terrain, quelle que soit
   * la mission. Sans elle, il faudrait s'abonner aux canaux des dizaines de
   * missions du jour pour voir arriver un message — intenable.
   *
   * On n'ajoute pas le message à une conversation ici : on se contente
   * d'allumer la pastille. Le fil lui-même, s'il est ouvert, l'a déjà reçu par
   * son propre canal.
   */
  useEffect(() => {
    // Pas de temps réel configuré : les pastilles se rafraîchiront au
    // prochain chargement, la page fonctionne quand même.
    const liaison = echo();
    if (!liaison) return;

    const abonnement = liaison
      .private(`bureau.${entrepriseId}`)
      .listen('.message.envoye', (recu: Message) => {
        setNonLus((precedent) => {
          const cle = recu.missionId ?? recu.livreurId;
          const groupe = recu.missionId ? 'missions' : 'livreurs';

          return {
            ...precedent,
            total: precedent.total + 1,
            [groupe]: {
              ...precedent[groupe],
              [cle]: (precedent[groupe][cle] ?? 0) + 1,
            },
          };
        });
      });

    return () => {
      abonnement.stopListening('.message.envoye');
      liaison.leave(`bureau.${entrepriseId}`);
    };
  }, [entrepriseId]);

  async function charger() {
    setChargement(true);
    try {
      // Les listes bougent ensemble : assigner un groupe le fait disparaître
      // d'un côté et apparaître de l'autre.
      const [g, m, l, r] = await Promise.all([
        api.get<{ data: GroupeAssignable[] }>('/missions/assignables'),
        api.get<{ data: Mission[] }>('/missions'),
        api.get<{ data: Livreur[] }>('/livreurs'),
        // Le temps réel ne prévient que de ce qui arrive ENSUITE : ce qui est
        // arrivé pendant que la page était fermée se demande au chargement.
        api.get<{ data: ResumeMessages }>('/messages/resume'),
      ]);
      setGroupes(g.data);
      setMissions(m.data);
      setLivreurs(l.data);
      setNonLus(r.data);
    } finally {
      setChargement(false);
    }
  }

  /** Éteint la pastille d'un fil qu'on vient de lire. */
  function filLu(groupe: 'missions' | 'livreurs', cle: string) {
    setNonLus((precedent) => {
      const restant = { ...precedent[groupe] };
      const lus = restant[cle] ?? 0;
      delete restant[cle];

      return { ...precedent, total: precedent.total - lus, [groupe]: restant };
    });
  }

  function missionCreee(mission: Mission) {
    setMissions([mission, ...missions]);
    setGroupes(groupes.filter((g) => g.cle !== aAssigner?.cle));
    setAAssigner(null);
  }

  const missionsFiltrees = filtreStatut
    ? missions.filter((m) => m.statut === filtreStatut)
    : missions;

  const aCertifier = missions.filter(attendCertification);

  function missionCertifiee(maj: Mission) {
    setMissions(missions.map((m) => (m.id === maj.id ? maj : m)));
    setOuverte(maj);
  }

  return (
    <div className="p-8">

      {/* Onglets */}
      <div className="flex items-center gap-1 mb-6 border-b border-gray-200">
        <Onglet
          actif={onglet === 'a_assigner'}
          onClick={() => setOnglet('a_assigner')}
          libelle="À assigner"
          compteur={groupes.length}
        />
        <Onglet
          actif={onglet === 'a_certifier'}
          onClick={() => setOnglet('a_certifier')}
          libelle="À certifier"
          compteur={aCertifier.length}
          alerte
        />
        <Onglet
          actif={onglet === 'missions'}
          onClick={() => setOnglet('missions')}
          libelle="Missions"
          compteur={missions.length}
        />
        <Onglet
          actif={onglet === 'messages'}
          onClick={() => setOnglet('messages')}
          libelle="Messages"
          compteur={nonLus.total}
          alerte
        />
      </div>

      {chargement ? (
        <div className="py-16 text-center text-sm text-gray-400">Chargement…</div>
      ) : onglet === 'a_assigner' ? (
        <ListeAAssigner groupes={groupes} onAssigner={setAAssigner} />
      ) : onglet === 'a_certifier' ? (
        <ListeACertifier missions={aCertifier} nonLus={nonLus.missions} onOuvrir={setOuverte} />
      ) : onglet === 'messages' ? (
        <FilsGeneraux
          livreurs={livreurs}
          nonLus={nonLus.livreurs}
          ouvert={filLivreur}
          onOuvrir={setFilLivreur}
          onLu={(id) => filLu('livreurs', id)}
        />
      ) : (
        <ListeMissions
          missions={missionsFiltrees}
          nonLus={nonLus.missions}
          filtreStatut={filtreStatut}
          onFiltrer={setFiltreStatut}
          onOuvrir={setOuverte}
        />
      )}

      {aAssigner && (
        <AssignerMissionModal
          groupe={aAssigner}
          onFermer={() => setAAssigner(null)}
          onAssigne={missionCreee}
        />
      )}

      {ouverte && (
        <MissionDrawer
          mission={ouverte}
          onFermer={() => setOuverte(null)}
          onCertifiee={missionCertifiee}
          onMessagesLus={(id) => filLu('missions', id)}
        />
      )}
    </div>
  );
}

function Onglet({ actif, onClick, libelle, compteur, alerte = false }: {
  actif: boolean; onClick: () => void; libelle: string; compteur: number;
  /** Colore la pastille en ambre tant qu'il reste quelque chose à traiter. */
  alerte?: boolean;
}) {
  // L'ambre n'apparaît que s'il y a réellement du travail en attente : une
  // pastille toujours colorée cesserait vite d'être regardée.
  const enAttente = alerte && compteur > 0;

  return (
    <button
      onClick={onClick}
      className={`px-4 py-2.5 -mb-px text-sm border-b-2 transition-colors ${
        actif
          ? 'border-primaire text-primaire font-medium'
          : 'border-transparent text-gray-500 hover:text-gray-900'
      }`}
    >
      {libelle}
      <span className={`ml-2 px-1.5 py-0.5 rounded text-xs tabular-nums ${
        enAttente ? 'bg-amber-500 text-white font-medium'
        : actif ? 'bg-primaire text-white'
        : 'bg-gray-100 text-gray-500'
      }`}>
        {compteur}
      </span>
    </button>
  );
}

/**
 * La pastille des messages en attente.
 *
 * Ne s'affiche pas quand il n'y a rien : une pastille à zéro ne dit rien et
 * finirait par être ignorée quand elle compte vraiment.
 */
function PastilleMessages({ nombre }: { nombre: number }) {
  if (!nombre) return null;

  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500 text-white text-xs font-medium tabular-nums"
      title={`${nombre} message${nombre > 1 ? 's' : ''} non lu${nombre > 1 ? 's' : ''}`}
    >
      <MessageSquare size={11} />
      {nombre}
    </span>
  );
}

/** Les conversations hors mission : une par livreur. */
function FilsGeneraux({ livreurs, nonLus, ouvert, onOuvrir, onLu }: {
  livreurs: Livreur[];
  nonLus: Record<string, number>;
  ouvert: Livreur | null;
  onOuvrir: (l: Livreur | null) => void;
  onLu: (livreurId: string) => void;
}) {
  if (livreurs.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg py-16 text-center">
        <p className="text-gray-600 font-medium">Aucun livreur.</p>
        <p className="mt-1 text-sm text-gray-400">
          Créez un compte livreur depuis la page Équipe.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
      {/* La liste des livreurs, à gauche */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden self-start">
        {livreurs.map((l) => (
          <button
            key={l.id}
            onClick={() => onOuvrir(l)}
            className={`w-full text-left px-4 py-3 border-b border-gray-100 last:border-b-0 transition-colors ${
              ouvert?.id === l.id ? 'bg-gray-100' : 'hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-gray-900 truncate">{l.nom}</span>
              <PastilleMessages nombre={nonLus[l.id] ?? 0} />
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {l.libre ? 'Libre' : `${l.missionsEnCours} mission${l.missionsEnCours > 1 ? 's' : ''} en cours`}
            </p>
          </button>
        ))}
      </div>

      {/* La conversation, à droite */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        {ouvert ? (
          <>
            <h3 className="text-sm font-medium text-gray-900 mb-3">
              Conversation avec {ouvert.nom}
            </h3>
            <p className="text-xs text-gray-400 mb-3">
              Ce fil ne concerne aucune livraison en particulier — une panne, un
              retard, une fin de journée. Ce qui touche une mission se dit dans
              le fil de cette mission.
            </p>
            {/* La clé force un composant neuf en changeant de livreur : sans
                elle, React réutiliserait le même et garderait à l'écran les
                messages du livreur précédent le temps du chargement. */}
            <FilMessages
              key={ouvert.id}
              livreurId={ouvert.id}
              onLu={() => onLu(ouvert.id)}
            />
          </>
        ) : (
          <p className="py-16 text-center text-sm text-gray-400">
            Choisissez un livreur pour ouvrir la conversation.
          </p>
        )}
      </div>
    </div>
  );
}

/** Les missions terminées qui attendent le contrôle du bureau. */
function ListeACertifier({ missions, nonLus, onOuvrir }: {
  missions: Mission[];
  nonLus: Record<string, number>;
  onOuvrir: (m: Mission) => void;
}) {
  if (missions.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg py-16 text-center">
        <p className="text-gray-600 font-medium">Tout est à jour.</p>
        <p className="mt-1 text-sm text-gray-400">
          Une mission apparaît ici dès qu'un livreur la termine, réussie ou non.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {missions.map((m) => (
        <button
          key={m.id}
          onClick={() => onOuvrir(m)}
          className="w-full text-left bg-white border border-gray-200 rounded-lg p-4 hover:border-gray-400 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-gray-900 truncate">{m.client.nom}</p>
              <p className="text-sm text-gray-600 mt-0.5 truncate">{m.adresseLivraison}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <PastilleMessages nombre={nonLus[m.id] ?? 0} />
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${MISSION_STATUT_STYLES[m.statut]}`}>
                {MISSION_STATUT_LABELS[m.statut]}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-gray-500">
            <span>Par {m.livreur.nom}</span>
            <span className="flex items-center gap-1.5">
              <Package size={13} />
              {m.preuves.colisScannes} / {m.preuves.colisTotal} scannés
            </span>
            {/* Ce que le livreur a rapporté : visible sans ouvrir le tiroir. */}
            <span className={m.preuves.photo ? 'text-green-600' : 'text-gray-300'}>
              {m.preuves.photo ? 'photo ✓' : 'pas de photo'}
            </span>
            <span className={m.preuves.signature ? 'text-green-600' : 'text-gray-300'}>
              {m.preuves.signature ? 'signature ✓' : 'pas de signature'}
            </span>
          </div>

          {(m.motifEchec || m.motifRefus) && (
            <p className="mt-2 text-xs text-red-700">{m.motifEchec ?? m.motifRefus}</p>
          )}
        </button>
      ))}
    </div>
  );
}

/** Les groupes prêts à partir : une carte par adresse. */
function ListeAAssigner({ groupes, onAssigner }: {
  groupes: GroupeAssignable[];
  onAssigner: (g: GroupeAssignable) => void;
}) {
  if (groupes.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg py-16 text-center">
        <p className="text-gray-600 font-medium">Rien à assigner pour l'instant.</p>
        <p className="mt-1 text-sm text-gray-400">
          Un colis apparaît ici dès que le client a choisi la livraison à domicile.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {groupes.map((g) => (
        <div key={g.cle} className="bg-white border border-gray-200 rounded-lg p-4 flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-gray-900 truncate">{g.client.nom}</p>
              <p className="text-sm text-gray-600 mt-0.5 truncate">{g.adresseLivraison}</p>
            </div>
            <PrioriteBadge priorite={g.priorite} />
          </div>

          <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <Package size={13} />
              {g.colis.length} colis
            </span>
            {g.zoneLivraison && (
              <span className="flex items-center gap-1.5">
                <MapPin size={13} />
                {g.zoneLivraison.nom}
              </span>
            )}
            <span className={g.tousPayes ? 'text-green-600' : 'text-amber-700'}>
              {g.tousPayes ? 'Tout est payé' : `${g.montantDu} $ à encaisser`}
            </span>
          </div>

          <button
            onClick={() => onAssigner(g)}
            className="mt-4 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
          >
            <Truck size={15} />
            Assigner
          </button>
        </div>
      ))}
    </div>
  );
}

/** Les missions déjà confiées à quelqu'un. */
function ListeMissions({ missions, nonLus, filtreStatut, onFiltrer, onOuvrir }: {
  missions: Mission[];
  nonLus: Record<string, number>;
  filtreStatut: StatutMission | '';
  onFiltrer: (s: StatutMission | '') => void;
  onOuvrir: (m: Mission) => void;
}) {
  return (
    <>
      <div className="mb-4">
        <select
          value={filtreStatut}
          onChange={(e) => onFiltrer(e.target.value as StatutMission | '')}
          className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
        >
          <option value="">Tous les statuts</option>
          {TOUS_LES_STATUTS.map((s) => (
            <option key={s} value={s}>{MISSION_STATUT_LABELS[s]}</option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {missions.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-600 font-medium">Aucune mission.</p>
            <p className="mt-1 text-sm text-gray-400">
              Assignez un groupe depuis l'onglet « À assigner ».
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <Th>Client</Th>
                  <Th>Adresse</Th>
                  <Th>Livreur</Th>
                  <Th align="right">Colis</Th>
                  <Th align="right">À encaisser</Th>
                  <Th>Priorité</Th>
                  <Th>Statut</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {missions.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => onOuvrir(m)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{m.client.nom}</p>
                      {m.client.telephone && (
                        <p className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                          <Phone size={11} />
                          {m.client.telephone}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <p className="truncate max-w-xs">{m.adresseLivraison}</p>
                      {/* Un point manquant se voit : c'est ce qui prive le
                          livreur de sa carte le jour de la livraison. */}
                      {m.latitude === null && (
                        <p className="text-xs text-amber-700 mt-0.5">point non posé</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <span className="flex items-center gap-2">
                        {m.livreur.nom}
                        <PastilleMessages nombre={nonLus[m.id] ?? 0} />
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600 tabular-nums">{m.colis.length}</td>
                    <td className="px-4 py-3 text-right text-gray-600 tabular-nums">
                      {m.paiementALaLivraison ? `${m.montantAEncaisser} $` : '—'}
                    </td>
                    <td className="px-4 py-3"><PrioriteBadge priorite={m.priorite} /></td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${MISSION_STATUT_STYLES[m.statut]}`}>
                        {MISSION_STATUT_LABELS[m.statut]}
                      </span>
                      {m.motifRefus && (
                        <p className="text-xs text-gray-400 mt-0.5 max-w-[14rem]">{m.motifRefus}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function Th({ children, align = 'left' }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  // Les deux classes sont écrites en toutes lettres : Tailwind lit le code
  // source pour décider quelles classes générer, et ne verrait pas une classe
  // assemblée à l'exécution comme `text-${align}`.
  return (
    <th className={`px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide ${
      align === 'right' ? 'text-right' : 'text-left'
    }`}>
      {children}
    </th>
  );
}
