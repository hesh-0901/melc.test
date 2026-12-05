/**
 * Navigation de la partie connectée : la barre d'onglets du bas.
 *
 * ── À qui s'adresse cette application ──
 * Aux livreurs. C'est l'outil du terrain, construit autour des missions qu'un
 * agent leur confie. Les agents et administrateurs travaillent au back-office
 * web, où ils ont un grand écran et toutes leurs fonctions — s'ils ouvrent
 * l'application, ils tombent sur ReserveAuxLivreursScreen.
 *
 * ⚠️ Ce fichier ne protège RIEN. Retirer un onglet n'empêche personne
 * d'interroger l'API avec son jeton : la vraie barrière est le middleware
 * EnsureBureau côté serveur, et le filtrage par rôle dans les contrôleurs.
 * Ici, on décide seulement de ce qui est utile à montrer.
 *
 * ── L'onglet « Messages » ──
 * Il est resté absent tant que la messagerie n'avait pas de serveur : un chat
 * qui n'envoie rien est pire que pas de chat du tout, le livreur croirait avoir
 * prévenu l'agent. Depuis la brique 7, les messages partent pour de vrai.
 *
 * Il ouvre sur la liste des conversations avec le bureau : le fil GÉNÉRAL
 * (ce qui ne concerne aucune livraison), puis le fil de chaque livraison.
 */

import { useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Camera } from 'expo-camera';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { MessageSquare, ScanLine, Truck, User, type LucideIcon } from 'lucide-react-native';

import { useAuth } from '../contexts/AuthContext';
import { FournisseurMessages, useMessages } from '../contexts/MessagesContext';
import ProfilScreen from '../screens/ProfilScreen';
import ScannerScreen from '../screens/ScannerScreen';
import ReserveAuxLivreursScreen from '../screens/ReserveAuxLivreursScreen';
import BarreOnglets from './BarreOnglets';
import PileMessages from './PileMessages';
import PileMissions from './PileMissions';
import type { ParamsOnglets } from './types';

/**
 * Pour chaque onglet : le titre affiché, l'écran à montrer, et son icône.
 */
const ECRANS = {
  // L'écran dit « Mes missions », l'onglet se contente de « Mission » :
  // le titre complet ne tiendrait pas sous une icône.
  Mission: {
    titre: 'Mes missions', composant: PileMissions, icone: Truck,
    libelleOnglet: 'Mission',
  },
  Scanner: { titre: 'Scanner', composant: ScannerScreen, icone: ScanLine },
  Messages: { titre: 'Messages', composant: PileMessages, icone: MessageSquare },
  Profil: { titre: 'Profil', composant: ProfilScreen, icone: User },
} satisfies Record<
  keyof ParamsOnglets,
  {
    titre: string;
    composant: React.ComponentType;
    icone: LucideIcon;
    libelleOnglet?: string;
  }
>;

/** L'ordre des onglets, du plus utilisé au moins utilisé. */
const ONGLETS: (keyof ParamsOnglets)[] = ['Mission', 'Scanner', 'Messages', 'Profil'];

const Tab = createBottomTabNavigator<ParamsOnglets>();

export default function OngletsConnecte() {
  const { utilisateur } = useAuth();

  // Ne peut pas arriver : ce navigateur n'existe que si quelqu'un est connecté.
  if (!utilisateur) return null;

  if (utilisateur.role !== 'LIVREUR') {
    return <ReserveAuxLivreursScreen />;
  }

  // Le fournisseur est placé ICI, et non plus haut : il ouvre une écoute en
  // temps réel qui n'a de sens que pour un livreur connecté.
  return (
    <FournisseurMessages livreurId={utilisateur.id}>
      <Onglets />
    </FournisseurMessages>
  );
}

