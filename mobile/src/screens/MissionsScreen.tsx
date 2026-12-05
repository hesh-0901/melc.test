/**
 * Onglet « Mission » — tout ce que le livreur a à faire aujourd'hui.
 *
 * C'est l'écran d'accueil du livreur : il remplace la liste des colis de
 * l'entreprise, à laquelle il n'a plus accès. Ne s'affiche ici que ce qui lui a
 * été personnellement confié — le serveur s'en assure, l'écran n'a rien à
 * filtrer (voir MissionController::index).
 *
 * De haut en bas :
 *   - un bandeau noir : le titre, la date, et le choix « Liste / Carte » ;
 *   - deux filtres : « À faire » (ce qui attend une action de sa part) et
 *     « Terminé » (gardé pour référence) — un seul affiché à la fois, pour que
 *     la liste du jour ne soit pas noyée sous celle de la veille ;
 *   - les fiches des missions.
 *
 * ── Liste ou carte ──
 * Le même contenu se regarde de deux façons, au choix du livreur. La liste
 * répond à « qu'est-ce que j'ai à faire », la carte à « dans quel ordre y
 * aller ». Les deux vues ne coexistent pas à l'écran : une carte qui se
 * déplace au doigt dans une page qui défile, ce sont deux gestes pour un seul
 * doigt. La carte REMPLACE donc la liste au lieu de s'y glisser.
 */

import { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Inbox, List, Map as IconeCarte, MapPin, Package, RefreshCw, WifiOff } from 'lucide-react-native';

import { BadgeExpress, BadgeMission } from '../components/Badges';
import { BandeauAlerte } from '../components/BandeauAlerte';
import CarteDesMissions from '../components/CarteDesMissions';
import { EtatEcran } from '../components/EtatEcran';
import { ErreurApi, api } from '../lib/api';
import { montant, nombre } from '../types/colis';
import { estEnCours, type Mission } from '../types/mission';
import type { ParamsPileMissions } from '../navigation/types';
import { arrondis, couleurs, espaces, interlignes, textes } from '../theme';

type Vue = 'liste' | 'carte';
type Filtre = 'aFaire' | 'termine';

/** Ce qui a empêché le chargement. Le réseau a son propre message. */
type Erreur = { sorte: 'reseau' } | { sorte: 'serveur'; message: string };

