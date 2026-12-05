/**
 * L'onglet « Messages » : la liste des conversations du livreur, comme dans une
 * messagerie de téléphone.
 *
 * En haut, toujours, la conversation générale avec le bureau (ce qui ne
 * concerne aucune livraison). Dessous, chaque livraison qui a des messages, de
 * la plus récente à la plus ancienne. Pour chacune : le dernier message, son
 * heure, et une pastille rouge s'il y a du non lu.
 *
 * On touche une ligne pour ouvrir le fil. Rien n'est marqué comme lu tant que
 * le livreur n'a pas ouvert la conversation.
 *
 * La liste se met à jour toute seule : à chaque retour sur l'onglet, et dès
 * qu'un message arrive en temps réel (le compteur de non-lus change).
 */

import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Building2, Package, WifiOff } from 'lucide-react-native';

import { BadgeMission } from '../components/Badges';
import { BandeauAlerte } from '../components/BandeauAlerte';
import { useMessages } from '../contexts/MessagesContext';
import { api } from '../lib/api';
import { heure, jourLisible, memeJour } from '../lib/dates';
import type { StatutMission } from '../types/mission';
import type { ParamsPileMessages } from '../navigation/types';
import { couleurs, espaces, interlignes, textes } from '../theme';

/** Ce que renvoie GET /messages/conversations. */
interface Conversation {
  missionId: string | null;
  mission?: { client: string; adresse: string; statut: StatutMission; certifieeLe: string | null };
  dernierMessage: { texte: string; duLivreur: boolean; auteur: string; creeLe: string } | null;
  nonLus: number;
}

export default function ConversationsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamsPileMessages>>();
  const marges = useSafeAreaInsets();
  const { nonLus } = useMessages();

  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [horsLigne, setHorsLigne] = useState(false);
  const [rafraichit, setRafraichit] = useState(false);

  const charger = useCallback(async () => {
    try {
      const r = await api.get<{ data: Conversation[] }>('/messages/conversations');
      setConversations(r.data);
      setHorsLigne(false);
    } catch {
      setHorsLigne(true);
    } finally {
      setRafraichit(false);
    }
  }, []);

  // À chaque retour sur l'onglet : un message envoyé depuis un fil doit
  // remonter en tête de liste avec son aperçu.
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  // Un message du bureau arrive (le compteur bouge) : la liste suit, sans
  // que le livreur ait rien à faire.
  useEffect(() => { charger(); }, [nonLus.total, charger]);

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.contenu, { paddingTop: marges.top + espaces.lg }]}
      refreshControl={
        <RefreshControl
          refreshing={rafraichit}
          onRefresh={() => { setRafraichit(true); charger(); }}
          colors={[couleurs.primaire]}
        />
      }
    >
      <Text style={styles.titre}>Messages</Text>
      <Text style={styles.sousTitre}>Vos conversations avec le bureau.</Text>

      {horsLigne && (
        <BandeauAlerte
          icone={WifiOff}
          titre="Serveur injoignable"
          texte="La liste se mettra à jour au retour du réseau."
        />
      )}

      {conversations === null && !horsLigne ? (
        <LignesSquelette />
      ) : (
        <View>
          {(conversations ?? []).map((c) => (
            <LigneConversation
              key={c.missionId ?? 'general'}
              conversation={c}
              onPress={() =>
                c.missionId
                  ? navigation.navigate('FilMission', { id: c.missionId })
                  : navigation.navigate('FilGeneral')
              }
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function LigneConversation({ conversation: c, onPress }: { conversation: Conversation; onPress: () => void }) {
  const general = c.missionId === null;
  const message = c.dernierMessage;
  const nonLu = c.nonLus > 0;

  const apercu = message
    ? `${message.duLivreur ? 'Vous' : message.auteur} : ${message.texte}`
    : 'Écrivez au bureau pour tout ce qui ne concerne pas une livraison.';

  // L'heure si c'est aujourd'hui, sinon « Hier » ou la date.
  const quand = message
    ? memeJour(message.creeLe, new Date().toISOString()) ? heure(message.creeLe) : jourLisible(message.creeLe)
    : '';

  return (
    <Pressable
      style={({ pressed }) => [styles.ligne, pressed && styles.ligneAppuyee]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={[styles.avatar, general ? styles.avatarGeneral : styles.avatarMission]}>
        {general ? (
          <Building2 size={22} color={couleurs.texteInverse} strokeWidth={2} />
        ) : (
          <Package size={22} color={couleurs.texte} strokeWidth={2} />
        )}
      </View>

      <View style={styles.centre}>
        <View style={styles.ligneHaut}>
          <Text style={styles.nom} numberOfLines={1}>
            {general ? 'Bureau — général' : c.mission?.client}
          </Text>
          <Text style={[styles.quand, nonLu && styles.quandNonLu]}>{quand}</Text>
        </View>

        {!general && c.mission && (
          <View style={styles.ligneMission}>
            <Text style={styles.adresse} numberOfLines={1}>{c.mission.adresse}</Text>
            <BadgeMission mission={{ statut: c.mission.statut, certifieeLe: c.mission.certifieeLe }} />
          </View>
        )}

        <View style={styles.ligneBas}>
          <Text style={[styles.apercu, nonLu && styles.apercuNonLu]} numberOfLines={1}>
            {apercu}
          </Text>
          {nonLu && (
            <View style={styles.pastille}>
              <Text style={styles.textePastille}>{c.nonLus > 9 ? '9+' : c.nonLus}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

function LignesSquelette() {
  return (
    <View>
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.ligne}>
          <View style={[styles.avatar, styles.squelette]} />
          <View style={[styles.centre, { gap: espaces.sm }]}>
            <View style={[styles.barre, { width: '55%' }]} />
            <View style={[styles.barre, { width: '85%' }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },
  contenu: {
    paddingHorizontal: espaces.md,
    paddingBottom: espaces.lg,
    gap: espaces.md,
  },
  titre: {
    fontSize: textes.grandTitre,
    lineHeight: interlignes.grandTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  sousTitre: {
    marginTop: -espaces.md + 2,
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },

  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    paddingVertical: espaces.md - 4,
    borderBottomWidth: 1,
    borderBottomColor: couleurs.bordure,
  },
  ligneAppuyee: {
    backgroundColor: couleurs.carte,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGeneral: {
    backgroundColor: couleurs.encre,
  },
  avatarMission: {
    backgroundColor: couleurs.carte,
  },
  centre: {
    flex: 1,
    gap: 2,
  },
  ligneHaut: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: espaces.sm,
  },
  nom: {
    flex: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.texte,
  },
  quand: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
  quandNonLu: {
    fontWeight: '700',
    color: couleurs.primaire,
  },
  ligneMission: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  adresse: {
    flex: 1,
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
  ligneBas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  apercu: {
    flex: 1,
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },
  apercuNonLu: {
    fontWeight: '700',
    color: couleurs.texte,
  },
  pastille: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: couleurs.primaire,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textePastille: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '700',
    color: couleurs.texteInverse,
  },
  squelette: {
    backgroundColor: couleurs.squelette,
  },
  barre: {
    height: 14,
    borderRadius: 7,
    backgroundColor: couleurs.squelette,
  },
});
