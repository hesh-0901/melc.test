/**
 * Un bandeau qui signale un problème sans bloquer l'écran : « Serveur
 * injoignable », « Position non autorisée »…
 *
 * Deux tons :
 *   erreur — fond rouge pâle : quelque chose a échoué
 *   neutre — fond blanc avec une ombre légère : une autorisation manque, rien
 *            n'est cassé
 *
 * Le bouton à droite (« Réessayer », « Autoriser ») est facultatif.
 */

import type { ComponentType } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Bouton } from './Bouton';
import { arrondis, couleurs, espaces, interlignes, textes } from '../theme';

type Icone = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface Props {
  icone: Icone;
  titre: string;
  texte?: string;
  ton?: 'erreur' | 'neutre';
  action?: { titre: string; onPress: () => void; icone?: Icone };
}

export function BandeauAlerte({ icone: IconeBandeau, titre, texte, ton = 'erreur', action }: Props) {
  return (
    <View
      style={[styles.bandeau, ton === 'erreur' ? styles.erreur : styles.neutre]}
      accessibilityRole="alert"
    >
      <IconeBandeau
        size={22}
        color={ton === 'erreur' ? couleurs.erreur : couleurs.texte}
        strokeWidth={2}
      />
      <View style={styles.textes}>
        <Text style={styles.titre}>{titre}</Text>
        {texte && <Text style={styles.texte}>{texte}</Text>}
      </View>
      {action && (
        <Bouton
          titre={action.titre}
          onPress={action.onPress}
          icone={action.icone}
          variante="encre"
          compact
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bandeau: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md,
    borderRadius: arrondis.champ,
    paddingVertical: espaces.md - 2,
    paddingHorizontal: espaces.md,
  },
  erreur: {
    backgroundColor: couleurs.erreurDoux,
  },
  neutre: {
    backgroundColor: couleurs.fond,
    // Ombre légère : le bandeau se détache du fond sans contour appuyé.
    elevation: 3,
    shadowColor: couleurs.encre,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  textes: {
    flex: 1,
    gap: 2,
  },
  titre: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    fontWeight: '700',
    color: couleurs.texte,
  },
  texte: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
});
