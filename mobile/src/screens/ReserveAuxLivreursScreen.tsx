/**
 * Ce que voit un agent ou un administrateur qui ouvre l'application mobile.
 *
 * 💡 Pourquoi cet écran plutôt que de le laisser entrer : l'application est
 * l'outil du terrain, construite autour des missions d'un livreur. Un agent n'a
 * aucune mission, et le serveur lui refuserait de toute façon les écrans qu'il
 * chercherait ici. Il verrait donc une suite d'écrans vides sans comprendre
 * pourquoi. Autant le dire clairement et l'orienter vers le back-office, où il
 * a un grand écran et toutes ses fonctions.
 *
 * Le bouton de déconnexion est indispensable : sans lui, quelqu'un qui se
 * trompe de compte resterait enfermé sur cet écran.
 */

import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogOut, ShieldX } from 'lucide-react-native';

import { Bouton } from '../components/Bouton';
import { LogoMelc } from '../components/LogoMelc';
import { useAuth } from '../contexts/AuthContext';
import { couleurs, espaces, interlignes, textes } from '../theme';

export default function ReserveAuxLivreursScreen() {
  const { utilisateur, seDeconnecter } = useAuth();
  const marges = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.page,
        { paddingTop: marges.top + 72, paddingBottom: marges.bottom + espaces.lg },
      ]}
    >
      <View style={styles.logo}>
        <LogoMelc largeur={136} />
      </View>

      {/* Le message est centré verticalement dans l'espace libre. */}
      <View style={styles.milieu}>
        <View style={styles.pastilleIcone}>
          <ShieldX size={34} color={couleurs.primaire} strokeWidth={2} />
        </View>

        <Text style={styles.titre}>Application réservée aux livreurs</Text>

        <Text style={styles.texte}>
          Le compte{' '}
          {utilisateur && <Text style={styles.nom}>{utilisateur.nom}</Text>}
          {utilisateur ? ' ' : ''}est un compte du bureau. Cette application sert
          uniquement aux livreurs.
        </Text>
        <Text style={styles.texte}>Pour votre travail, utilisez le back-office web.</Text>
      </View>

      <Bouton titre="Se déconnecter" icone={LogOut} variante="encre" onPress={seDeconnecter} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: couleurs.fond,
    paddingHorizontal: espaces.lg,
  },
  logo: {
    marginLeft: -5,
  },
  milieu: {
    flex: 1,
    justifyContent: 'center',
    gap: espaces.md,
  },
  pastilleIcone: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: couleurs.primaireDoux,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espaces.sm,
  },
  titre: {
    fontSize: textes.grandTitre,
    lineHeight: interlignes.grandTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  texte: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texteDoux,
  },
  nom: {
    fontWeight: '700',
    color: couleurs.texte,
  },
});
