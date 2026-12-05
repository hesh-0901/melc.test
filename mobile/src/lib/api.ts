/**
 * Client API — la seule brique de l'app qui parle au backend Laravel.
 *
 * Aucun écran ne fait de `fetch` lui-même : tout passe par ici. Ainsi le token
 * d'authentification et la gestion des erreurs sont écrits une seule fois.
 *
 * Différence avec le client API du site web : le token est rangé dans
 * expo-secure-store (le coffre-fort chiffré du téléphone) et non dans
 * localStorage, qui n'existe pas en React Native.
 */

import * as SecureStore from 'expo-secure-store';
import { URL_API } from '../config';

const CLE_TOKEN = 'melc_token';

// Le token est gardé en mémoire pour éviter de lire le coffre-fort à chaque
// appel (lecture disque = lente). Le coffre-fort reste la source de vérité au
// démarrage de l'app.
let tokenEnMemoire: string | null = null;

/** Lit le token depuis le coffre-fort. À appeler au démarrage de l'app. */
export async function chargerToken(): Promise<string | null> {
  tokenEnMemoire = await SecureStore.getItemAsync(CLE_TOKEN);
  return tokenEnMemoire;
}

/** Enregistre le token après une connexion réussie. */
export async function enregistrerToken(token: string): Promise<void> {
  tokenEnMemoire = token;
  await SecureStore.setItemAsync(CLE_TOKEN, token);
}

/**
 * Le token tel qu'il est en mémoire, sans attendre le coffre-fort.
 *
 * 💡 Sert à la liaison temps réel, qui doit fournir un en-tête d'autorisation
 * au moment précis où elle demande l'accès à une conversation — un endroit où
 * l'on ne peut pas attendre une lecture disque. Toujours relu à cet instant, et
 * jamais recopié : un token figé serait périmé après une reconnexion, et toutes
 * les conversations seraient refusées.
 */
export function tokenActuel(): string | null {
  return tokenEnMemoire;
}

/** Efface le token à la déconnexion. */
export async function effacerToken(): Promise<void> {
  tokenEnMemoire = null;
  await SecureStore.deleteItemAsync(CLE_TOKEN);
}

/**
 * Erreur renvoyée par le backend.
 * On garde le code HTTP pour distinguer une session expirée (401) d'une
 * erreur de saisie (422).
 */
export class ErreurApi extends Error {
  constructor(
    message: string,
    public readonly statut: number,
  ) {
    super(message);
    this.name = 'ErreurApi';
  }
}

async function requete<T>(chemin: string, options: RequestInit = {}): Promise<T> {
  let reponse: Response;

  // ⚠️ Un envoi de fichier ne doit PAS porter de Content-Type écrit à la main.
  // fetch en génère un lui-même, avec une « frontière » aléatoire qui sépare les
  // morceaux du formulaire. L'imposer ici couperait cette frontière et le
  // serveur recevrait un corps qu'il ne sait pas découper — l'erreur classique
  // « le champ photo est obligatoire » alors que la photo est bien partie.
  const estFormulaire = options.body instanceof FormData;

  try {
    reponse = await fetch(`${URL_API}${chemin}`, {
      ...options,
      headers: {
        ...(estFormulaire ? {} : { 'Content-Type': 'application/json' }),
        Accept: 'application/json',
        ...(tokenEnMemoire ? { Authorization: `Bearer ${tokenEnMemoire}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    // fetch échoue quand aucune réponse n'est arrivée : mauvaise adresse dans
    // config.ts, serveur éteint, téléphone sur un autre réseau… ou réponse
    // perdue en route alors que le serveur avait bien traité la demande.
    throw new ErreurApi('Serveur injoignable. Vérifiez votre connexion.', 0);
  }

  const donnees = await reponse.json().catch(() => null);

  if (!reponse.ok) {
    // Laravel place le message d'erreur dans "message".
    throw new ErreurApi(
      donnees?.message ?? 'Une erreur est survenue.',
      reponse.status,
    );
  }

  return donnees as T;
}

/**
 * Envoie un formulaire contenant un fichier du téléphone.
 *
 * ⚠️ Pourquoi pas `fetch` : depuis la version 57, Expo remplace le `fetch` de
 * React Native par le sien. Celui-ci ne sait pas lire un fichier désigné par
 * son adresse sur le téléphone (la forme { uri, name, type } qu'on met dans le
 * formulaire) et échoue avant même de contacter le serveur, avec l'erreur
 * « Unsupported FormDataPart implementation ». L'app affichait alors
 * « Serveur injoignable » alors qu'aucun envoi n'était parti.
 *
 * XMLHttpRequest, lui, est resté celui de React Native, qui va lire le fichier
 * lui-même. Même adresse, même token, mêmes erreurs que `requete` : pour
 * l'écran, rien ne change.
 */
function envoyerFormulaire<T>(chemin: string, formulaire: FormData): Promise<T> {
  return new Promise((resoudre, rejeter) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${URL_API}${chemin}`);

    // Pas de Content-Type ici, pour la même raison que dans `requete` : la
    // « frontière » du formulaire est générée à l'envoi.
    xhr.setRequestHeader('Accept', 'application/json');
    if (tokenEnMemoire) xhr.setRequestHeader('Authorization', `Bearer ${tokenEnMemoire}`);

    xhr.onload = () => {
      let donnees: any = null;
      try {
        donnees = JSON.parse(xhr.responseText);
      } catch {
        // Réponse vide ou non JSON : on garde null, comme dans `requete`.
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        rejeter(new ErreurApi(donnees?.message ?? 'Une erreur est survenue.', xhr.status));
        return;
      }
      resoudre(donnees as T);
    };

    // Aucune réponse : réseau coupé, serveur éteint…
    xhr.onerror = xhr.ontimeout = () =>
      rejeter(new ErreurApi('Serveur injoignable. Vérifiez votre connexion.', 0));

    xhr.send(formulaire);
  });
}

export const api = {
  get: <T>(chemin: string) => requete<T>(chemin),

  post: <T>(chemin: string, corps?: unknown) =>
    requete<T>(chemin, {
      method: 'POST',
      body: corps === undefined ? undefined : JSON.stringify(corps),
    }),

  put: <T>(chemin: string, corps: unknown) =>
    requete<T>(chemin, { method: 'PUT', body: JSON.stringify(corps) }),

  /**
   * Envoi d'un fichier (la photo de remise).
   *
   * Séparé de `post` parce qu'un formulaire multipart ne se sérialise pas en
   * JSON. Et il passe par `envoyerFormulaire`, pas par `fetch` : voir pourquoi
   * juste au-dessus de cette fonction.
   */
  postFichier: <T>(chemin: string, formulaire: FormData) =>
    envoyerFormulaire<T>(chemin, formulaire),

  patch: <T>(chemin: string, corps: unknown) =>
    requete<T>(chemin, { method: 'PATCH', body: JSON.stringify(corps) }),
};
