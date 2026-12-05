/**
 * Mémoire de session — qui est connecté dans l'app.
 *
 * Un "contexte" React est une information partagée par toute l'app sans avoir à
 * la passer d'écran en écran. Ici : l'utilisateur connecté, plus les deux
 * actions seConnecter / seDeconnecter.
 *
 * N'importe quel écran lit ça avec :  const { utilisateur } = useAuth();
 */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import * as SecureStore from 'expo-secure-store';

import { api, chargerToken, effacerToken, enregistrerToken } from '../lib/api';
import { fermerEcho } from '../lib/echo';
import { AUTH_STATIQUE } from '../config';
import { compteDemoPour } from '../data/comptesDemo';
import type { UtilisateurConnecte } from '../types/utilisateur';

// Le backend ne propose pas de route "qui suis-je ?". On range donc aussi les
// infos de l'utilisateur dans le coffre-fort, à côté du token, pour pouvoir
// réafficher son nom au redémarrage de l'app sans le faire se reconnecter.
const CLE_UTILISATEUR = 'melc_utilisateur';

/** Réponse de POST /auth/login. */
interface ReponseConnexion {
  token: string;
  utilisateur: UtilisateurConnecte;
}

interface ValeurAuth {
  utilisateur: UtilisateurConnecte | null;
  /** Vrai tant qu'on relit le coffre-fort au démarrage. */
  chargement: boolean;
  seConnecter: (email: string, motDePasse: string) => Promise<void>;
  seDeconnecter: () => Promise<void>;
}

const ContexteAuth = createContext<ValeurAuth | null>(null);

export function FournisseurAuth({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<UtilisateurConnecte | null>(null);
  const [chargement, setChargement] = useState(true);

  // Au démarrage : on cherche une session déjà enregistrée, pour que l'agent
  // n'ait pas à retaper son mot de passe chaque matin.
  useEffect(() => {
    async function restaurerSession() {
      try {
        const token = await chargerToken();
        const utilisateurEnregistre = await SecureStore.getItemAsync(CLE_UTILISATEUR);

        // Il faut les deux : un token sans identité ne sert à rien, et
        // l'inverse non plus.
        if (token && utilisateurEnregistre) {
          setUtilisateur(JSON.parse(utilisateurEnregistre));
        }
      } catch {
        // Coffre-fort illisible : on repart d'une session vide, l'utilisateur
        // se reconnectera.
      } finally {
        setChargement(false);
      }
    }

    restaurerSession();
  }, []);

  async function seConnecter(email: string, motDePasse: string) {
    // Mode démonstration : on reconnaît un compte fictif, sans réseau.
    if (AUTH_STATIQUE) {
      const compte = compteDemoPour(email);

      if (!compte) {
        throw new Error(
          'Version de démonstration : utilisez agent@melc.cd, livreur@melc.cd ou admin@melc.cd.',
        );
      }

      // On enregistre un jeton factice pour que la session soit restaurée au
      // redémarrage, exactement comme avec le vrai backend.
      await enregistrerToken('demo');
      await SecureStore.setItemAsync(CLE_UTILISATEUR, JSON.stringify(compte.utilisateur));
      setUtilisateur(compte.utilisateur);
      return;
    }

    // Le backend attend "mot_de_passe" (voir AuthController::login).
    const reponse = await api.post<ReponseConnexion>('/auth/login', {
      email,
      mot_de_passe: motDePasse,
    });

    await enregistrerToken(reponse.token);
    await SecureStore.setItemAsync(CLE_UTILISATEUR, JSON.stringify(reponse.utilisateur));
    setUtilisateur(reponse.utilisateur);
  }

  async function seDeconnecter() {
    // ⚠️ Se déconnecter ne doit JAMAIS dépendre du réseau. Quelqu'un qui appuie
    // sur ce bouton veut sortir immédiatement — souvent parce qu'il tend le
    // téléphone à un collègue. Un `await` sur un appel réseau ferait attendre
    // sans rien afficher : `fetch` n'a pas de délai d'expiration par défaut en
    // React Native, l'attente peut durer des minutes si le serveur est
    // injoignable.
    //
    // On prévient donc le backend SANS attendre sa réponse, puis on efface la
    // session localement dans la foulée.
    if (!AUTH_STATIQUE) {
      // L'ordre compte : l'en-tête Authorization est construit dès l'appel,
      // avant le premier `await` interne. Lancer la requête ICI, avant
      // effacerToken(), garantit qu'elle part avec le jeton — sinon le serveur
      // recevrait une requête anonyme et ne détruirait jamais le jeton.
      api.post('/auth/logout').catch(() => {
        // Hors réseau : le jeton restera valide côté serveur jusqu'à son
        // expiration. C'est le prix à payer pour une déconnexion immédiate,
        // et c'est le bon arbitrage sur le terrain.
      });
    }

    // ⚠️ Couper aussi la liaison temps réel. Sans ça, elle resterait ouverte
    // avec le jeton de la session qui se termine — et sur un téléphone qu'on
    // tend justement à un collègue, celui-ci recevrait les conversations du
    // précédent.
    fermerEcho();

    await effacerToken();
    await SecureStore.deleteItemAsync(CLE_UTILISATEUR);
    setUtilisateur(null);
  }

  return (
    <ContexteAuth.Provider value={{ utilisateur, chargement, seConnecter, seDeconnecter }}>
      {children}
    </ContexteAuth.Provider>
  );
}

/** Raccourci pour lire la session depuis n'importe quel écran. */
export function useAuth(): ValeurAuth {
  const valeur = useContext(ContexteAuth);

  if (!valeur) {
    throw new Error("useAuth doit être utilisé à l'intérieur de <FournisseurAuth>.");
  }

  return valeur;
}
