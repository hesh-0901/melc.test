/**
 * La journée du livreur sur une seule carte.
 *
 * Sert à répondre à une question que la liste ne sait pas traiter : « dans
 * quel ordre y aller ? ». Trois livraisons dans le même quartier et une à
 * l'autre bout de la ville, ça se voit en une seconde sur une carte et jamais
 * dans une liste triée par date.
 *
 * Les épingles se distinguent par la priorité, pas par l'état : sur la carte,
 * la question est « par où commencer », et la réponse commence par les
 * Express (rouges, avec un éclair). Les Standard sont noires.
 *
 * ⚠️ Ce composant NE RÉORDONNE RIEN et ne calcule aucun itinéraire : il montre,
 * le livreur décide. Calculer une tournée optimale demanderait un service de
 * routage payant, et se tromperait de toute façon sur l'état réel des routes.
 */

import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronRight, LocateOff, MapPin, Package, Zap } from 'lucide-react-native';

import { BadgeExpress, BadgeMission } from './Badges';
import { BandeauAlerte } from './BandeauAlerte';
import { Bouton } from './Bouton';
import Carte, { CarteAbsente, type RepereCarte } from './Carte';
import { pointDe } from '../lib/carte';
import { useAutorisationPosition } from '../lib/position';
import { montant, nombre } from '../types/colis';
import type { Mission } from '../types/mission';
import { arrondis, couleurs, espaces, interlignes, textes } from '../theme';

interface Proprietes {
  missions: Mission[];
  onOuvrir: (id: string) => void;
  style?: StyleProp<ViewStyle>;
}

/** Hauteur du bandeau « Position non autorisée », pour décaler le bouton de recentrage. */
const HAUTEUR_BANDEAU = 76;

