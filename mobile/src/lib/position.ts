/**
 * L'autorisation de localisation : la demander, et savoir où on en est.
 *
 * ── Ce qu'on demande, et ce qu'on ne demande pas ──
 * Uniquement la position EN PREMIER PLAN, c'est-à-dire pendant que le livreur
 * regarde l'application. Pas de suivi en arrière-plan : l'application ne piste
 * personne quand elle est fermée, on ne remonte aucune trace au serveur, et la
 * publication sur le Play Store reste simple (Google contrôle sévèrement la
 * localisation en arrière-plan et réclame une justification écrite).
 *
 * ── Quand on la demande ──
 * Au moment où une carte s'affiche, pas au lancement de l'application. Une
 * demande d'autorisation qui tombe sans raison visible se fait refuser ; la
 * même demande devant une carte ouverte s'explique d'elle-même.
 *
 * ── Un refus n'est pas une panne ──
 * La carte marche sans : le livreur voit la destination, il ne voit simplement
 * pas sa propre position. Aucun écran ne doit donc bloquer là-dessus.
 */

import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import * as Localisation from 'expo-location';

export type EtatPosition =
  /** On est en train de demander, ou on n'a pas encore demandé. */
  | 'attente'
  /** Le livreur a accepté : on peut afficher le rond bleu. */
  | 'accordee'
  /** Refusée, ou indisponible sur cet appareil. On s'en passe. */
  | 'refusee';

/**
 * Demande l'autorisation une fois, puis renvoie l'état — et de quoi
 * redemander quand le livreur touche « Autoriser » après un refus.
 *
 * `actif` permet de ne demander que lorsqu'une carte est réellement à l'écran
 * (par exemple : pas tant que le livreur reste sur la vue « liste »).
 */
export function useAutorisationPosition(actif = true): {
  etat: EtatPosition;
  redemander: () => void;
} {
  const [etat, setEtat] = useState<EtatPosition>('attente');

  useEffect(() => {
    if (!actif) return;

    // `annule` évite de ranger un résultat dans un composant déjà démonté —
    // le livreur peut très bien quitter l'écran pendant que la boîte de
    // dialogue d'Android est encore ouverte.
    let annule = false;

    (async () => {
      try {
        // Si l'autorisation est déjà donnée, on ne redemande rien : Android
        // n'afficherait rien, mais autant éviter l'aller-retour.
        const dejaVu = await Localisation.getForegroundPermissionsAsync();
        const reponse = dejaVu.granted
          ? dejaVu
          : await Localisation.requestForegroundPermissionsAsync();

        if (!annule) setEtat(reponse.granted ? 'accordee' : 'refusee');
      } catch {
        // Appareil sans GPS, service désactivé, cas exotique : on se comporte
        // comme un refus. La carte reste utilisable.
        if (!annule) setEtat('refusee');
      }
    })();

    return () => { annule = true; };
  }, [actif]);

  /**
   * Le livreur a changé d'avis.
   *
   * ⚠️ Après deux refus, Android n'affiche PLUS la question : il répond « non »
   * tout seul (`canAskAgain` à faux). Le seul chemin restant est la page des
   * réglages de l'application, qu'on ouvre alors directement — sinon le bouton
   * « Autoriser » ne ferait rien, sans explication.
   */
  async function redemander() {
    try {
      const reponse = await Localisation.requestForegroundPermissionsAsync();
      if (reponse.granted) {
        setEtat('accordee');
      } else if (!reponse.canAskAgain) {
        Linking.openSettings();
      }
    } catch {
      Linking.openSettings();
    }
  }

  return { etat, redemander };
}

/**
 * Où est le livreur, maintenant — pour calculer son trajet jusqu'au client.
 *
 * Demande l'autorisation si elle ne l'a pas encore été. Renvoie
 * [longitude, latitude], ou null si la position est refusée ou introuvable
 * (GPS coupé, intérieur d'un bâtiment…) : à l'écran de le dire.
 *
 * Précision « équilibrée » : quelques dizaines de mètres suffisent pour un
 * trajet, et la réponse arrive bien plus vite qu'en précision maximale.
 */
export async function positionActuelle(): Promise<[number, number] | null> {
  try {
    const autorisation = await Localisation.requestForegroundPermissionsAsync();
    if (!autorisation.granted) return null;

    const position = await Localisation.getCurrentPositionAsync({
      accuracy: Localisation.Accuracy.Balanced,
    });
    return [position.coords.longitude, position.coords.latitude];
  } catch {
    return null;
  }
}
