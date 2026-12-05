/**
 * Le bouton de l'app, en quatre variantes et quatre états.
 *
 * Variantes (une par rôle, jamais mélangées) :
 *   primaire — rouge : LE geste principal de l'écran (« Se connecter »,
 *              « Accepter »). Un seul par écran.
 *   encre    — noir : geste secondaire mais franc (« Réessayer »,
 *              « Se déconnecter »).
 *   clair    — blanc à contour : l'alternative qu'on ne veut pas mettre en
 *              avant (« Refuser »).
 *   danger   — rouge sombre : geste qui enregistre un échec (« Confirmer
 *              l'échec »). Plus sombre que « primaire » pour qu'on ne les
 *              confonde pas.
 *   sortie   — blanc à contour, texte rouge : un geste qui fait sortir sans
 *              rien détruire (« Se déconnecter »).
 *
 * États : normal, appuyé (teinte plus sombre), désactivé (gris), chargement
 * (roue qui tourne, bouton inactif pour éviter le double envoi).
 */

import type { ComponentType } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { couleurs, espaces, hauteurs, textes } from '../theme';

type Variante = 'primaire' | 'encre' | 'clair' | 'danger' | 'sortie';

/** Ce qu'il faut d'une icône Lucide pour l'afficher dans le bouton. */
type Icone = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface Props {
  titre: string;
  onPress: () => void;
  variante?: Variante;
  icone?: Icone;
  desactive?: boolean;
  chargement?: boolean;
  /** Texte affiché à côté de la roue pendant le chargement (ex. « Connexion… »). */
  titreChargement?: string;
  /** Bouton plus petit, pour un bandeau ou une ligne d'actions. */
  compact?: boolean;
  /** L'icône se place après le texte (une flèche « aller vers », par exemple). */
  iconeApres?: boolean;
}

/** Couleurs de chaque variante : fond normal, fond appuyé, texte, contour. */
const TEINTES: Record<Variante, { fond: string; appuye: string; texte: string; contour?: string }> = {
  primaire: { fond: couleurs.primaire, appuye: couleurs.primaireAppuye, texte: couleurs.texteInverse },
  encre:    { fond: couleurs.encre, appuye: couleurs.encreAppuyee, texte: couleurs.texteInverse },
  clair:    { fond: couleurs.fond, appuye: couleurs.carte, texte: couleurs.texte, contour: couleurs.bordure },
  danger:   { fond: couleurs.erreur, appuye: couleurs.erreurAppuyee, texte: couleurs.texteInverse },
  sortie:   { fond: couleurs.fond, appuye: couleurs.erreurDoux, texte: couleurs.erreur, contour: couleurs.bordure },
};

export function Bouton({
  titre,
  onPress,
  variante = 'primaire',
  icone: IconeBouton,
  desactive = false,
  chargement = false,
  titreChargement,
  compact = false,
  iconeApres = false,
}: Props) {
  const teinte = TEINTES[variante];
  const inactif = desactive || chargement;

  // Désactivé : tout passe au gris, quelle que soit la variante. Pendant le
  // chargement, en revanche, le bouton garde sa couleur — il travaille, il
  // n'est pas « interdit ».
  const couleurTexte = desactive ? couleurs.texteInactif : teinte.texte;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactif}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactif, busy: chargement }}
      style={({ pressed }) => [
        styles.bouton,
        compact && styles.compact,
        {
          backgroundColor: desactive ? couleurs.inactif : pressed ? teinte.appuye : teinte.fond,
          borderColor: !desactive && teinte.contour ? teinte.contour : 'transparent',
        },
      ]}
    >
      {chargement ? (
        <View style={styles.contenu}>
          <ActivityIndicator color={couleurTexte} />
          {titreChargement && (
            <Text style={[styles.texte, compact && styles.texteCompact, { color: couleurTexte }]}>
              {titreChargement}
            </Text>
          )}
        </View>
      ) : (
        <View style={[styles.contenu, iconeApres && styles.contenuInverse]}>
          {IconeBouton && <IconeBouton size={compact ? 16 : 20} color={couleurTexte} strokeWidth={2.25} />}
          <Text style={[styles.texte, compact && styles.texteCompact, { color: couleurTexte }]}>
            {titre}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bouton: {
    height: hauteurs.bouton,
    borderRadius: hauteurs.bouton / 2,
    borderWidth: 1,
    paddingHorizontal: espaces.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: {
    height: hauteurs.boutonCompact,
    borderRadius: hauteurs.boutonCompact / 2,
    paddingHorizontal: espaces.md,
  },
  contenu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  contenuInverse: {
    flexDirection: 'row-reverse',
  },
  texte: {
    fontSize: textes.bouton,
    fontWeight: '700',
  },
  texteCompact: {
    fontSize: textes.mini,
  },
});
