/**
 * Les messages non lus, partagés par toute l'application connectée.
 *
 * 💡 Pourquoi un contexte plutôt qu'un état local : le compteur est ALLUMÉ par
 * la barre d'onglets, mais ÉTEINT par les écrans de conversation. Ces deux
 * endroits sont éloignés dans l'arbre des composants, et passer une fonction de
 * l'un à l'autre traverserait quatre niveaux de navigation.
 *
 * N'importe quel écran lit ça avec :  const { nonLus, rafraichir } = useMessages();
 */

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { api } from '../lib/api';
import { echo, type Message } from '../lib/echo';

/** Ce que renvoie GET /messages/resume. */
export interface ResumeMessages {
  total: number;
  /** Non-lus par mission. */
  missions: Record<string, number>;
  /** Non-lus des fils généraux, par livreur. */
  livreurs: Record<string, number>;
}

const RESUME_VIDE: ResumeMessages = { total: 0, missions: {}, livreurs: {} };

interface ValeurMessages {
  nonLus: ResumeMessages;
  /** À appeler après avoir lu un fil : le serveur vient de le marquer lu. */
  rafraichir: () => void;
}

const ContexteMessages = createContext<ValeurMessages>({
  nonLus: RESUME_VIDE,
  rafraichir: () => {},
});

export function FournisseurMessages({
  livreurId,
  children,
}: {
  livreurId: string;
  children: ReactNode;
}) {
  const [nonLus, setNonLus] = useState<ResumeMessages>(RESUME_VIDE);

  /**
   * Demande le compte au serveur.
   *
   * Sert au démarrage — pour ce qui est arrivé pendant que l'application était
   * fermée, dont le temps réel ne dit rien — et après chaque lecture d'un fil.
   *
   * ⚠️ On redemande au serveur plutôt que de soustraire nous-mêmes : c'est lui
   * qui décide ce qui est lu, et deux comptes calculés séparément finissent
   * toujours par diverger.
   */
  const rafraichir = useCallback(() => {
    api
      .get<{ data: ResumeMessages }>('/messages/resume')
      .then((r) => setNonLus(r.data))
      // Un échec ne doit rien casser : la pastille reste telle quelle, et les
      // messages restent lisibles en ouvrant la conversation.
      .catch(() => {});
  }, []);

  useEffect(() => {
    rafraichir();

    /**
     * Le canal personnel du livreur reçoit une copie de tout message du bureau,
     * quelle que soit la mission. C'est ce qui allume la pastille sans qu'il
     * ouvre quoi que ce soit : devant une porte close, il n'ira pas vérifier
     * chaque minute si on lui a répondu.
     */
    const abonnement = echo()
      .private(`livreur.${livreurId}`)
      .listen('.message.envoye', (recu: Message) => {
        // Ses propres messages reviennent aussi par ce canal : ils ne sont
        // évidemment pas « non lus » pour lui.
        if (recu.duLivreur) return;

        setNonLus((precedent) => {
          const cle = recu.missionId ?? recu.livreurId;
          const groupe = recu.missionId ? 'missions' : 'livreurs';

          return {
            ...precedent,
            total: precedent.total + 1,
            [groupe]: { ...precedent[groupe], [cle]: (precedent[groupe][cle] ?? 0) + 1 },
          };
        });
      });

    return () => {
      abonnement.stopListening('.message.envoye');
      echo().leave(`livreur.${livreurId}`);
    };
  }, [livreurId, rafraichir]);

  return (
    <ContexteMessages.Provider value={{ nonLus, rafraichir }}>
      {children}
    </ContexteMessages.Provider>
  );
}

export function useMessages(): ValeurMessages {
  return useContext(ContexteMessages);
}
