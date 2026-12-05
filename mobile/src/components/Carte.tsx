/**
 * LA carte géographique de l'application. Un seul composant, réutilisé partout.
 *
 * ⚠️ « Carte » ici veut dire la carte de la VILLE, pas une fiche ni un bloc
 * arrondi (ce sens-là s'appelle « fiche » dans le code, et `arrondis.carte`
 * dans le thème). C'est le seul endroit du projet qui parle à MapLibre :
 * les écrans lui passent des repères, ils n'appellent jamais la librairie
 * eux-mêmes. Le jour où on changerait de moteur de carte, un seul fichier
 * serait à réécrire.
 *
 * Trois usages aujourd'hui :
 *   • un aperçu figé sur le détail d'une mission (`interactive={false}`) ;
 *   • la carte plein écran d'une mission ;
 *   • la carte d'ensemble des missions du jour.
 *
 * ── Pourquoi un aperçu FIGÉ dans le détail ──
 * L'écran de détail est une longue page qui défile. Une carte qui se déplace
 * au doigt à l'intérieur d'une page qui défile, c'est deux gestes qui se
 * disputent le même doigt : le livreur essaie de bouger la carte et la page
 * part vers le bas. On rend donc l'aperçu insensible au toucher, et on le
 * recouvre d'un bouton qui ouvre la vraie carte, plein écran, où plus rien ne
 * se dispute le geste.
 */

import { useEffect, useRef, type ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  Camera,
  GeoJSONSource,
  Layer,
  type CameraRef,
  type LngLat,
  Map as CarteMapLibre,
  Marker,
  useCurrentPosition,
} from '@maplibre/maplibre-react-native';
import { LocateFixed } from 'lucide-react-native';

import {
  LUBUMBASHI,
  STYLE_CARTE,
  ZOOM_DESTINATION,
  ZOOM_VILLE,
  cadreAutour,
} from '../lib/carte';
import { arrondis, couleurs, espaces, textes } from '../theme';

/** Un point posé sur la carte. */
export interface RepereCarte {
  id: string;
  point: LngLat;
  /** Le numéro d'ordre affiché dans l'épingle, quand il n'y a pas d'icône. */
  numero?: number;
  /** L'icône dessinée dans l'épingle (colis, éclair d'une Express…). */
  icone?: ComponentType<{ size?: number; color?: string; strokeWidth?: number; fill?: string }>;
  /** Les couleurs de l'épingle : fond du rond (et de sa pointe), icône. */
  couleur: { fond: string; texte: string };
  /** Le repère en cours de consultation : plus gros. */
  actif?: boolean;
}

interface ProprietesCarte {
  reperes: RepereCarte[];
  /** Le livreur peut-il déplacer et zoomer la carte ? Faux pour un aperçu. */
  interactive?: boolean;
  /** Afficher le rond bleu de sa propre position (autorisation déjà obtenue). */
  maPosition?: boolean;
  /** Appelé quand on touche une épingle. */
  onReperePresse?: (id: string) => void;
  /** Rend toute la carte cliquable — pour un aperçu qui ouvre le plein écran. */
  onCartePressee?: () => void;
  /**
   * Un trajet à dessiner : la suite des points [longitude, latitude] d'une
   * ligne, telle que la renvoie le serveur (voir ItineraireController).
   */
  trace?: LngLat[];
  /** Descend le bouton de recentrage, quand l'écran pose un bandeau en haut. */
  decalageHaut?: number;
  style?: StyleProp<ViewStyle>;
}