/**
 * Demande l'accès à la caméra dès l'entrée dans l'application, une seule fois.
 *
 * 💡 Android ne permet pas de l'accorder à l'installation : depuis Android 6,
 * la caméra se demande pendant l'utilisation, par une fenêtre du système. On
 * la pose donc au plus tôt — à la première connexion d'un livreur — plutôt
 * qu'au milieu d'une remise, devant le client.
 *
 * Seulement si la question n'a JAMAIS été posée : un livreur qui a déjà
 * répondu (oui ou non) n'est pas relancé à chaque ouverture. S'il a refusé,
 * le Scanner et la remise affichent de quoi changer d'avis.
 *
 * Pourquoi après la connexion et pas sur l'écran de connexion : un agent du
 * bureau qui ouvrirait l'app par erreur n'a que faire de la caméra.
 */
function useCameraDemandeeAuDemarrage() {
  useEffect(() => {
    Camera.getCameraPermissionsAsync()
      .then((etat) => {
        if (etat.status === 'undetermined') {
          return Camera.requestCameraPermissionsAsync();
        }
      })
      .catch(() => {
        // Appareil sans caméra, cas exotique : les écrans concernés le diront.
      });
  }, []);
}

/**
 * La barre d'onglets n'apparaît que sur l'écran d'accueil de chaque onglet
 * (la liste des missions, la liste des conversations). Ailleurs, l'écran a sa
 * propre barre en bas.
 *
 * `ecranVisible` est vide tant que l'onglet n'a jamais été ouvert : on est
 * alors sur son écran d'accueil.
 */
function barreCachee(onglet: keyof ParamsOnglets, ecranVisible: string | undefined): boolean {
  if (onglet === 'Mission') return (ecranVisible ?? 'ListeMissions') !== 'ListeMissions';
  if (onglet === 'Messages') return (ecranVisible ?? 'Conversations') !== 'Conversations';
  return false;
}

function Onglets() {
  const { nonLus } = useMessages();
  useCameraDemandeeAuDemarrage();

  /**
   * La pastille de chaque onglet.
   *
   * Tous les messages non lus — fil général ET fils des livraisons — se
   * comptent sous « Messages » : c'est là que se trouve désormais la liste de
   * toutes les conversations. L'onglet Mission n'en porte pas, pour ne pas
   * compter deux fois le même message.
   */
  const pastilles: Partial<Record<keyof ParamsOnglets, number>> = {
    Messages: nonLus.total,
  };

  return (
    <Tab.Navigator
      // Notre barre (point + libellé) et notre en-tête, à la place de ceux
      // par défaut de la librairie.
      tabBar={(props) => <BarreOnglets {...props} />}
      // Chaque écran dessine son propre titre : aucune barre commune.
      screenOptions={{ headerShown: false }}
    >
      {ONGLETS.map((nom) => {
        const ecran = ECRANS[nom];
        const Icone = ecran.icone;

        return (
          <Tab.Screen
            key={nom}
            name={nom}
            component={ecran.composant}
            options={({ route }) => ({
              title: ecran.titre,
              // Dans l'onglet Mission, la barre ne s'affiche que sur la liste.
              // Le détail et la remise ont leur propre barre d'action en bas
              // (Accepter, Démarrer, Remettre les colis…) : deux barres
              // empilées mangeraient l'écran, et le livreur pourrait quitter
              // une remise en cours d'un appui distrait.
              // Même règle dans l'onglet Messages : dans un fil, le champ de
              // saisie occupe le bas de l'écran.
              tabBarStyle: barreCachee(nom, getFocusedRouteNameFromRoute(route))
                ? { display: 'none' }
                : undefined,
              // Libellé de l'onglet, s'il diffère du titre de l'en-tête.
              ...('libelleOnglet' in ecran && ecran.libelleOnglet
                ? { tabBarLabel: ecran.libelleOnglet }
                : {}),
              // La couleur et la taille sont fournies par notre barre (BarreOnglets).
              tabBarIcon: ({ color, size }) => (
                <Icone color={color} size={size} strokeWidth={2} />
              ),
              tabBarBadge: pastilles[nom],
            })}
          />
        );
      })}
    </Tab.Navigator>
  );
}

