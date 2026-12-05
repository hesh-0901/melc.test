/**
 * Réglages et calculs de la carte géographique.
 *
 * Tout ce qui touche au fond de carte est décidé ICI et nulle part ailleurs :
 * un composant n'écrit jamais une URL de tuiles en dur. Changer de fournisseur
 * de carte se fait donc en changeant une seule ligne de ce fichier.
 *
 * ── Pourquoi OpenStreetMap et pas Google Maps ──
 * Deux raisons, dans cet ordre :
 *   1. L'agent pose le point de livraison sur une carte OpenStreetMap au
 *      back-office (Leaflet). Si le livreur voyait un fond Google, les deux ne
 *      regarderaient pas le même dessin de la ville — mêmes coordonnées, mais
 *      pas les mêmes rues ni les mêmes repères. Pour se comprendre au
 *      téléphone, voir la même carte compte plus que la finesse du rendu.
 *   2. Google Maps exige une clé, un compte de facturation et une surveillance
 *      de quota. OpenStreetMap ne demande rien.
 */

import type { LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';

import { nombre } from '../types/colis';

/**
 * Le fond de carte : un style vectoriel MapLibre servi par OpenFreeMap.
 *
 * Gratuit, sans compte ni clé, construit sur les données OpenStreetMap.
 *
 * ⚠️ C'est un service extérieur et gratuit — donc le maillon le plus fragile
 * de cette brique. S'il devenait indisponible ou payant, la carte s'afficherait
 * grise sans message d'erreur. Deux remplacements possibles, tous deux en
 * changeant CETTE SEULE LIGNE :
 *   • MapTiler (https://api.maptiler.com/maps/streets/style.json?key=...) —
 *     compte gratuit avec quota, donc une clé à protéger ;
 *   • un style hébergé sur notre propre serveur, le jour où on voudra ne
 *     dépendre de personne.
 * C'est aussi pour ça que l'adresse écrite reste TOUJOURS affichée à côté de
 * la carte : une carte muette ne doit jamais laisser le livreur sans rien.
 */
export const STYLE_CARTE = 'https://tiles.openfreemap.org/styles/liberty';

/**
 * Où regarder quand on n'a aucun point à montrer : le centre de Lubumbashi.
 *
 * ⚠️ Ordre des coordonnées : MapLibre attend [longitude, latitude], soit
 * l'INVERSE de l'ordre habituel « latitude, longitude » qu'on lit partout
 * ailleurs (et de l'ordre des colonnes en base). Inverser les deux envoie la
 * carte au milieu de l'océan Indien. C'est le piège numéro un de cette brique :
 * ne jamais fabriquer un LngLat à la main, passer par les fonctions ci-dessous.
 */
export const LUBUMBASHI: LngLat = [27.5026, -11.6876];

/** Zoom d'arrivée sur une destination : assez serré pour lire les rues. */
export const ZOOM_DESTINATION = 15;

/** Zoom de repli quand on ne sait pas quoi cadrer (vue « ville »). */
export const ZOOM_VILLE = 12;

/**
 * Ce qui a des coordonnées peut être posé sur la carte : missions, mais aussi
 * n'importe quoi d'autre plus tard. On ne demande que les deux champs utiles.
 */
export interface AvecCoordonnees {
  latitude: string | null;
  longitude: string | null;
}

/**
 * Le point d'une mission, ou `null` si l'agent n'en a pas posé.
 *
 * ⚠️ Deux pièges se referment ici, d'où cette fonction plutôt qu'une
 * conversion à la volée dans chaque écran :
 *
 *   1. Les décimales de Laravel arrivent en JSON sous forme de CHAÎNES
 *      ("-11.66870000"). Il faut les convertir avant tout usage.
 *   2. `nombre()` transforme `null` en 0 — ce qui est le bon choix pour un
 *      montant, mais le pire possible pour une coordonnée : le point [0, 0]
 *      existe, il est dans le golfe de Guinée. On teste donc la nullité AVANT
 *      de convertir, et on rejette aussi le [0, 0] exact, qui en pratique ne
 *      peut être qu'une donnée abîmée et jamais une adresse à Lubumbashi.
 */
export function pointDe(chose: AvecCoordonnees): LngLat | null {
  if (chose.latitude == null || chose.longitude == null) return null;

  const latitude  = nombre(chose.latitude);
  const longitude = nombre(chose.longitude);

  if (latitude === 0 && longitude === 0) return null;

  return [longitude, latitude];
}

/**
 * La plus petite boîte qui contient tous les points, élargie d'une marge pour
 * que les repères ne collent pas au bord de l'écran.
 *
 * Sert à cadrer la carte d'ensemble : « montre-moi mes livraisons du jour »
 * doit fonctionner qu'elles soient dans le même quartier ou aux deux bouts de
 * la ville, sans que personne n'ait à choisir un niveau de zoom.
 *
 * Retourne `null` s'il n'y a aucun point — l'appelant se rabat alors sur
 * LUBUMBASHI.
 */
export function cadreAutour(points: LngLat[], marge = 0.004): LngLatBounds | null {
  if (points.length === 0) return null;

  const longitudes = points.map(([longitude]) => longitude);
  const latitudes  = points.map(([, latitude]) => latitude);

  return [
    Math.min(...longitudes) - marge, // ouest
    Math.min(...latitudes)  - marge, // sud
    Math.max(...longitudes) + marge, // est
    Math.max(...latitudes)  + marge, // nord
  ];
}
