/**
 * Point d'entrée de l'app.
 *
 * On empile quatre enveloppes, de la plus extérieure à la plus intérieure :
 *   KeyboardProvider — suit le clavier image par image, pour que les écrans
 *                      remontent avec lui de façon fluide (voir
 *                      components/EcranAvecClavier)
 *   SafeAreaProvider — évite que le contenu passe sous l'encoche et la barre
 *                      de gestes du téléphone
 *   FournisseurAuth  — rend la session (qui est connecté) accessible partout
 *   NavigationContainer — fait fonctionner la navigation
 *
 * L'ordre compte : RootNavigator a besoin de la session pour choisir quoi
 * afficher, donc FournisseurAuth doit l'englober.
 */

import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { FournisseurAuth } from './src/contexts/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
  return (
    <KeyboardProvider>
      <SafeAreaProvider>
        <FournisseurAuth>
          <NavigationContainer>
            <RootNavigator />
            <StatusBar style="dark" />
          </NavigationContainer>
        </FournisseurAuth>
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}
