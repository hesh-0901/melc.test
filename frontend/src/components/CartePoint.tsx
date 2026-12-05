import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * Une carte où l'on pose un point d'un clic.
 *
 * 💡 Pourquoi une carte plutôt qu'une adresse écrite : à Lubumbashi, la plupart
 * des adresses ne se retrouvent pas automatiquement sur une carte. Le seul
 * moyen fiable d'obtenir des coordonnées est que quelqu'un qui connaît la ville
 * pose le point lui-même. C'est ce point qui permettra ensuite au livreur
 * d'être guidé jusqu'à la porte.
 *
 * Les fonds de carte viennent d'OpenStreetMap : gratuits, sans compte ni clé,
 * contrairement à Google Maps.
 */

/** Centre par défaut quand aucun point n'est encore posé. */
const LUBUMBASHI: [number, number] = [-11.6647, 27.4794];

/**
 * Notre épingle, dessinée en HTML.
 *
 * Leaflet cherche ses images d'épingle par URL relative, ce qui casse
 * silencieusement une fois le site construit — le marqueur devient invisible.
 * En la dessinant nous-mêmes, il n'y a aucun fichier image à servir.
 */
const EPINGLE = L.divIcon({
  className: '',
  html:
    '<div style="width:18px;height:18px;border-radius:9999px;' +
    'background:#111827;border:3px solid #ffffff;' +
    'box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

interface Props {
  latitude: number | null;
  longitude: number | null;
  onPoser: (latitude: number, longitude: number) => void;
}

export default function CartePoint({ latitude, longitude, onPoser }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<L.Map | null>(null);
  const marqueur = useRef<L.Marker | null>(null);
  const dejaCentre = useRef(false);

  // La carte est créée une seule fois, mais `onPoser` change à chaque rendu.
  // On garde la dernière version dans une référence pour que le gestionnaire de
  // clic appelle toujours la bonne, sans avoir à recréer la carte.
  const onPoserRef = useRef(onPoser);
  onPoserRef.current = onPoser;

  useEffect(() => {
    if (!conteneur.current) return;

    const map = L.map(conteneur.current).setView(LUBUMBASHI, 13);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) =>
      onPoserRef.current(e.latlng.lat, e.latlng.lng)
    );

    carte.current = map;

    // La carte est souvent créée dans une fenêtre qui vient de s'ouvrir : elle
    // mesure alors une taille qui n'est plus la bonne une fois l'animation
    // finie, et n'affiche qu'un quart des tuiles. Ce recalcul différé règle
    // l'affichage en gris qu'on verrait sinon.
    const recalcul = window.setTimeout(() => map.invalidateSize(), 60);

    return () => {
      window.clearTimeout(recalcul);
      map.remove();
      carte.current = null;
      marqueur.current = null;
      dejaCentre.current = false;
    };
  }, []);

  // L'épingle suit la position reçue du parent.
  useEffect(() => {
    const map = carte.current;
    if (!map) return;

    if (latitude === null || longitude === null) {
      marqueur.current?.remove();
      marqueur.current = null;
      return;
    }

    const position: [number, number] = [latitude, longitude];

    if (marqueur.current) {
      marqueur.current.setLatLng(position);
    } else {
      marqueur.current = L.marker(position, { icon: EPINGLE }).addTo(map);
    }

    // On ne recentre qu'à la toute première épingle — typiquement le point
    // suggéré d'une livraison précédente. Recentrer à chaque clic ferait sauter
    // la carte sous la souris de l'agent.
    if (!dejaCentre.current) {
      map.setView(position, 16);
      dejaCentre.current = true;
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={conteneur}
      className="h-64 w-full rounded-md border border-gray-300 overflow-hidden"
      // Leaflet superpose ses propres couches ; sans cette pile basse, la carte
      // passerait par-dessus l'en-tête de la fenêtre modale.
      style={{ zIndex: 0 }}
    />
  );
}
