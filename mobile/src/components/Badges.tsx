/**
 * Les badges d'une mission : son état, et la bulle à éclair des Express.
 *
 * Réunis ici parce qu'ils apparaissent sur plusieurs écrans (liste, carte,
 * détail) et doivent y être strictement identiques — un livreur reconnaît un
 * état à sa couleur avant de lire le mot.
 */

import { StyleSheet, Text, View } from 'react-native';
import { Zap } from 'lucide-react-native';

import type { Priorite } from '../types/colis';
import { LIBELLES_MISSION, type Mission } from '../types/mission';
import { badgesMission, couleurs, espaces, interlignes, textes } from '../theme';

/**
 * L'état affiché d'une mission.
 *
 * « Certifiée » n'existe pas côté serveur : c'est une mission LIVREE que le
 * bureau a vérifiée. On la distingue quand même, pour que le livreur sache
 * que l'affaire est close.
 */
export function etatAffiche(mission: Pick<Mission, 'statut' | 'certifieeLe'>) {
  if (mission.statut === 'LIVREE' && mission.certifieeLe) {
    return { libelle: 'Certifiée', couleurs: badgesMission.CERTIFIEE };
  }
  return { libelle: LIBELLES_MISSION[mission.statut], couleurs: badgesMission[mission.statut] };
}

export function BadgeMission({ mission }: { mission: Pick<Mission, 'statut' | 'certifieeLe'> }) {
  const { libelle, couleurs: teinte } = etatAffiche(mission);

  return (
    <View style={[styles.badge, { backgroundColor: teinte.fond }]}>
      <Text style={[styles.texte, { color: teinte.texte }]} numberOfLines={1}>
        {libelle}
      </Text>
    </View>
  );
}

/**
 * Une mission Express se signale par une bulle noire avec un éclair blanc,
 * sans texte — le même éclair que son épingle sur la carte. Une Standard n'a
 * aucun signe : c'est le cas courant, il n'a pas à attirer l'œil.
 */
export function BadgeExpress({ priorite }: { priorite: Priorite }) {
  if (priorite !== 'EXPRESS') return null;

  return (
    <View style={[styles.badge, styles.bulleExpress]} accessible accessibilityLabel="Express">
      <Zap size={16} color={couleurs.texteInverse} fill={couleurs.texteInverse} strokeWidth={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    height: 26,
    justifyContent: 'center',
    paddingHorizontal: espaces.md - 4,
    borderRadius: 13,
  },
  bulleExpress: {
    backgroundColor: couleurs.encre,
  },
  texte: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '500',
  },
});
