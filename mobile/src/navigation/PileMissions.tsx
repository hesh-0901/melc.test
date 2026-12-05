/**
 * Navigation interne à l'onglet « Mission » : la liste des missions du livreur,
 * puis le détail de l'une d'elles.
 *
 * La pile est imbriquée DANS l'onglet. La barre du bas ne reste visible que
 * sur la liste : OngletsConnecte la cache sur les autres écrans, qui ont leur
 * propre barre d'action.
 */

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import MissionsScreen from '../screens/MissionsScreen';
import DetailMissionScreen from '../screens/DetailMissionScreen';
import RemiseScreen from '../screens/RemiseScreen';
import MessagesMissionScreen from '../screens/MessagesMissionScreen';
import type { ParamsPileMissions } from './types';

const Pile = createNativeStackNavigator<ParamsPileMissions>();

export default function PileMissions() {
  return (
    <Pile.Navigator
      // Chaque écran dessine son propre en-tête, au plus près de la maquette :
      // aucune barre de titre commune.
      screenOptions={{ headerShown: false }}
    >
      <Pile.Screen
        name="ListeMissions"
        component={MissionsScreen}
        options={{ title: 'Mes missions' }}
      />
      <Pile.Screen
        name="DetailMission"
        component={DetailMissionScreen}
        options={{ title: 'Mission' }}
      />
      <Pile.Screen
        name="Remise"
        component={RemiseScreen}
        options={{ title: 'Remise au client' }}
      />
      <Pile.Screen
        name="MessagesMission"
        component={MessagesMissionScreen}
        options={{ title: 'Messages' }}
      />
    </Pile.Navigator>
  );
}
