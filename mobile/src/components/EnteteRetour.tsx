/**
 * L'en-tête des écrans où l'on est « entré » : un bouton retour rond, un
 * titre, une ligne de contexte, et au besoin un badge à droite.
 *
 * Partagé par les conversations (fil général, fil d'une mission) pour qu'elles
 * se ressemblent au point près.
 */

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';

import { couleurs, espaces, interlignes, textes } from '../theme';

interface Props {
  titre: string;
  sousTitre?: string;
  droite?: ReactNode;
}

export function EnteteRetour({ titre, sousTitre, droite }: Props) {
  const navigation = useNavigation();
  const marges = useSafeAreaInsets();

  return (
    <View style={[styles.entete, { paddingTop: marges.top + espaces.sm }]}>
      <Pressable
        style={styles.boutonRetour}
        onPress={navigation.goBack}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Retour"
      >
        <ArrowLeft size={22} color={couleurs.texte} strokeWidth={2} />
      </Pressable>
      <View style={styles.textes}>
        <Text style={styles.titre} numberOfLines={1}>{titre}</Text>
        {sousTitre ? <Text style={styles.sousTitre} numberOfLines={1}>{sousTitre}</Text> : null}
      </View>
      {droite}
    </View>
  );
}

const styles = StyleSheet.create({
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    paddingHorizontal: espaces.md - 4,
    paddingBottom: espaces.sm,
    backgroundColor: couleurs.fond,
  },
  boutonRetour: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: couleurs.carte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textes: {
    flex: 1,
  },
  titre: {
    fontSize: textes.sousTitre,
    lineHeight: interlignes.sousTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  sousTitre: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
});
