/**
 * Une feuille qui monte du bas de l'écran pour demander un motif : pourquoi
 * le livreur refuse une mission, pourquoi une livraison a échoué.
 *
 * Des motifs tout prêts, cochés d'un doigt — le livreur est souvent pressé,
 * parfois au guidon. « Autre motif » ouvre un champ libre pour le reste.
 *
 * Le bouton de confirmation reste inactif tant qu'aucun motif n'est choisi
 * (ou que le champ libre est vide) : le bureau doit toujours savoir pourquoi.
 */

import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from './Bouton';
import { arrondis, couleurs, espaces, hauteurs, interlignes, textes } from '../theme';

/** Valeur interne du choix « Autre motif ». */
const AUTRE = '__autre__';

interface Props {
  visible: boolean;
  titre: string;
  sousTitre: string;
  motifs: string[];
  titreConfirmer: string;
  /** Pendant l'envoi au serveur : bouton en chargement, feuille bloquée. */
  envoi?: boolean;
  onConfirmer: (motif: string) => void;
  onAnnuler: () => void;
}

export function FeuilleMotif({
  visible,
  titre,
  sousTitre,
  motifs,
  titreConfirmer,
  envoi = false,
  onConfirmer,
  onAnnuler,
}: Props) {
  const marges = useSafeAreaInsets();
  const [choix, setChoix] = useState<string | null>(null);
  const [autre, setAutre] = useState('');

  const motif = choix === AUTRE ? autre.trim() : choix;

  // Chaque ouverture repart d'une feuille vierge : un motif coché la fois
  // précédente ne doit pas se confirmer par mégarde.
  useEffect(() => {
    if (visible) {
      setChoix(null);
      setAutre('');
    }
  }, [visible]);

  function fermer() {
    if (envoi) return;
    onAnnuler();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={fermer} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.fond}>
        {/* Toucher l'écran assombri, au-dessus, referme la feuille. */}
        <Pressable style={styles.voile} onPress={fermer} accessibilityLabel="Fermer" />

        <View style={[styles.feuille, { paddingBottom: marges.bottom + espaces.md }]}>
          <View style={styles.poignee} />

          <Text style={styles.titre}>{titre}</Text>
          <Text style={styles.sousTitre}>{sousTitre}</Text>

          <View style={styles.liste}>
            {[...motifs, AUTRE].map((valeur) => {
              const actif = choix === valeur;
              return (
                <Pressable
                  key={valeur}
                  style={[styles.option, actif && styles.optionActive]}
                  onPress={() => setChoix(valeur)}
                  disabled={envoi}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: actif }}
                >
                  <View style={[styles.radio, actif && styles.radioActif]}>
                    {actif && <View style={styles.radioPoint} />}
                  </View>
                  <Text style={[styles.texteOption, actif && styles.texteOptionActif]}>
                    {valeur === AUTRE ? 'Autre motif' : valeur}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {choix === AUTRE && (
            <TextInput
              style={styles.champ}
              value={autre}
              onChangeText={setAutre}
              placeholder="Précisez en quelques mots"
              placeholderTextColor={couleurs.texteTresDoux}
              autoFocus
              multiline
              maxLength={500}
              editable={!envoi}
            />
          )}

          <View style={styles.boutons}>
            <View style={styles.boutonAnnuler}>
              <Bouton titre="Annuler" variante="clair" onPress={fermer} desactive={envoi} />
            </View>
            <View style={styles.boutonConfirmer}>
              <Bouton
                titre={titreConfirmer}
                variante="danger"
                onPress={() => motif && onConfirmer(motif)}
                desactive={!motif}
                chargement={envoi}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fond: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  voile: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 15, 16, 0.45)',
  },
  feuille: {
    backgroundColor: couleurs.fond,
    borderTopLeftRadius: arrondis.carte + 8,
    borderTopRightRadius: arrondis.carte + 8,
    paddingHorizontal: espaces.md,
    paddingTop: espaces.sm + 2,
  },
  poignee: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: couleurs.inactif,
    marginBottom: espaces.md,
  },
  titre: {
    fontSize: textes.titre,
    lineHeight: interlignes.titre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  sousTitre: {
    marginTop: espaces.xs,
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },
  liste: {
    marginTop: espaces.md,
    gap: espaces.xs,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    minHeight: hauteurs.champ - 4,
    paddingHorizontal: espaces.md - 4,
    borderRadius: arrondis.champ,
  },
  optionActive: {
    backgroundColor: couleurs.carte,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: couleurs.texteTresDoux,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActif: {
    borderColor: couleurs.encre,
  },
  radioPoint: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: couleurs.encre,
  },
  texteOption: {
    flex: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texte,
  },
  texteOptionActif: {
    fontWeight: '700',
  },
  champ: {
    marginTop: espaces.sm,
    minHeight: 80,
    padding: espaces.md - 4,
    borderRadius: arrondis.champ,
    borderWidth: 1.5,
    borderColor: couleurs.encre,
    backgroundColor: couleurs.carte,
    fontSize: textes.corps,
    color: couleurs.texte,
    textAlignVertical: 'top',
  },
  boutons: {
    flexDirection: 'row',
    gap: espaces.md - 4,
    marginTop: espaces.lg,
  },
  boutonAnnuler: {
    flex: 1,
  },
  boutonConfirmer: {
    flex: 1.6,
  },
});
