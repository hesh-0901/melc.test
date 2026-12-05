/**
 * Ce qu'un écran affiche quand il n'a rien à montrer : liste vide, serveur
 * injoignable, mission introuvable…
 *
 * Toujours la même construction — une icône dans un rond, un titre, une
 * phrase qui dit quoi faire, et un bouton pour le faire — afin que le livreur
 * apprenne une fois pour toutes à lire ces écrans.
 *
 * Deux tons :
 *   neutre — rond gris : rien n'est cassé (« Aucune mission pour l'instant »)
 *   erreur — rond rouge pâle : quelque chose a échoué (« Serveur injoignable »)
 */

import type { ComponentType } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Bouton } from './Bouton';
import { couleurs, espaces, interlignes, textes } from '../theme';

type Icone = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface Props {
  icone: Icone;
  titre: string;
  texte: string;
  ton?: 'neutre' | 'erreur';
  action?: { titre: string; onPress: () => void; icone?: Icone };
}

export function EtatEcran({ icone: IconeEtat, titre, texte, ton = 'neutre', action }: Props) {
  const erreur = ton === 'erreur';

  return (
    <View style={styles.bloc}>
      <View style={[styles.rond, { backgroundColor: erreur ? couleurs.primaireDoux : couleurs.carte }]}>
        <IconeEtat size={34} color={erreur ? couleurs.erreur : couleurs.texte} strokeWidth={1.75} />
      </View>

      <Text style={styles.titre}>{titre}</Text>
      <Text style={styles.texte}>{texte}</Text>

      {action && (
        <View style={styles.action}>
          {/* Une erreur appelle un geste franc (bouton noir) ; une liste vide,
              un simple coup d'œil (bouton clair). */}
          <Bouton
            titre={action.titre}
            icone={action.icone}
            onPress={action.onPress}
            variante={erreur ? 'encre' : 'clair'}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    alignItems: 'center',
    paddingHorizontal: espaces.lg,
    paddingVertical: espaces.xl,
  },
  rond: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espaces.lg,
  },
  titre: {
    fontSize: textes.sousTitre,
    lineHeight: interlignes.sousTitre,
    fontWeight: '700',
    color: couleurs.texte,
    textAlign: 'center',
  },
  texte: {
    marginTop: espaces.sm,
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
    textAlign: 'center',
  },
  action: {
    marginTop: espaces.lg,
  },
});