export default function Carte({
  reperes,
  interactive = true,
  maPosition = false,
  onReperePresse,
  onCartePressee,
  decalageHaut = 0,
  trace,
  style,
}: ProprietesCarte) {
  const cameraRef = useRef<CameraRef>(null);
  const position = useCurrentPosition({ enabled: maPosition });

  /**
   * Le cadrage de départ.
   *
   * Un seul repère : on se pose dessus, assez près pour lire les rues.
   * Plusieurs : on prend la boîte qui les contient tous, pour que le livreur
   * voie d'un coup d'œil comment sa journée est répartie dans la ville.
   * Aucun : le centre de Lubumbashi, faute de mieux.
   */
  const cadreDesReperes =
    reperes.length > 1 ? cadreAutour(reperes.map((r) => r.point)) : null;

  const vueInitiale =
    reperes.length === 1 ? { center: reperes[0].point, zoom: ZOOM_DESTINATION }
    : cadreDesReperes    ? { bounds: cadreDesReperes }
    :                      { center: LUBUMBASHI, zoom: ZOOM_VILLE };

  /**
   * Ramène la caméra sur les repères — et sur le livreur, s'il est localisé.
   *
   * Le bouton sert justement à réparer un cadrage que le livreur a lui-même
   * défait en se promenant sur la carte.
   */
  function recentrer() {
    const camera = cameraRef.current;
    if (!camera) return;

    // Le trajet compte aussi : il peut faire un détour hors du cadre des
    // seuls points de départ et d'arrivée.
    const points = [...reperes.map((r) => r.point), ...(trace ?? [])];
    if (position) {
      points.push([position.coords.longitude, position.coords.latitude]);
    }

    if (points.length === 0) {
      camera.flyTo({ center: LUBUMBASHI, zoom: ZOOM_VILLE, duration: 600 });
      return;
    }
    if (points.length === 1) {
      camera.flyTo({ center: points[0], zoom: ZOOM_DESTINATION, duration: 600 });
      return;
    }

    const cadre = cadreAutour(points);
    // La marge en pixels laisse la place aux épingles, qui dépassent du point.
    if (cadre) camera.fitBounds(cadre, { padding: MARGE_CADRAGE, duration: 600 });
  }

  /**
   * Recadre quand la liste des repères change VRAIMENT.
   *
   * `vueInitiale` ne joue qu'au premier affichage ; sans cet effet, un livreur
   * qui tire sur la liste pour la rafraîchir et reçoit une nouvelle mission la
   * verrait apparaître hors de l'écran. On compare le contenu et non la
   * référence du tableau : celui-ci est reconstruit à chaque rendu, s'y fier
   * ferait sauter la carte en permanence et empêcherait tout déplacement.
   */
  const signature =
    reperes.map((r) => `${r.id}:${r.point.join(',')}`).join('|') + `|trajet:${trace?.length ?? 0}`;
  const premierRendu = useRef(true);

  useEffect(() => {
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    recentrer();
  }, [signature]);

  return (
    <View style={[styles.contenant, style]}>
      <CarteMapLibre
        style={styles.carte}
        mapStyle={STYLE_CARTE}
        // Les gestes, tous coupés d'un coup pour un aperçu (voir l'en-tête).
        dragPan={interactive}
        touchZoom={interactive}
        doubleTapZoom={interactive}
        doubleTapHoldZoom={interactive}
        touchRotate={interactive}
        touchPitch={interactive}
        // ⚠️ L'attribution reste TOUJOURS visible : les données viennent
        // d'OpenStreetMap, dont la licence (ODbL) l'exige. La masquer nous
        // mettrait en faute. Le logo MapLibre, lui, n'est pas obligatoire.
        attribution
        logo={false}
        compass={interactive}
        scaleBar={false}
      >
        <Camera ref={cameraRef} initialViewState={vueInitiale} />

        {/* Le trajet, sous les épingles : une ligne violette, la couleur
            « en route » de l'application, bordée de blanc pour rester lisible
            sur toutes les couleurs de rues. */}
        {trace && trace.length > 1 && (
          <GeoJSONSource
            id="trajet"
            data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: trace } }}
          >
            <Layer
              id="trajet-bordure"
              type="line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': couleurs.fond, 'line-width': 9 }}
            />
            <Layer
              id="trajet-ligne"
              type="line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': couleurs.violet, 'line-width': 5 }}
            />
          </GeoJSONSource>
        )}

        {/* Le livreur : un point violet dans un halo, dessiné par nous plutôt
            que le rond bleu par défaut de MapLibre, pour suivre la charte.
            Absent tant que l'autorisation n'est pas donnée — l'écran appelant
            s'en assure, on ne demande rien depuis ici. */}
        {maPosition && position && (
          <Marker
            lngLat={[position.coords.longitude, position.coords.latitude]}
            anchor="center"
          >
            <View style={styles.halo}>
              <View style={styles.pointPosition} />
            </View>
          </Marker>
        )}

        {reperes.map((repere) => (
          <Marker
            key={repere.id}
            lngLat={repere.point}
            // « bottom » : c'est le bout de la pointe, sous le rond, qui
            // désigne le point de livraison — comme une épingle plantée.
            anchor="bottom"
            onPress={onReperePresse ? () => onReperePresse(repere.id) : undefined}
          >
            <Epingle repere={repere} />
          </Marker>
        ))}
      </CarteMapLibre>

      {/* Le bouton de recadrage, seulement là où on peut défaire le cadrage. */}
      {interactive && (
        <Pressable
          style={[styles.boutonRecentrer, { top: espaces.md + decalageHaut }]}
          onPress={recentrer}
          accessibilityRole="button"
          accessibilityLabel="Recentrer la carte"
        >
          <LocateFixed size={24} color={couleurs.texte} strokeWidth={2} />
        </Pressable>
      )}

      {/*
        Aperçu cliquable : une surface transparente POSÉE SUR la carte.
        Elle intercepte le toucher avant lui — sans elle, la vue native de la
        carte avalerait le geste et le bouton ne se déclencherait jamais.
      */}
      {onCartePressee && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCartePressee}
          accessibilityRole="button"
          accessibilityLabel="Ouvrir la carte en grand"
        />
      )}
    </View>
  );
}

