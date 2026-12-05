/**
 * Navigation interne à l'onglet « Messages » : la liste des conversations, puis
 * le fil choisi — le fil général, ou celui d'une livraison.
 *
 * La barre d'onglets ne reste visible que sur la liste : dans un fil, le champ
 * de saisie occupe le bas de l'écran (voir OngletsConnecte).
 */

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ConversationsScreen from '../screens/ConversationsScreen';
import FilGeneralScreen from '../screens/FilGeneralScreen';
import MessagesMissionScreen from '../screens/MessagesMissionScreen';
import type { ParamsPileMessages } from './types';

const Pile = createNativeStackNavigator<ParamsPileMessages>();

export default function PileMessages() {
  return (
    // Chaque écran dessine son propre en-tête.
    <Pile.Navigator screenOptions={{ headerShown: false }}>
      <Pile.Screen name="Conversations" component={ConversationsScreen} />
      <Pile.Screen name="FilGeneral" component={FilGeneralScreen} />
      <Pile.Screen name="FilMission" component={MessagesMissionScreen} />
    </Pile.Navigator>
  );
}
