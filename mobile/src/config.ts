/**
 * Réglages de connexion au backend Laravel.
 *
 * En développement, l'app parle au Laravel qui tourne sur ton PC ; une fois
 * publiée, elle parle toujours au vrai serveur.
 */

/** Le vrai serveur, en ligne. */
const URL_PRODUCTION = 'https://api.melcexpress.com/api';

/**
 * Le Laravel de ton PC, vu depuis le téléphone.
 *
 * ⚠️ `localhost` ne marcherait PAS : pour le téléphone, « localhost » désigne
 * le téléphone lui-même. Il faut l'adresse de ton PC sur le Wi-Fi.
 *
 * 🖥️ Si l'app affiche « Serveur injoignable », c'est presque toujours que cette
 * adresse a changé — ta box en attribue une nouvelle à chaque redémarrage.
 * Pour la retrouver :
 *
 *     ip -4 -o addr show scope global | awk '{print $2, $4}'
 *
 * Prends la ligne de ton interface Wi-Fi (ici `wlp2s0`), sans le `/24`, et
 * recopie-la ci-dessous. Ignore les lignes `docker0` et `br-…`, qui sont des
 * réseaux internes à ton PC.
 */
const URL_LOCALE = 'http://localhost:8000/api';

/**
 * Vers quel backend pointer pendant le développement.
 *
 *   'local'      → le Laravel de ton PC
 *   'production' → le vrai serveur, même en développement
 *
 * ⚠️ N'a AUCUN effet sur l'application publiée : une version installée depuis
 * le Play Store vise toujours la production, quoi qu'il y ait écrit ici. Ce
 * garde-fou est volontaire — oublier de remettre cette ligne avant une
 * publication enverrait tous les livreurs vers un ordinateur éteint.
 */
type Cible = 'local' | 'production';

/*
 * « as Cible » n'est pas décoratif : sans lui, TypeScript retient la valeur
 * écrite ici (par exemple 'production') comme la SEULE possible, juge alors
 * absurde le test « === 'local' » plus bas, et refuse de compiler. Le build
 * de GitHub échouait exactement là.
 */
const CIBLE_EN_DEVELOPPEMENT = 'production' as Cible;

/**
 * L'adresse réellement utilisée.
 *
 * `__DEV__` vaut true quand l'app tourne depuis `expo start`, et false dans une
 * version construite pour le Play Store. C'est lui qui rend le garde-fou
 * ci-dessus infranchissable.
 *
 * Le `http://` local n'est pas un oubli : Android interdit le HTTP non chiffré
 * depuis Android 9, mais Expo Go et les versions de développement lèvent cette
 * interdiction. Une version publiée, elle, ne verra jamais cette adresse.
 */
export const URL_API =
  __DEV__ && CIBLE_EN_DEVELOPPEMENT === 'local' ? URL_LOCALE : URL_PRODUCTION;

// ─── La messagerie en temps réel (Reverb) ────────────────────────────────────

/**
 * Le serveur qui pousse les messages jusqu'au téléphone.
 *
 * 💡 C'est un serveur DISTINCT de l'API, sur son propre port. L'API répond à
 * des questions ; celui-ci garde une ligne ouverte pour prévenir sans qu'on
 * demande — c'est ce qui fait apparaître la réponse du bureau immédiatement.
 *
 * ⚠️ REVERB_CLE doit être IDENTIQUE à REVERB_APP_KEY dans backend/.env. Deux
 * valeurs différentes et la messagerie reste muette, sans aucune erreur
 * visible : le serveur refuse simplement la connexion.
 *
 * Ce n'est pas un secret. Le SECRET, lui, ne quitte jamais le serveur : c'est
 * lui qui signe les autorisations d'accès aux conversations.
 *
 * 🖥️ En développement, l'hôte suit la même adresse que l'API — quand ton PC
 * change d'adresse Wi-Fi, il n'y a donc qu'une ligne à modifier, plus haut.
 */
const REVERB_LOCAL = {
  hote: URL_LOCALE.replace(/^https?:\/\//, '').replace(/:\d+\/api$/, ''),
  port: 8080,
  chiffre: false,
};

const REVERB_PRODUCTION = {
  hote: 'temps-reel.melcexpress.com',
  // 443 : en production, nginx expose Reverb en HTTPS sur le port habituel.
  // Un port exotique serait bloqué par bien des réseaux mobiles.
  port: 443,
  chiffre: true,
};

export const REVERB =
  __DEV__ && CIBLE_EN_DEVELOPPEMENT === 'local' ? REVERB_LOCAL : REVERB_PRODUCTION;

/**
 * La clé publique, identique à REVERB_APP_KEY dans backend/.env.
 *
 * Elle figure ici en clair sans que ce soit un problème : elle est de toute
 * façon embarquée dans l'application installée, donc lisible par qui l'ouvre.
 * ⚠️ À changer en même temps que celle du serveur, jamais séparément.
 */
export const REVERB_CLE = '4470c9166a5b311d71800a5ab9e7304e';

/**
 * 💡 Ce qui change maintenant que l'app parle au serveur local : tu travailles
 * sur ta base de développement, plus sur les vraies données. Faire avancer une
 * mission depuis le téléphone est donc sans conséquence pour l'entreprise.
 */

/**
 * Authentification de démonstration.
 *
 * À `true`, l'app ne contacte PAS le backend pour se connecter : elle accepte
 * une petite liste de comptes fictifs (voir data/comptesDemo.ts). Cela permet
 * d'essayer l'app sur un téléphone sans serveur qui tourne.
 *
 * À `false` : l'app se connecte pour de vrai, contre les comptes de la base
 * PostgreSQL.
 */
export const AUTH_STATIQUE = false;
