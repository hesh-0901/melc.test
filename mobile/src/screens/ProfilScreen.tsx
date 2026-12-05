/**
 * Onglet Profil : qui est connecté, et le bouton pour se déconnecter.
 *
 * De haut en bas : le titre, un rond noir avec les initiales, le nom et le
 * rôle, une carte d'informations, puis « Se déconnecter ».
 */

import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogOut } from 'lucide-react-native';

import { Bouton } from '../components/Bouton';
import { useAuth } from '../contexts/AuthContext';
import { LIBELLES_ROLE } from '../types/utilisateur';
import { arrondis, couleurs, espaces, interlignes, textes } from '../theme';

/**
 * « Glodie Lukose » → « GL », « Jean-Pierre Mwamba Kalenga » → « JM ».
 * Les deux premiers mots suffisent ; un nom d'un seul mot donne une lettre.
 */
function initiales(nom: string): string {
  return nom
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join('');
}

export default function ProfilScreen() {
  const { utilisateur, seDeconnecter } = useAuth();
  const marges = useSafeAreaInsets();

  // Ne peut pas arriver : cet écran n'est affiché que si quelqu'un est
  // connecté. Le test rassure TypeScript.
  if (!utilisateur) return null;

  const role = LIBELLES_ROLE[utilisateur.role];

  return (
    <View style={[styles.page, { paddingTop: marges.top + espaces.lg }]}>
      <Text style={styles.titre}>Profil</Text>

      <View style={styles.identite}>
        <View style={styles.avatar}>
          <Text style={styles.initiales}>{initiales(utilisateur.nom)}</Text>
        </View>
        <Text style={styles.nom}>{utilisateur.nom}</Text>
        <Text style={styles.role}>{role}</Text>
      </View>

      {/*
        Carte d'infos. Tant que l'app est mono-entreprise, « MELC Express »
        est constant. Quand le serveur renverra l'entreprise (et la ville) de
        l'utilisateur, on ajoutera les lignes ici à partir de `utilisateur`.
      */}
      <View style={styles.carte}>
        <Ligne libelle="Rôle" valeur={role} />
        <View style={styles.separateur} />
        <Ligne libelle="Entreprise" valeur="MELC Express" />
      </View>

      <Bouton titre="Se déconnecter" icone={LogOut} variante="sortie" onPress={seDeconnecter} />
    </View>
  );
}

function Ligne({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View style={styles.ligne}>
      <Text style={styles.ligneLibelle}>{libelle}</Text>
      <Text style={styles.ligneValeur}>{valeur}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: couleurs.fond,
    paddingHorizontal: espaces.md,
    gap: espaces.lg,
  },
  titre: {
    fontSize: textes.grandTitre,
    lineHeight: interlignes.grandTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  identite: {
    alignItems: 'center',
    gap: 2,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: couleurs.encre,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espaces.md - 4,
  },
  initiales: {
    fontSize: textes.grandTitre,
    fontWeight: '700',
    color: couleurs.texteInverse,
  },
  nom: {
    fontSize: textes.titre,
    lineHeight: interlignes.titre,
    fontWeight: '700',
    color: couleurs.texte,
    textAlign: 'center',
  },
  role: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },
  carte: {
    paddingHorizontal: espaces.md,
    borderRadius: arrondis.carte,
    backgroundColor: couleurs.carte,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaces.md,
    paddingVertical: espaces.md - 2,
  },
  separateur: {
    height: 1,
    backgroundColor: couleurs.bordure,
  },
  ligneLibelle: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texteDoux,
  },
  ligneValeur: {
    flexShrink: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.texte,
    textAlign: 'right',
  },
});
