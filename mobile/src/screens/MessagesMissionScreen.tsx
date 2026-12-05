/**
 * La conversation attachée à une livraison.
 *
 * 💡 Pourquoi un fil par mission plutôt qu'une seule conversation : « portail
 * fermé, personne ne répond » ne veut rien dire si l'agent ignore de quelle
 * adresse on parle. Ici le contexte est automatique — il lit le message dans le
 * tiroir de la mission, à côté de l'adresse, des colis et des preuves.
 *
 * L'échange reste aussi attaché à la livraison, ce qui compte le jour où un
 * client conteste ce qui s'est passé devant sa porte.
 *
 * L'en-tête rappelle de quelle livraison on parle (client, adresse, état) :
 * la mission est relue au serveur pour l'afficher, sans bloquer la
 * conversation si elle tarde à arriver.
 *
 * S'ouvre depuis deux endroits : le détail de la mission (onglet Mission) et
 * la liste des conversations (onglet Messages). Les deux lui passent seulement
 * l'identifiant de la mission.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Package } from 'lucide-react-native';

import { BadgeMission } from '../components/Badges';
import { EnteteRetour } from '../components/EnteteRetour';
import FilMessages from '../components/FilMessages';
import { useAuth } from '../contexts/AuthContext';
import { useMessages } from '../contexts/MessagesContext';
import { api } from '../lib/api';
import type { Mission } from '../types/mission';
import { arrondis, couleurs, espaces, interlignes, textes } from '../theme';

export default function MessagesMissionScreen() {
  // Les deux piles (Mission et Bureau) passent la même chose : { id }.
  const params = useRoute().params as { id: string };
  const marges = useSafeAreaInsets();
  const { utilisateur } = useAuth();
  const { nonLus, rafraichir } = useMessages();
  const [mission, setMission] = useState<Mission | null>(null);

  useEffect(() => {
    // Silencieux en cas d'échec : l'en-tête reste simplement plus sobre, la
    // conversation, elle, fonctionne sans.
    api.get<{ data: Mission }>(`/missions/${params.id}`)
      .then((r) => setMission(r.data))
      .catch(() => {});
  }, [params.id]);

  if (!utilisateur) return null;

  return (
    // Ici la barre d'onglets est cachée : c'est à l'écran de laisser la place
    // à la barre de gestes du téléphone sous le champ de saisie.
    <View style={[styles.page, { paddingBottom: marges.bottom }]}>
      <EnteteRetour
        titre={mission?.client.nom ?? 'Messages'}
        sousTitre={mission ? `Mission · ${mission.adresseLivraison}` : undefined}
        droite={mission && <BadgeMission mission={mission} />}
      />

      <View style={styles.bandeau}>
        <Package size={18} color={couleurs.violet} strokeWidth={2} />
        <Text style={styles.texteBandeau}>Messages à propos de cette livraison uniquement.</Text>
      </View>

      <FilMessages
        missionId={params.id}
        livreurId={utilisateur.id}
        nonLusAuDepart={nonLus.missions[params.id] ?? 0}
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
  bandeau: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm + 2,
    marginHorizontal: espaces.md,
    marginBottom: espaces.xs,
    paddingHorizontal: espaces.md - 2,
    paddingVertical: espaces.sm + 2,
    borderRadius: arrondis.champ,
    backgroundColor: couleurs.fondInfo,
  },
  texteBandeau: {
    flex: 1,
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texte,
  },
});
