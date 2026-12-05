/**
 * Un champ de saisie avec son libellé au-dessus et, au besoin, son message
 * d'erreur en dessous.
 *
 * États visibles :
 *   normal    — fond gris clair, sans contour
 *   actif     — contour noir quand le curseur est dedans
 *   erreur    — contour rouge sombre (+ message si on en donne un)
 *   désactivé — texte grisé, saisie impossible
 *
 * `action` accueille un petit bouton à droite, dans le champ (l'œil du mot de
 * passe, le « $ » d'un montant…).
 *
 * Toutes les autres propriétés d'un TextInput (clavier, majuscules…) sont
 * transmises telles quelles.
 */

import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { CircleAlert } from 'lucide-react-native';

import { arrondis, couleurs, espaces, hauteurs, interlignes, textes } from '../theme';

interface Props extends TextInputProps {
  libelle: string;
  /** true : contour rouge seul. Un texte : contour rouge + ce message dessous. */
  erreur?: boolean | string;
  action?: ReactNode;
}

export function ChampSaisie({ libelle, erreur, action, editable = true, onFocus, onBlur, style, ...reste }: Props) {
  const [actif, setActif] = useState(false);

  const couleurContour = erreur ? couleurs.erreur : actif ? couleurs.encre : 'transparent';

  return (
    <View style={styles.bloc}>
      <Text style={styles.libelle}>{libelle}</Text>

      <View style={[styles.champ, { borderColor: couleurContour }]}>
        <TextInput
          {...reste}
          editable={editable}
          style={[styles.saisie, !editable && styles.saisieInactive, style]}
          placeholderTextColor={couleurs.texteTresDoux}
          onFocus={(e) => {
            setActif(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setActif(false);
            onBlur?.(e);
          }}
        />
        {action}
      </View>

      {typeof erreur === 'string' && (
        <View style={styles.erreur} accessibilityLiveRegion="polite">
          <CircleAlert size={16} color={couleurs.erreur} strokeWidth={2.25} />
          <Text style={styles.texteErreur}>{erreur}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    gap: espaces.sm,
  },
  libelle: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '500',
    color: couleurs.texteDoux,
  },
  champ: {
    height: hauteurs.champ,
    borderRadius: arrondis.champ,
    // Contour toujours présent, transparent au repos : sinon le texte
    // sauterait d'un pixel à chaque fois que le champ devient actif.
    borderWidth: 1.5,
    backgroundColor: couleurs.carte,
    paddingHorizontal: espaces.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  saisie: {
    flex: 1,
    height: '100%',
    fontSize: textes.corps,
    color: couleurs.texte,
  },
  saisieInactive: {
    color: couleurs.texteTresDoux,
  },
  erreur: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.xs + 2,
  },
  texteErreur: {
    flex: 1,
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '500',
    color: couleurs.erreur,
  },
});
