/**
 * Barre d'onglets du bas, calquée sur la maquette : barre blanche avec un fin
 * trait en haut, et pour chaque onglet une icône surmontant son libellé.
 * L'onglet actif se repère de loin : son icône est posée, en blanc, sur une
 * pilule noire, et son libellé passe en gras.
 *
 * On fournit cette barre à la place de celle par défaut de la librairie
 * (voir OngletsConnecte) ; la librairie continue de gérer la navigation et la
 * mémoire de chaque onglet, on ne s'occupe ici que de l'apparence.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { couleurs, espaces, interlignes, textes } from '../theme';

export default function BarreOnglets({
  state,
  descriptors,
  navigation,
  insets,
}: BottomTabBarProps) {
  // L'écran affiché peut demander à cacher la barre (voir OngletsConnecte).
  const styleDemande = descriptors[state.routes[state.index].key].options.tabBarStyle;
  if (styleDemande && (styleDemande as { display?: string }).display === 'none') {
    return null;
  }

  return (
    // paddingBottom : on laisse la place à la barre de gestes du téléphone.
    <View style={[styles.barre, { paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const actif = state.index === index;
        const { options } = descriptors[route.key];
        // Un onglet peut porter un libellé différent du titre de son en-tête
        // (ex. onglet « Chat » dont l'écran s'intitule « Client »).
        const libelle =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : (options.title ?? route.name);

        function auClic() {
          // On prévient la librairie ; si personne n'annule et qu'on n'est pas
          // déjà sur cet onglet, on y va.
          const evenement = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!actif && !evenement.defaultPrevented) {
            // `as never` : la cible dépend du rôle, on court-circuite le typage.
            navigation.navigate(route.name as never);
          }
        }

        return (
          <Pressable
            key={route.key}
            onPress={auClic}
            style={styles.onglet}
            accessibilityRole="button"
            accessibilityState={actif ? { selected: true } : {}}
          >
            <View style={[styles.pilule, actif && styles.piluleActive]}>
              {options.tabBarIcon?.({
                focused: actif,
                color: actif ? couleurs.texteInverse : couleurs.texteTresDoux,
                size: 24,
              })}
              {/* La pastille des messages en attente. Absente quand il n'y a
                  rien : une pastille à zéro ne dit rien et finirait par être
                  ignorée quand elle compte vraiment. */}
              {typeof options.tabBarBadge === 'number' && options.tabBarBadge > 0 && (
                <View style={styles.pastille}>
                  <Text style={styles.textePastille}>
                    {options.tabBarBadge > 9 ? '9+' : options.tabBarBadge}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.libelle,
                {
                  color: actif ? couleurs.texte : couleurs.texteTresDoux,
                  fontWeight: actif ? '700' : '500',
                },
              ]}
            >
              {libelle}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barre: {
    flexDirection: 'row',
    backgroundColor: couleurs.fond,
    borderTopWidth: 1,
    borderTopColor: couleurs.bordure,
  },
  onglet: {
    flex: 1,
    alignItems: 'center',
    gap: espaces.xs,
    paddingTop: espaces.sm + 1,
    paddingBottom: espaces.md - 4,
  },
  // Le support de l'icône : invisible au repos, pilule noire quand l'onglet
  // est actif. Même taille dans les deux cas, pour que rien ne bouge.
  pilule: {
    width: 56,
    height: 32,
    // La moitié de la hauteur, écrite en clair : une valeur géante (999)
    // n'est pas toujours arrondie correctement par Android.
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    // ⚠️ Un fond TOUJOURS présent, blanc au repos, et pas « aucun fond » :
    // Android ne pose l'arrondi que sur un fond qui existe dès l'affichage.
    // Un onglet qui devient actif plus tard recevait son fond noir sans
    // arrondi, et la pilule apparaissait carrée — sauf sur l'onglet actif au
    // démarrage.
    backgroundColor: couleurs.fond,
  },
  piluleActive: {
    backgroundColor: couleurs.encre,
  },
  libelle: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
  },
  // Rouge de l'action, avec un liseré blanc qui la détache de l'icône.
  // Posée sur le coin haut droit de l'icône (et non de la pilule, plus large).
  pastille: {
    position: 'absolute',
    top: -6,
    right: 6,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 4,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: couleurs.fond,
    backgroundColor: couleurs.primaire,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textePastille: {
    color: couleurs.texteInverse,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '700',
  },
});
