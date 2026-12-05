/**
 * Enveloppe un écran qui contient un champ de saisie : quand le clavier sort,
 * le contenu remonte au lieu de se faire recouvrir.
 *
 * 💡 Pourquoi ce composant existe : depuis Expo 54, l'app est « edge-to-edge »
 * (le contenu passe sous les barres système). Dans ce mode, Android ne réduit
 * plus lui-même la fenêtre à l'ouverture du clavier — c'est à l'app de faire de
 * la place.
 *
 * 💡 Pourquoi react-native-keyboard-controller et pas le KeyboardAvoidingView
 * de React Native : celui de React Native attend que le clavier soit
 * entièrement sorti, puis déplace l'écran d'un coup — ça saute. Celui-ci suit
 * le clavier image par image, et l'écran glisse avec lui. Même usage, même
 * propriétés : on n'a eu qu'à changer l'import. (Il demande le
 * KeyboardProvider posé dans App.tsx.)
 *
 * Pour un écran qui DÉFILE (formulaire long), préférer KeyboardAwareScrollView
 * de la même bibliothèque : il fait en plus défiler jusqu'au champ touché.
 * Voir ConnexionScreen.
 *
 * Un seul endroit à modifier si la règle change un jour, plutôt qu'un par écran.
 */

import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

interface Props {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function EcranAvecClavier({ style, children }: Props) {
  return (
    // « padding » : on ajoute en bas une marge de la hauteur du clavier, et le
    // contenu se réorganise dans l'espace restant.
    <KeyboardAvoidingView style={[styles.page, style]} behavior="padding">
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