export default function MissionsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<ParamsPileMissions>>();

  const [missions, setMissions] = useState<Mission[]>([]);
  const [chargement, setChargement] = useState(true);
  const [rafraichit, setRafraichit] = useState(false);
  const [erreur, setErreur] = useState<Erreur | null>(null);
  const [vue, setVue] = useState<Vue>('liste');
  const [filtre, setFiltre] = useState<Filtre>('aFaire');

  // Vrai dès qu'une liste a été reçue une fois. Une référence plutôt qu'un
  // état : la lire ne doit pas relancer le chargement.
  const dejaCharge = useRef(false);

  const charger = useCallback(async (silencieux = false) => {
    if (!silencieux) setChargement(true);
    setErreur(null);

    try {
      const reponse = await api.get<{ data: Mission[] }>('/missions');
      setMissions(reponse.data);
      dejaCharge.current = true;
    } catch (e) {
      setErreur(
        e instanceof ErreurApi && e.statut === 0
          ? { sorte: 'reseau' }
          : { sorte: 'serveur', message: e instanceof Error ? e.message : 'Chargement impossible.' },
      );
    } finally {
      setChargement(false);
      setRafraichit(false);
    }
  }, []);

  // Rechargé à chaque retour sur l'onglet : une mission acceptée sur l'écran de
  // détail, ou une nouvelle proposée par l'agent pendant la tournée, doit
  // apparaître sans que le livreur ait à fermer l'application.
  //
  // Silencieux dès qu'on a déjà quelque chose à montrer : revenir d'une
  // mission ne doit pas faire clignoter toute la liste en squelettes.
  useFocusEffect(
    useCallback(() => {
      charger(dejaCharge.current);
    }, [charger]),
  );

  function actualiser() {
    setRafraichit(true);
    charger(true);
  }

  const aFaire  = missions.filter((m) => estEnCours(m.statut));
  const termine = missions.filter((m) => !estEnCours(m.statut));
  const affichees = filtre === 'aFaire' ? aFaire : termine;

  const ouvrir = (id: string) => navigation.navigate('DetailMission', { id });

  // Une erreur alors qu'on n'a encore rien reçu : l'écran entier le dit. Si une
  // liste est déjà là (erreur pendant un rafraîchissement), on la garde et on
  // signale simplement le problème au-dessus.
  const erreurPleinEcran = erreur && missions.length === 0;

  return (
    <View style={styles.page}>
      <Entete
        sousTitre={
          chargement
            ? 'Chargement des missions…'
            : sousTitreDuJour(erreurPleinEcran ? 0 : aFaire.length)
        }
        vue={vue}
        onChangerVue={setVue}
      />

      {vue === 'carte' && !chargement && !erreurPleinEcran ? (
        <CarteDesMissions missions={aFaire} onOuvrir={ouvrir} style={styles.carte} />
      ) : (
        <ScrollView
          style={styles.liste}
          contentContainerStyle={styles.contenu}
          refreshControl={
            <RefreshControl
              refreshing={rafraichit}
              onRefresh={actualiser}
              colors={[couleurs.primaire]}
              tintColor={couleurs.texteDoux}
            />
          }
        >
          {erreurPleinEcran ? (
            <ErreurChargement erreur={erreur} onReessayer={() => charger()} />
          ) : (
            <>
              <Filtres
                filtre={filtre}
                onChanger={setFiltre}
                // Pas de compteurs pendant le premier chargement : un « 0 »
                // affiché une seconde ferait croire à une journée vide.
                compteurs={chargement ? null : { aFaire: aFaire.length, termine: termine.length }}
              />

              {erreur && (
                <BandeauAlerte
                  icone={WifiOff}
                  titre={erreur.sorte === 'reseau' ? 'Serveur injoignable' : 'Mise à jour impossible'}
                  texte="La liste affichée n'est peut-être plus à jour."
                  action={
                    erreur.sorte === 'reseau'
                      ? undefined
                      : { titre: 'Réessayer', onPress: () => charger(true) }
                  }
                />
              )}

              {chargement ? (
                <>
                  <FicheSquelette />
                  <FicheSquelette />
                  <FicheSquelette />
                </>
              ) : affichees.length === 0 ? (
                filtre === 'aFaire' ? (
                  <EtatEcran
                    icone={Inbox}
                    titre="Aucune mission pour l'instant"
                    texte="Le bureau vous préviendra dès qu'une livraison vous sera confiée."
                    action={{ titre: 'Actualiser', icone: RefreshCw, onPress: actualiser }}
                  />
                ) : (
                  <EtatEcran
                    icone={Inbox}
                    titre="Rien de terminé pour l'instant"
                    texte="Les livraisons faites, refusées ou échouées s'afficheront ici."
                  />
                )
              ) : (
                affichees.map((m) => (
                  <FicheMission key={m.id} mission={m} onOuvrir={() => ouvrir(m.id)} />
                ))
              )}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

// ─── Le bandeau noir du haut ────────────────────────────────────────────────

const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MOIS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

/**
 * « Lundi 5 octobre · 4 missions à faire ».
 *
 * Écrit à la main plutôt qu'avec toLocaleDateString : le format des dates
 * dépend des réglages du téléphone, et on veut la même phrase partout.
 */
function sousTitreDuJour(nbAFaire: number): string {
  const aujourdhui = new Date();
  const date = `${JOURS[aujourdhui.getDay()]} ${aujourdhui.getDate()} ${MOIS[aujourdhui.getMonth()]}`;

  if (nbAFaire === 0) return date;
  return `${date} · ${nbAFaire} ${nbAFaire === 1 ? 'mission' : 'missions'} à faire`;
}

function Entete({
  sousTitre,
  vue,
  onChangerVue,
}: {
  sousTitre: string;
  vue: Vue;
  onChangerVue: (vue: Vue) => void;
}) {
  const marges = useSafeAreaInsets();

  return (
    <View style={[styles.enteteFond, { paddingTop: marges.top + espaces.xs }]}>
      <View style={styles.entete}>
        <Text style={styles.titre}>Mes missions</Text>
        <Text style={styles.sousTitre}>{sousTitre}</Text>

        <View style={styles.selecteur}>
          {([
            ['liste', 'Liste', List],
            ['carte', 'Carte', IconeCarte],
          ] as const).map(([valeur, libelle, Icone]) => {
            const actif = vue === valeur;
            const couleur = actif ? couleurs.texte : couleurs.texteSurEncre;
            return (
              <Pressable
                key={valeur}
                style={[styles.selecteurOnglet, actif && styles.selecteurOngletActif]}
                onPress={() => onChangerVue(valeur)}
                accessibilityRole="button"
                accessibilityState={{ selected: actif }}
              >
                <Icone size={20} color={couleur} strokeWidth={2} />
                <Text style={[styles.selecteurTexte, { color: couleur }]}>{libelle}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

// ─── Les filtres « À faire / Terminé » ──────────────────────────────────────

function Filtres({
  filtre,
  onChanger,
  compteurs,
}: {
  filtre: Filtre;
  onChanger: (filtre: Filtre) => void;
  compteurs: { aFaire: number; termine: number } | null;
}) {
  return (
    <View style={styles.filtres}>
      {([
        ['aFaire', 'À faire'],
        ['termine', 'Terminé'],
      ] as const).map(([valeur, libelle]) => {
        const actif = filtre === valeur;
        return (
          <Pressable
            key={valeur}
            style={[styles.filtre, actif && styles.filtreActif]}
            onPress={() => onChanger(valeur)}
            accessibilityRole="button"
            accessibilityState={{ selected: actif }}
          >
            <Text style={[styles.filtreTexte, actif && styles.filtreTexteActif]}>{libelle}</Text>
            {compteurs && (
              <Text style={[styles.filtreCompteur, actif && styles.filtreCompteurActif]}>
                {compteurs[valeur]}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// ─── Une mission dans la liste ──────────────────────────────────────────────

/**
 * Une mission dans la liste : client, adresse, ce qu'il y a dedans, son état,
 * et l'argent à rapporter.
 *
 * S'appelle « fiche » et non « carte » depuis qu'il existe une vraie carte
 * géographique dans l'application — les deux sens du mot ne peuvent pas
 * cohabiter dans le même fichier sans piéger le prochain lecteur.
 */
function FicheMission({ mission, onOuvrir }: { mission: Mission; onOuvrir: () => void }) {
  // Une mission livrée n'a plus rien à encaisser, même si le montant n'est
  // pas encore remis à zéro côté serveur : on ne montre la somme que tant
  // qu'elle reste à récupérer.
  const aEncaisser =
    mission.statut !== 'LIVREE' &&
    mission.paiementALaLivraison &&
    nombre(mission.montantAEncaisser) > 0;
  const express = mission.priorite === 'EXPRESS';

  return (
    <Pressable
      style={({ pressed }) => [styles.fiche, pressed && styles.ficheAppuyee]}
      onPress={onOuvrir}
      accessibilityRole="button"
    >
      <View style={styles.ficheHaut}>
        <View style={styles.rondIcone}>
          <Package size={22} color={couleurs.texte} strokeWidth={2} />
        </View>
        <View style={styles.ficheIdentite}>
          <Text style={styles.nom}>{mission.client.nom}</Text>
          <Text style={styles.nbColis}>{mission.colis.length} colis</Text>
        </View>
        <BadgeMission mission={mission} />
      </View>

      <View style={[styles.ligneAdresse, (aEncaisser || express) && styles.ligneAdresseSeparee]}>
        <MapPin size={20} color={couleurs.texteDoux} strokeWidth={2} />
        <Text style={styles.adresse}>{mission.adresseLivraison}</Text>
      </View>

      {/* Le bas de la fiche n'existe que s'il a quelque chose à dire :
          l'éclair d'une Express, ou de l'argent à rapporter. */}
      {(aEncaisser || express) && (
        <View style={styles.ficheBas}>
          <View>
            <BadgeExpress priorite={mission.priorite} />
          </View>
          {aEncaisser && (
            <View style={styles.encaisser}>
              <Text style={styles.encaisserLibelle}>À encaisser</Text>
              <Text style={styles.encaisserMontant}>{montant(mission.montantAEncaisser)}</Text>
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
}

/** La forme grise d'une fiche, le temps que les missions arrivent. */
function FicheSquelette() {
  return (
    <View style={styles.fiche} accessibilityLabel="Chargement">
      <View style={styles.ficheHaut}>
        <View style={[styles.rondIcone, styles.squelette]} />
        <View style={styles.ficheIdentite}>
          <View style={[styles.barre, { width: '60%' }]} />
          <View style={[styles.barre, { width: '30%' }]} />
        </View>
        <View style={[styles.barre, { width: 70, height: 26 }]} />
      </View>
      <View style={[styles.barre, { width: '85%', marginTop: espaces.sm }]} />
      <View style={styles.ficheBas}>
        <View style={[styles.barre, { width: 80, height: 28 }]} />
        <View style={[styles.barre, { width: 60, height: 28 }]} />
      </View>
    </View>
  );
}

function ErreurChargement({ erreur, onReessayer }: { erreur: Erreur; onReessayer: () => void }) {
  return erreur.sorte === 'reseau' ? (
    <EtatEcran
      ton="erreur"
      icone={WifiOff}
      titre="Serveur injoignable"
      texte="Vérifiez votre connexion internet. Vos missions s'afficheront dès que le réseau reviendra."
    />
  ) : (
    <EtatEcran
      ton="erreur"
      icone={WifiOff}
      titre="Chargement impossible"
      texte={erreur.message}
      action={{ titre: 'Réessayer', icone: RefreshCw, onPress: onReessayer }}
    />
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },

  // Bandeau noir
  enteteFond: {
    paddingHorizontal: espaces.sm,
    backgroundColor: couleurs.fond,
  },
  entete: {
    backgroundColor: couleurs.encre,
    borderRadius: arrondis.carte + 12,
    paddingHorizontal: espaces.md,
    paddingTop: espaces.lg,
    paddingBottom: espaces.md,
  },
  titre: {
    paddingHorizontal: espaces.sm,
    fontSize: textes.grandTitre,
    lineHeight: interlignes.grandTitre,
    fontWeight: '700',
    color: couleurs.texteInverse,
  },
  sousTitre: {
    paddingHorizontal: espaces.sm,
    marginTop: espaces.xs,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texteSurEncre,
  },
  selecteur: {
    flexDirection: 'row',
    marginTop: espaces.md,
    padding: espaces.xs,
    borderRadius: 26, // 44 de haut + 2 × 4 de marge intérieure = 52
    backgroundColor: couleurs.encreAppuyee,
  },
  selecteurOnglet: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaces.sm,
    borderRadius: 22,
  },
  selecteurOngletActif: {
    backgroundColor: couleurs.fond,
  },
  selecteurTexte: {
    fontSize: textes.corps,
    fontWeight: '700',
  },

  // Corps
  carte: {
    marginTop: espaces.md,
  },
  liste: {
    flex: 1,
  },
  contenu: {
    padding: espaces.md,
    gap: espaces.md - 4,
  },

  // Filtres
  filtres: {
    flexDirection: 'row',
    gap: espaces.sm,
    marginBottom: espaces.xs,
  },
  filtre: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
    height: 48,
    paddingHorizontal: espaces.lg - 4,
    borderRadius: 24,
    backgroundColor: couleurs.carte,
  },
  filtreActif: {
    backgroundColor: couleurs.primaire,
  },
  filtreTexte: {
    fontSize: textes.corps,
    fontWeight: '700',
    color: couleurs.texteDoux,
  },
  filtreTexteActif: {
    color: couleurs.texteInverse,
  },
  filtreCompteur: {
    fontSize: textes.corps,
    color: couleurs.texteTresDoux,
  },
  filtreCompteurActif: {
    color: couleurs.texteInverse,
    opacity: 0.85,
  },

  // Fiche
  fiche: {
    padding: espaces.md,
    gap: espaces.md - 4,
    borderRadius: arrondis.carte + 8,
    backgroundColor: couleurs.carte,
  },
  ficheAppuyee: {
    backgroundColor: couleurs.carteAppuyee,
  },
  ficheHaut: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaces.md - 4,
  },
  rondIcone: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: couleurs.fond,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ficheIdentite: {
    flex: 1,
    gap: 2,
    paddingTop: 2,
  },
  nom: {
    fontSize: textes.sousTitre,
    lineHeight: interlignes.sousTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  nbColis: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texteDoux,
  },
  ligneAdresse: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaces.sm,
  },
  ligneAdresseSeparee: {
    paddingBottom: espaces.md - 4,
    borderBottomWidth: 1,
    borderBottomColor: couleurs.bordure,
  },
  adresse: {
    flex: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texteDoux,
  },
  ficheBas: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: espaces.sm,
  },
  encaisser: {
    alignItems: 'flex-end',
  },
  encaisserLibelle: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },
  encaisserMontant: {
    fontSize: textes.montant,
    lineHeight: interlignes.montant,
    fontWeight: '700',
    color: couleurs.texte,
  },

  // Squelette
  squelette: {
    backgroundColor: couleurs.squelette,
  },
  barre: {
    height: 16,
    borderRadius: 8,
    backgroundColor: couleurs.squelette,
  },
});