/**
 * Une épingle : un rond cerclé de blanc, avec son icône, posé sur une courte
 * pointe. Le repère consulté grossit, pour qu'on voie de quoi parle la fiche
 * affichée sous la carte.
 */
function Epingle({ repere }: { repere: RepereCarte }) {
  const taille = repere.actif ? 52 : 40;
  const IconeEpingle = repere.icone;

  return (
    <View style={styles.epingle}>
      <View
        style={[
          styles.rondEpingle,
          { width: taille, height: taille, borderRadius: taille / 2, backgroundColor: repere.couleur.fond },
        ]}
      >
        {IconeEpingle ? (
          <IconeEpingle
            size={repere.actif ? 24 : 19}
            color={repere.couleur.texte}
            strokeWidth={2}
          />
        ) : (
          repere.numero !== undefined && (
            <Text style={[styles.numeroEpingle, { color: repere.couleur.texte }]}>
              {repere.numero}
            </Text>
          )
        )}
      </View>
      <View style={[styles.pointe, { backgroundColor: repere.couleur.fond }]} />
    </View>
  );
}

/** Marge en pixels autour du cadrage automatique, pour que rien ne colle au bord. */
const MARGE_CADRAGE = { top: 60, right: 60, bottom: 60, left: 60 };

const styles = StyleSheet.create({
  contenant: {
    overflow: 'hidden',
    backgroundColor: couleurs.fondCarte, // ce qu'on voit tant que les tuiles chargent
  },
  carte: {
    flex: 1,
  },
  epingle: {
    alignItems: 'center',
  },
  halo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: couleurs.violetDoux,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointPosition: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: couleurs.fond,
    backgroundColor: couleurs.violet,
  },
  rondEpingle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: couleurs.fond,
    elevation: 4,
    shadowColor: couleurs.encre,
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  pointe: {
    width: 3,
    height: 9,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  numeroEpingle: {
    fontSize: textes.mini,
    fontWeight: '700',
  },
  // En haut à droite : le bas de la carte est souvent occupé par une fiche.
  boutonRecentrer: {
    position: 'absolute',
    right: espaces.md,
    top: espaces.md,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: couleurs.fond,
    elevation: 4,
    shadowColor: couleurs.encre,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
});

/** Le petit mot affiché à la place de la carte quand aucun point n'est posé. */
export function CarteAbsente({ texte, style }: { texte: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.contenant, stylesAbsente.bloc, style]}>
      <Text style={stylesAbsente.texte}>{texte}</Text>
    </View>
  );
}

const stylesAbsente = StyleSheet.create({
  bloc: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: espaces.lg,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    borderRadius: arrondis.carte,
  },
  texte: {
    fontSize: textes.petit,
    color: couleurs.texteDoux,
    textAlign: 'center',
    lineHeight: 20,
  },
});
