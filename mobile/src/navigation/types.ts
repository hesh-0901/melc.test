/**
 * Types de navigation, regroupés ici.
 *
 * Les mettre à part (plutôt que dans les fichiers de navigateurs) évite que les
 * écrans et les navigateurs s'importent mutuellement, et donne un seul endroit
 * où lire « quels écrans existent et quelles données ils attendent ».
 */

import type { NavigatorScreenParams } from '@react-navigation/native';

/** Écrans de l'onglet « Mission » (sa pile interne). */
export type ParamsPileMissions = {
  ListeMissions: undefined;
  DetailMission: { id: string };
  /** Les trois étapes d'arrivée chez le client, puis la clôture. */
  Remise: { id: string };
  /** La conversation avec le bureau au sujet de CETTE livraison. */
  MessagesMission: { id: string };
};

/** Écrans de l'onglet « Messages » (sa pile interne). */
export type ParamsPileMessages = {
  /** La liste des conversations : le fil général, puis les livraisons. */
  Conversations: undefined;
  /** Le fil général avec le bureau, hors de toute livraison. */
  FilGeneral: undefined;
  /** Le fil d'une livraison, ouvert depuis la liste. */
  FilMission: { id: string };
};

/**
 * Onglets de la partie connectée.
 *
 * « Mission » contient une pile : NavigatorScreenParams permet de viser un
 * écran à l'intérieur depuis un autre onglet, par exemple depuis le Scanner :
 *   navigation.navigate('Mission', { screen: 'DetailMission', params: { id } })
 */
export type ParamsOnglets = {
  Mission: NavigatorScreenParams<ParamsPileMissions>;
  Scanner: undefined;
  /** Les conversations avec le bureau. */
  Messages: NavigatorScreenParams<ParamsPileMessages>;
  Profil: undefined;
};
