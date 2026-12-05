/**
 * Aiguillage principal de l'app.
 *
 * Règle unique : personne connecté → les onglets de l'app ; personne connecté →
 * l'écran de connexion. Les deux mondes ne coexistent jamais : à la connexion
 * comme à la déconnexion, on bascule d'un navigateur à l'autre, donc il est
 * impossible de "revenir en arrière" d'un monde vers l'autre.
 *
 * - Déconnecté : une pile avec le seul écran de connexion.
 * - Connecté   : la barre d'onglets (voir OngletsConnecte).
 */

import { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SplashScreen from 'expo-splash-screen';

import { useAuth } from '../contexts/AuthContext';
import ConnexionScreen from '../screens/ConnexionScreen';
import OngletsConnecte from './OngletsConnecte';

/**
 * L'écran de démarrage (fond noir + logo) reste affiché tant qu'on ne sait pas
 * encore si le livreur est connecté. Sans cette ligne, il disparaîtrait dès le
 * premier affichage et laisserait voir un écran vide le temps de relire le
 * coffre-fort. Son apparence se règle dans app.json (plugin expo-splash-screen).
 */
SplashScreen.preventAutoHideAsync();

/** Écrans de la pile « déconnecté » (aucun n'attend de donnée). */
export type ParamsDeconnecte = {
  Connexion: undefined;
};

const Stack = createNativeStackNavigator<ParamsDeconnecte>();

export default function RootNavigator() {
  const { utilisateur, chargement } = useAuth();

  // On sait qui est connecté : l'écran de démarrage peut laisser la place.
  useEffect(() => {
    if (!chargement) {
      SplashScreen.hideAsync();
    }
  }, [chargement]);

  // Le temps de relire le coffre-fort, on n'affiche ni l'un ni l'autre : sinon
  // l'écran de connexion apparaîtrait une fraction de seconde à chaque
  // démarrage, même pour quelqu'un de déjà connecté. L'écran de démarrage
  // reste par-dessus pendant ce temps.
  if (chargement) {
    return null;
  }

  // Connecté → les onglets ; sinon → l'écran de connexion.
  if (utilisateur) {
    return <OngletsConnecte />;
  }

  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Connexion"
        component={ConnexionScreen}
        // L'écran de connexion se suffit à lui-même, pas besoin de barre.
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
