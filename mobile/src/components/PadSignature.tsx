/**
 * Le cadre où le client signe du doigt.
 *
 * 💡 Pourquoi un tracé plutôt qu'une image : une capture d'écran de la
 * signature pèserait plusieurs centaines de kilo-octets, à envoyer depuis le
 * pas de la porte du client sur une connexion mobile. Le tracé — la suite des
 * points parcourus par le doigt — pèse quelques kilo-octets, part en un
 * instant, et se redessine net à n'importe quelle taille sur le reçu ou au
 * back-office.
 *
 * Les coordonnées sont ramenées à un repère fixe de 1000 × 500 avant l'envoi.
 * Sans cette normalisation, une signature faite sur un grand téléphone
 * s'afficherait à une échelle différente d'une signature faite sur un petit,
 * et le back-office n'aurait aucun moyen de savoir laquelle est laquelle.
 */

import { useReducer, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Eraser } from 'lucide-react-native';

import { arrondis, couleurs, espaces, interlignes, textes } from '../theme';

/** Le repère fixe dans lequel toutes les signatures sont enregistrées. */
export const LARGEUR_SIGNATURE = 1000;
export const HAUTEUR_SIGNATURE = 500;

/**
 * Distance minimale entre deux points retenus, dans le repère fixe.
 *
 * Le doigt produit des dizaines de points par seconde, dont beaucoup à un
 * cheveu l'un de l'autre. Les ignorer allège le tracé sans que l'œil voie la
 * différence — et évite de redessiner l'écran pour un déplacement invisible.
 */
const PAS_MINIMAL = 6;

interface Props {
  /** Appelé à chaque changement : le tracé complet, ou null si le cadre est vide. */
  onChanger: (trace: string | null) => void;
}

export default function PadSignature({ onChanger }: Props) {
  // Les traits terminés, plus celui en cours. Un trait = un passage du doigt :
  // une signature en compte souvent plusieurs (le point sur le i, un paraphe).
  const [traits, setTraits] = useState<string[]>([]);
  const traitEnCours = useRef('');
  const dernierPoint = useRef<{ x: number; y: number } | null>(null);

  // Le tracé en cours vit dans une référence et non dans un état : le
  // PanResponder n'est construit qu'une fois et ne verrait jamais les valeurs
  // suivantes d'un état. Ce compteur sert uniquement à redessiner.
  const [, redessiner] = useReducer((n: number) => n + 1, 0);

  // Taille réelle du cadre à l'écran, pour convertir vers le repère fixe.
  const taille = useRef({ largeur: 1, hauteur: 1 });

  function mesurer(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    taille.current = { largeur: width || 1, hauteur: height || 1 };
  }

  /** Convertit un point de l'écran vers le repère fixe. */
  function versRepere(x: number, y: number) {
    return {
      x: Math.round((x / taille.current.largeur) * LARGEUR_SIGNATURE),
      y: Math.round((y / taille.current.hauteur) * HAUTEUR_SIGNATURE),
    };
  }

  function publier(tousLesTraits: string[]) {
    const trace = tousLesTraits.filter(Boolean).join(' ');
    onChanger(trace.length > 0 ? trace : null);
  }

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: (e) => {
        const p = versRepere(e.nativeEvent.locationX, e.nativeEvent.locationY);
        traitEnCours.current = `M${p.x},${p.y}`;
        dernierPoint.current = p;
        redessiner();
      },

      onPanResponderMove: (e) => {
        const p = versRepere(e.nativeEvent.locationX, e.nativeEvent.locationY);
        const precedent = dernierPoint.current;

        if (precedent) {
          const distance = Math.hypot(p.x - precedent.x, p.y - precedent.y);
          if (distance < PAS_MINIMAL) return;
        }

        traitEnCours.current += ` L${p.x},${p.y}`;
        dernierPoint.current = p;
        redessiner();
      },

      onPanResponderRelease: () => {
        const trait = traitEnCours.current;
        traitEnCours.current = '';
        dernierPoint.current = null;

        if (!trait) return;

        setTraits((precedents) => {
          const suivants = [...precedents, trait];
          publier(suivants);
          return suivants;
        });
        redessiner();
      },
    }),
  ).current;

  function effacer() {
    setTraits([]);
    traitEnCours.current = '';
    dernierPoint.current = null;
    onChanger(null);
    redessiner();
  }

  const aQuelqueChose = traits.length > 0 || traitEnCours.current.length > 0;

  return (
    <View style={styles.cadre} onLayout={mesurer} {...responder.panHandlers}>
      {/* La ligne où l'on signe, avec sa croix, comme sur un formulaire
          papier. Dessinée SOUS le tracé, et insensible au doigt. */}
      <View style={styles.ligneSignature} pointerEvents="none">
        <Text style={styles.croix}>×</Text>
      </View>

      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${LARGEUR_SIGNATURE} ${HAUTEUR_SIGNATURE}`}
        // La signature doit rester fidèle : on ne l'étire pas pour remplir
        // le cadre si les proportions ne correspondent pas exactement.
        preserveAspectRatio="xMidYMid meet"
      >
        {[...traits, traitEnCours.current].filter(Boolean).map((trait, i) => (
          <Path
            key={i}
            d={trait}
            stroke={couleurs.texte}
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </Svg>

      {!aQuelqueChose && (
        // `pointerEvents none` : sans ça, l'invite intercepterait le premier
        // contact du doigt et la signature ne démarrerait jamais.
        <View style={styles.invite} pointerEvents="none">
          <Text style={styles.texteInvite}>Signez ici</Text>
        </View>
      )}

      {/* Dans le cadre, en haut à droite. Un bouton posé sur la zone de
          dessin prend le doigt avant elle : l'appui efface, il ne trace pas. */}
      {aQuelqueChose && (
        <Pressable
          style={styles.effacer}
          onPress={effacer}
          accessibilityRole="button"
          accessibilityLabel="Effacer la signature"
        >
          <Eraser size={18} color={couleurs.texte} strokeWidth={2} />
          <Text style={styles.texteEffacer}>Effacer</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cadre: {
    height: 220,
    borderRadius: arrondis.carte,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: couleurs.inactif,
    backgroundColor: couleurs.fond,
    overflow: 'hidden',
  },
  ligneSignature: {
    position: 'absolute',
    left: espaces.lg,
    right: espaces.lg,
    bottom: 44,
    borderBottomWidth: 1,
    borderBottomColor: couleurs.bordure,
  },
  croix: {
    position: 'absolute',
    left: 0,
    bottom: -26,
    fontSize: textes.mini,
    color: couleurs.texteDoux,
  },
  invite: {
    position: 'absolute',
    top: 0, right: 0, bottom: 0, left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texteInvite: {
    fontSize: textes.corps,
    color: couleurs.texteTresDoux,
  },
  effacer: {
    position: 'absolute',
    top: espaces.sm,
    right: espaces.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.xs + 2,
    height: 36,
    paddingHorizontal: espaces.md - 4,
    borderRadius: 18,
    backgroundColor: couleurs.carte,
  },
  texteEffacer: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    fontWeight: '700',
    color: couleurs.texte,
  },
});
