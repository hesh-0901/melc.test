/**
 * Les trois étapes de la remise, en haut de l'écran : Scanner, Photo,
 * Signature. Le livreur voit d'un coup d'œil où il en est.
 *
 *   faite    — rond vert avec une coche, trait vert vers la suivante
 *   en cours — rond noir avec son numéro
 *   à venir  — rond clair avec son numéro, en gris
 *
 * `position` vaut 3 à la clôture : les trois étapes sont alors derrière lui.
 */

import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { couleurs, espaces, interlignes, textes } from '../theme';

const ETAPES = ['Scanner', 'Photo', 'Signature'];

export function FriseEtapes({ position }: { position: number }) {
  return (
    <View style={styles.frise}>
      {ETAPES.map((libelle, i) => {
        const faite = i < position;
        const active = i === position;
        return (
          <Fragment key={libelle}>
            {i > 0 && <View style={[styles.trait, i <= position && styles.traitFait]} />}
            <View style={styles.etape}>
              <View style={[styles.rond, faite && styles.rondFait, active && styles.rondActif]}>
                {faite ? (
                  <Check size={18} color={couleurs.texteInverse} strokeWidth={3} />
                ) : (
                  <Text style={[styles.numero, active && styles.numeroActif]}>{i + 1}</Text>
                )}
              </View>
              <Text
                style={[
                  styles.libelle,
                  faite && styles.libelleFait,
                  active && styles.libelleActif,
                ]}
              >
                {libelle}
              </Text>
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}

const TAILLE_ROND = 32;

const styles = StyleSheet.create({
  frise: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  etape: {
    alignItems: 'center',
    gap: espaces.xs + 2,
    width: 76,
  },
  // Le trait relie le centre des ronds : il est posé à mi-hauteur d'un rond.
  trait: {
    flex: 1,
    height: 3,
    marginTop: TAILLE_ROND / 2 - 1.5,
    marginHorizontal: -espaces.md,
    borderRadius: 2,
    backgroundColor: couleurs.bordure,
  },
  traitFait: {
    backgroundColor: couleurs.succes,
  },
  rond: {
    width: TAILLE_ROND,
    height: TAILLE_ROND,
    borderRadius: TAILLE_ROND / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: couleurs.carte,
  },
  rondFait: {
    backgroundColor: couleurs.succes,
  },
  rondActif: {
    backgroundColor: couleurs.encre,
  },
  numero: {
    fontSize: textes.petit,
    fontWeight: '700',
    color: couleurs.texteDoux,
  },
  numeroActif: {
    color: couleurs.texteInverse,
  },
  libelle: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
  libelleFait: {
    fontWeight: '700',
    color: couleurs.succesTexte,
  },
  libelleActif: {
    fontWeight: '700',
    color: couleurs.texte,
  },
});
