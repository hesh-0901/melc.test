/**
 * Le fil GÉNÉRAL du livreur avec le bureau, ouvert depuis la liste des
 * conversations (onglet Messages).
 *
 * 💡 Ce fil ne concerne aucune livraison en particulier — une panne de moto, un
 * retard, une fin de journée. Ce qui touche une livraison précise se dit dans
 * le fil de cette mission, où l'agent le lit à côté de l'adresse et des colis.
 */

import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EnteteRetour } from '../components/EnteteRetour';
import FilMessages from '../components/FilMessages';
import { useAuth } from '../contexts/AuthContext';
import { useMessages } from '../contexts/MessagesContext';
import { couleurs } from '../theme';

export default function FilGeneralScreen() {
  const { utilisateur } = useAuth();
  const { nonLus, rafraichir } = useMessages();
  const marges = useSafeAreaInsets();

  // Ne peut pas arriver : cet écran n'existe que dans la partie connectée.
  if (!utilisateur) return null;

  return (
    // La barre d'onglets est cachée ici : à l'écran de laisser la place à la
    // barre de gestes du téléphone sous le champ de saisie.
    <View style={[styles.page, { paddingBottom: marges.bottom }]}>
      <EnteteRetour titre="Le bureau" sousTitre="Conversation générale" />

      <FilMessages
        livreurId={utilisateur.id}
        nonLusAuDepart={nonLus.livreurs[utilisateur.id] ?? 0}
        onLu={rafraichir}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },
});
