import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '../lib/api';
import { echo } from '../lib/echo';
import type { Message } from '../types/message';

/**
 * Une conversation avec un livreur, côté bureau.
 *
 * Sert les DEUX sortes de fils : celui d'une livraison (`missionId`) et le fil
 * général d'un livreur (`livreurId`). Un seul des deux est fourni — c'est ce
 * qui désigne la conversation, côté serveur comme ici.
 *
 * Le fil se met à jour tout seul : à l'ouverture il charge l'historique, puis
 * il écoute le canal correspondant et ajoute les messages à mesure qu'ils
 * arrivent.
 */

interface Props {
  missionId?: string;
  livreurId?: string;
  /** Prévient la page qu'on vient de lire ce fil, pour éteindre sa pastille. */
  onLu?: () => void;
}

export default function FilMessages({ missionId, livreurId, onLu }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [chargement, setChargement] = useState(true);
  const [saisie, setSaisie] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  const finDuFil = useRef<HTMLDivElement>(null);

  // La clé du fil, telle que l'API l'attend.
  const parametre = missionId ? `mission_id=${missionId}` : `livreur_id=${livreurId}`;

  // Le canal à écouter. Un fil de mission passe par le canal de la mission ;
  // un fil général par celui du livreur.
  const canal = missionId ? `mission.${missionId}` : `livreur.${livreurId}`;

  // ─── L'historique ────────────────────────────────────────────────────────
  useEffect(() => {
    let annule = false;

    (async () => {
      setChargement(true);
      setErreur('');
      try {
        const r = await api.get<{ data: Message[] }>(`/messages?${parametre}`);
        if (annule) return;
        setMessages(r.data);
        // Le serveur vient de marquer ces messages comme lus : la page doit
        // éteindre sa pastille, sinon elle resterait allumée jusqu'au prochain
        // rechargement complet.
        onLu?.();
      } catch (e) {
        if (!annule) setErreur(e instanceof Error ? e.message : 'Conversation illisible.');
      } finally {
        if (!annule) setChargement(false);
      }
    })();

    return () => { annule = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parametre]);

  // ─── Les messages qui arrivent ───────────────────────────────────────────
  useEffect(() => {
    // Pas de temps réel configuré : le fil ne montre que ce qu'il a chargé,
    // plus ce que l'agent envoie lui-même. Rouvrir le tiroir le rafraîchit.
    const liaison = echo();
    if (!liaison) return;

    const abonnement = liaison
      .private(canal)
      .listen('.message.envoye', (recu: Message) => {
        setMessages((precedents) =>
          // ⚠️ Celui qui écrit reçoit aussi son propre message par le canal.
          // Sans ce garde-fou, son message apparaîtrait deux fois : une fois
          // ajouté par l'envoi, une fois par la diffusion.
          precedents.some((m) => m.id === recu.id) ? precedents : [...precedents, recu],
        );
      });

    return () => {
      // Indispensable : sans ce départ, fermer puis rouvrir le tiroir
      // empilerait les écoutes, et chaque message s'afficherait autant de fois
      // que le tiroir a été ouvert.
      abonnement.stopListening('.message.envoye');
      liaison.leave(canal);
    };
  }, [canal]);

  // Redescend à chaque nouveau message, comme le ferait une messagerie.
  useEffect(() => {
    finDuFil.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function envoyer() {
    const texte = saisie.trim();
    if (!texte || envoi) return;

    setEnvoi(true);
    setErreur('');
    try {
      const r = await api.post<{ data: Message }>('/messages', {
        ...(missionId ? { mission_id: missionId } : { livreur_id: livreurId }),
        texte,
      });
      setMessages((precedents) =>
        precedents.some((m) => m.id === r.data.id) ? precedents : [...precedents, r.data],
      );
      setSaisie('');
    } catch (e) {
      // Le texte reste dans le champ : le retaper après une coupure réseau
      // serait la meilleure façon de faire détester la messagerie.
      setErreur(e instanceof Error ? e.message : "Le message n'est pas parti.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="flex flex-col">
      <div className="max-h-72 overflow-y-auto space-y-2 px-1 py-1">
        {chargement ? (
          <p className="py-6 text-center text-xs text-gray-400">Chargement…</p>
        ) : messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-gray-400">
            Aucun message. Écrivez au livreur si vous avez besoin d'une précision.
          </p>
        ) : (
          messages.map((m) => <Bulle key={m.id} message={m} />)
        )}
        <div ref={finDuFil} />
      </div>

      {erreur && (
        <p className="mt-2 text-xs text-red-700">{erreur}</p>
      )}

      <div className="flex items-center gap-2 mt-3">
        <input
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') envoyer(); }}
          placeholder="Écrire au livreur…"
          className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
        />
        <button
          onClick={envoyer}
          disabled={envoi || saisie.trim() === ''}
          aria-label="Envoyer le message"
          className="flex items-center justify-center w-9 h-9 flex-shrink-0 text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-40 transition-colors"
        >
          <Send size={15} />
        </button>
      </div>
    </div>
  );
}

/** Le livreur à gauche en gris, le bureau à droite en noir. */
function Bulle({ message }: { message: Message }) {
  const duBureau = !message.duLivreur;

  return (
    <div className={`flex ${duBureau ? 'justify-end' : 'justify-start'}`}>
      <div className="max-w-[80%]">
        <div
          className={`px-3 py-2 rounded-lg text-sm ${
            duBureau ? 'bg-primaire text-white' : 'bg-gray-100 text-gray-900'
          }`}
        >
          {message.texte}
        </div>
        {/* Le nom, toujours : « le bureau » n'existe pas, c'est quelqu'un qui
            a répondu, et savoir qui compte le jour où on en rediscute. */}
        <p className={`mt-0.5 text-[11px] text-gray-400 ${duBureau ? 'text-right' : ''}`}>
          {message.auteur.nom} · {new Date(message.creeLe).toLocaleString('fr-FR', {
            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
          })}
        </p>
      </div>
    </div>
  );
}
