import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

/**
 * La liaison temps réel avec le serveur Reverb.
 *
 * 💡 Ce que ça remplace : sans elle, il faudrait redemander au serveur « y
 * a-t-il du nouveau ? » toutes les quelques secondes. Ici, c'est le serveur qui
 * prévient, et un message écrit par un livreur apparaît immédiatement à l'écran.
 *
 * ⚠️ Une seule liaison pour toute l'application, créée à la demande. Ouvrir une
 * connexion par écran laisserait derrière soi des connexions fantômes, qui
 * continueraient de recevoir des messages pour des pages fermées.
 *
 * Le jeton est relu à CHAQUE demande d'autorisation, jamais figé à la création :
 * après une reconnexion suivant une déconnexion/reconnexion, un jeton mémorisé
 * serait périmé et toutes les conversations seraient refusées.
 */

// pusher-js est le protocole que parle Reverb. Echo va le chercher sur `window`.
declare global {
  interface Window {
    Pusher: typeof Pusher;
  }
}
window.Pusher = Pusher;

/** Ce que le serveur envoie sur les canaux. Reflète MessageResource côté PHP. */
export interface MessageDiffuse {
  id: string;
  texte: string;
  auteur: { id: string; nom: string; role: string };
  duLivreur: boolean;
  missionId: string | null;
  livreurId: string;
  luLe: string | null;
  creeLe: string;
}

let instance: Echo<'reverb'> | null = null;

/**
 * La liaison, ou `null` si le temps réel n'est pas configuré.
 *
 * ⚠️ Sans VITE_REVERB_APP_KEY dans `frontend/.env` au moment du build, la
 * librairie plante dès qu'on l'instancie (« You must pass your app key ») —
 * et la page qui l'appelle tombe avec elle. Or le guide de mise en ligne
 * promet que sans serveur Reverb, « seule la messagerie reste muette ». On
 * tient cette promesse ici : pas de clé, pas de liaison, et chaque écran qui
 * s'abonne doit tolérer ce `null`. Les pastilles et les fils ne se mettent
 * alors à jour qu'au rechargement, mais tout reste utilisable.
 */
export function echo(): Echo<'reverb'> | null {
  if (instance) return instance;
  if (!import.meta.env.VITE_REVERB_APP_KEY) return null;

  instance = new Echo({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY,
    wsHost: import.meta.env.VITE_REVERB_HOST,
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
    forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'http') === 'https',
    enabledTransports: ['ws', 'wss'],

    // Le serveur exige un jeton pour dire qui écoute quoi. Cette adresse est
    // celle déclarée dans bootstrap/app.php, derrière « auth:sanctum ».
    authEndpoint: '/api/broadcasting/auth',
    auth: {
      headers: {
        get Authorization() {
          return `Bearer ${localStorage.getItem('melc_token') ?? ''}`;
        },
        Accept: 'application/json',
      },
    },
  });

  return instance;
}

/**
 * Coupe la liaison. À appeler à la déconnexion.
 *
 * Sans ça, la connexion resterait ouverte avec le jeton de la session
 * précédente : l'utilisateur suivant sur le même poste hériterait des
 * conversations du premier.
 */
export function fermerEcho(): void {
  instance?.disconnect();
  instance = null;
}