export default function CarteDesMissions({ missions, onOuvrir, style }: Proprietes) {
  // La carte est à l'écran : c'est le moment où demander la localisation
  // s'explique tout seul. Un refus ne retire que le rond de sa position.
  const { etat: autorisation, redemander } = useAutorisationPosition();

  /**
   * On ne garde que les missions dont l'agent a posé le point.
   *
   * Les autres ne peuvent pas être dessinées — et surtout, il ne faut pas les
   * inventer quelque part : le livreur croirait avoir tout vu.
   */
  const situees = missions
    .map((mission) => ({ mission, point: pointDe(mission) }))
    .filter((entree): entree is { mission: Mission; point: [number, number] } =>
      entree.point !== null,
    );

  const sansPoint = missions.length - situees.length;

  // La première mission est montrée d'office : une carte sans fiche laisse le
  // livreur deviner qu'il faut toucher une épingle.
  const [selection, setSelection] = useState<string | null>(situees[0]?.mission.id ?? null);

  const reperes: RepereCarte[] = situees.map(({ mission, point }) => {
    const express = mission.priorite === 'EXPRESS';
    return {
      id: mission.id,
      point,
      icone: express ? Zap : Package,
      couleur: {
        fond: express ? couleurs.primaire : couleurs.encre,
        texte: couleurs.texteInverse,
      },
      actif: mission.id === selection,
    };
  });

  // Filet : la mission choisie peut disparaître de la carte (terminée pendant
  // qu'on regardait). On retombe alors sur la première.
  const missionChoisie =
    situees.find(({ mission }) => mission.id === selection)?.mission ?? situees[0]?.mission;

  if (situees.length === 0) {
    return (
      <View style={[styles.contenant, style]}>
        <CarteAbsente
          style={styles.absente}
          texte={"Aucune de vos missions n'a de point posé sur la carte. Repassez en liste pour lire les adresses."}
        />
      </View>
    );
  }

  const positionRefusee = autorisation === 'refusee';

  return (
    <View style={[styles.contenant, style]}>
      <Carte
        style={styles.carte}
        reperes={reperes}
        maPosition={autorisation === 'accordee'}
        onReperePresse={setSelection}
        decalageHaut={positionRefusee ? HAUTEUR_BANDEAU : 0}
      />

      {/* En haut : la légende, ou le bandeau qui propose d'autoriser la
          position. Les deux ne tiendraient pas ensemble sur un petit écran. */}
      <View style={styles.haut} pointerEvents="box-none">
        {positionRefusee ? (
          <BandeauAlerte
            ton="neutre"
            icone={LocateOff}
            titre="Position non autorisée"
            texte="La carte ne peut pas vous situer."
            action={{ titre: 'Autoriser', onPress: redemander }}
          />
        ) : (
          <View style={styles.pilules}>
            <View style={styles.legende}>
              <View style={[styles.point, { backgroundColor: couleurs.primaire }]} />
              <Text style={styles.texteLegende}>Express</Text>
              <View style={[styles.point, { backgroundColor: couleurs.encre, marginLeft: espaces.sm }]} />
              <Text style={styles.texteLegende}>Standard</Text>
            </View>
            {sansPoint > 0 && (
              <View style={styles.legende}>
                <Text style={styles.texteLegende}>
                  {sansPoint === 1 ? '1 mission sans point' : `${sansPoint} missions sans point`}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* La fiche de l'épingle choisie, posée sur la carte. */}
      {missionChoisie && (
        <FicheFlottante mission={missionChoisie} onOuvrir={() => onOuvrir(missionChoisie.id)} />
      )}
    </View>
  );
}

function FicheFlottante({ mission, onOuvrir }: { mission: Mission; onOuvrir: () => void }) {
  const aEncaisser = mission.paiementALaLivraison && nombre(mission.montantAEncaisser) > 0;
  const nbColis = `${mission.colis.length} colis`;

  return (
    <View style={styles.fiche}>
      <View style={styles.ficheHaut}>
        <Text style={styles.nom} numberOfLines={1}>
          {mission.client.nom}
        </Text>
        <View style={styles.espace} />
        <BadgeMission mission={mission} />
      </View>

      <View style={styles.ligne}>
        <MapPin size={18} color={couleurs.texteDoux} strokeWidth={2} />
        <Text style={styles.adresse} numberOfLines={1}>
          {mission.adresseLivraison}
        </Text>
      </View>

      <View style={styles.ligne}>
        <BadgeExpress priorite={mission.priorite} />
        <Text style={styles.details} numberOfLines={1}>
          {aEncaisser ? `${nbColis} · ${montant(mission.montantAEncaisser)} à encaisser` : nbColis}
        </Text>
      </View>

      <View style={styles.ficheBouton}>
        <Bouton
          titre="Voir la mission"
          icone={ChevronRight}
          iconeApres
          variante="encre"
          onPress={onOuvrir}
        />
      </View>
    </View>
  );
}

const ombre = {
  elevation: 4,
  shadowColor: couleurs.encre,
  shadowOpacity: 0.12,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 2 },
};

const styles = StyleSheet.create({
  contenant: {
    flex: 1,
  },
  carte: {
    flex: 1,
  },
  absente: {
    margin: espaces.md,
  },
  haut: {
    position: 'absolute',
    top: espaces.md,
    left: espaces.md - 4,
    right: espaces.md - 4,
  },
  pilules: {
    alignItems: 'flex-start',
    gap: espaces.sm,
    // Laisse la place au bouton de recentrage, en haut à droite.
    marginRight: 64,
  },
  legende: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
    height: 36,
    paddingHorizontal: espaces.md,
    borderRadius: 18,
    backgroundColor: couleurs.fond,
    ...ombre,
  },
  point: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  texteLegende: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texte,
  },
  fiche: {
    position: 'absolute',
    left: espaces.md - 4,
    right: espaces.md - 4,
    bottom: espaces.md - 4,
    padding: espaces.md,
    gap: espaces.sm + 2,
    borderRadius: arrondis.carte + 8,
    backgroundColor: couleurs.fond,
    ...ombre,
  },
  ficheHaut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  espace: {
    flex: 1,
  },
  nom: {
    flexShrink: 1,
    fontSize: textes.sousTitre,
    lineHeight: interlignes.sousTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  adresse: {
    flex: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texteDoux,
  },
  details: {
    flex: 1,
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },
  ficheBouton: {
    marginTop: espaces.xs,
  },
});
