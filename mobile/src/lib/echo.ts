import Echo from 'laravel-echo';
import type PusherType from 'pusher-js/react-native';
import * as PusherModule from 'pusher-js/react-native';

import { REVERB, REVERB_CLE, URL_API } from '../config';
import { tokenActuel } from './api';

/**
 * La liaison temps réel avec le serveur Reverb.
 *
 * 💡 Ce que ça change pour le livreur : la réponse du bureau apparaît d'un
 * coup, sans qu'il ait à tirer l'écran pour rafraîchir. Devant une porte close,
 * l'écart entre « j'ai demandé » et « on m'a répondu » est précisément ce qu'on
 * cherche à réduire.
 *
 * ⚠️ `pusher-js/react-native` et non `pusher-js` tout court : la version web
 * s'appuie sur des objets du navigateur qui n'existent pas sur un téléphone.
 *
 * ⚠️ La liaison ne remplace pas le chargement classique. Elle prévient de ce
 * qui arrive ENSUITE ; ce qui est arrivé pendant que l'application était fermée
 * se demande à l'API à l'ouverture de l'écran.
 */

/** Ce que le serveur envoie sur les canaux. Reflète MessageResource côté PHP. */
export interface Message {
  id: string;
  texte: string;
  auteur: { id: string; nom: string; role: string };
  duLivreur: boolean;
  missionId: string | null;
  livreurId: string;
  luLe: string | null;
  creeLe: string;
}

/**
 * ⚠️ Le build React Native de pusher-js (8.6) range la classe sous le nom
 * `Pusher` et n'a PAS d'export par défaut, contrairement à ce qu'annonce son
 * fichier de types (les builds web et node, eux, l'exportent directement).
 * Un `import Pusher from …` classique ramène donc un objet, et `new` plante.
 * On prend la classe là où le paquet la met, quelle que soit sa forme.
 */
const Pusher: typeof PusherType =
  (PusherModule as unknown as { Pusher?: typeof PusherType }).Pusher ?? PusherModule.default;

let instance: Echo<'reverb'> | null = null;

export function echo(): Echo<'reverb'> {
  if (instance) return instance;

  instance = new Echo({
    broadcaster: 'reverb',
    client: new Pusher(REVERB_CLE, {
      wsHost: REVERB.hote,
      wsPort: REVERB.port,
      wssPort: REVERB.port,
      forceTLS: REVERB.chiffre,
      enabledTransports: REVERB.chiffre ? ['wss'] : ['ws'],
      cluster: '',

      // Le serveur exige un jeton pour dire qui a le droit d'écouter quoi.
      authEndpoint: `${URL_API}/broadcasting/auth`,
      auth: {
        headers: {
          // Relu à chaque demande, jamais figé — voir tokenActuel().
          get Authorization() {
            return `Bearer ${tokenActuel() ?? ''}`;
          },
          Accept: 'application/json',
        },
      },
    }),
  });

  return instance;
}

/**
 * Coupe la liaison. À appeler à la déconnexion.
 *
 * Sans ça, elle resterait ouverte avec le jeton de la session terminée : sur un
 * téléphone partagé entre deux livreurs, le second recevrait les conversations
 * du premier.
 */
export function fermerEcho(): void {
  instance?.disconnect();
  instance = null;
}
