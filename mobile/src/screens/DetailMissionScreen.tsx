/**
 * Détail d'une mission — ce que le livreur regarde avant de partir, puis
 * pendant la course.
 *
 * De haut en bas :
 *   - la carte, avec le point de livraison et la position du livreur ;
 *   - une feuille blanche posée dessus : client, adresse, ce qui s'est passé
 *     (livrée, refusée, échouée), les gestes rapides (Appeler, Y aller,
 *     Messages), l'argent à encaisser et les colis ;
 *   - une barre d'action fixée en bas, qui change selon l'état :
 *       PROPOSEE → Refuser / Accepter
 *       ACCEPTEE → Démarrer la livraison
 *       EN_COURS → Remettre les colis
 *       terminée → rien : lecture seule
 *
 * ── Pourquoi la carte peut se déplacer au doigt ici ──
 * Elle est posée AU-DESSUS de la feuille qui défile, pas dedans : le doigt
 * sur la carte bouge la carte, le doigt sur la feuille fait défiler la
 * feuille. Les deux gestes ne se disputent plus rien.
 *
 * ⚠️ Ce que l'écran ne fait PAS : décider qui a le droit. Le serveur refuse
 * déjà une réponse sur la mission d'un autre, ou une deuxième réponse sur la
 * même mission. Les boutons ne font que refléter ces règles — ils ne les
 * remplacent pas.
 */

import { useCallback, useRef, useState, type ComponentType, type ReactNode } from 'react';
import {
  Animated,
  Linking,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Ban,
  Banknote,
  Check,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  LocateOff,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Play,
  RefreshCw,
  WifiOff,
  Zap,
} from 'lucide-react-native';

import { BadgeExpress, BadgeMission } from '../components/Badges';
import { BandeauAlerte } from '../components/BandeauAlerte';
import { Bouton } from '../components/Bouton';
import Carte, { CarteAbsente } from '../components/Carte';
import { EtatEcran } from '../components/EtatEcran';
import { FeuilleMotif } from '../components/FeuilleMotif';
import { useMessages } from '../contexts/MessagesContext';
import { pointDe } from '../lib/carte';
import { dateEtHeure } from '../lib/dates';
import { useAutorisationPosition } from '../lib/position';
import { ErreurApi, api } from '../lib/api';
import { LIBELLES_PAIEMENT, montant, nombre, type StatutPaiement } from '../types/colis';
import { SEPARATEUR_MOTIF, estEnCours, type Mission } from '../types/mission';
import type { ParamsPileMissions } from '../navigation/types';
import { arrondis, badgesPaiement, couleurs, espaces, interlignes, textes } from '../theme';

/** Hauteur de la carte. La feuille blanche la recouvre sur ses derniers points. */
const HAUTEUR_CARTE = 230;
/** Part de l'écran prise par la carte quand le livreur l'agrandit. */
const PART_CARTE_AGRANDIE = 0.68;
/** De combien la feuille blanche remonte sur la carte. */
const CHEVAUCHEMENT = 24;

/** Les raisons de refus les plus courantes, cochées d'un doigt. */
const MOTIFS_REFUS = ['Je ne suis pas disponible', 'Trop loin de ma zone', 'Moto en panne'];

type Erreur = { sorte: 'reseau' } | { sorte: 'serveur'; message: string };

/**
 * La poignée de la feuille blanche : on la tire vers le bas pour agrandir la
 * carte, vers le haut pour la réduire. Un simple appui bascule aussi de l'un
 * à l'autre — tirer n'est pas un geste évident pour tout le monde.
 *
 * Relâchée entre les deux, la feuille va d'elle-même à la position la plus
 * proche, ou dans le sens où le doigt allait s'il a été lancé franchement.
 *
 * Fait avec les outils de base de React Native (Animated, PanResponder) :
 * pas de bibliothèque de plus pour un seul geste.
 */
function useCarteExtensible(hauteurMin: number, hauteurMax: number) {
  const hauteur = useRef(new Animated.Value(hauteurMin)).current;

  // Les bornes changent avec l'écran (encoche, rotation) : on garde toujours
  // les dernières dans une référence, que le geste lit au moment voulu.
  const bornes = useRef({ min: hauteurMin, max: hauteurMax });
  bornes.current = { min: hauteurMin, max: hauteurMax };

  const depart = useRef(hauteurMin);
  const agrandie = useRef(false);

  function aller(agrandir: boolean) {
    agrandie.current = agrandir;
    Animated.spring(hauteur, {
      toValue: agrandir ? bornes.current.max : bornes.current.min,
      useNativeDriver: false, // une hauteur ne s'anime pas côté natif
      bounciness: 0,
      speed: 14,
    }).start();
  }

  const gestes = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderGrant: () => {
        hauteur.stopAnimation((valeur) => { depart.current = valeur; });
      },
      onPanResponderMove: (_, g) => {
        const { min, max } = bornes.current;
        hauteur.setValue(Math.min(max, Math.max(min, depart.current + g.dy)));
      },
      onPanResponderRelease: (_, g) => {
        const { min, max } = bornes.current;
        if (Math.abs(g.dy) < 5) {
          aller(!agrandie.current);               // un appui : on bascule
        } else if (Math.abs(g.vy) > 0.5) {
          aller(g.vy > 0);                        // lancée : on suit le doigt
        } else {
          aller(depart.current + g.dy > (min + max) / 2); // posée : au plus près
        }
      },
    }),
  ).current;

  return { hauteur, gestes: gestes.panHandlers };
}

export default function DetailMissionScreen() {
  const route = useRoute<RouteProp<ParamsPileMissions, 'DetailMission'>>();
  const navigation =
    useNavigation<NativeStackNavigationProp<ParamsPileMissions>>();
  const { id } = route.params;
  const marges = useSafeAreaInsets();
  const { nonLus } = useMessages();
  const { height: hauteurEcran } = useWindowDimensions();
  const { hauteur: hauteurCarte, gestes } = useCarteExtensible(
    HAUTEUR_CARTE + marges.top,
    Math.round(hauteurEcran * PART_CARTE_AGRANDIE),
  );

  const [mission, setMission] = useState<Mission | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreurChargement, setErreurChargement] = useState<Erreur | null>(null);
  const [action, setAction] = useState(false);
  const [erreurAction, setErreurAction] = useState<string | null>(null);
  const [refusOuvert, setRefusOuvert] = useState(false);

  // La position n'est demandée que lorsqu'il y a une carte à montrer.
  const point = mission ? pointDe(mission) : null;
  const { etat: autorisation, redemander } = useAutorisationPosition(point !== null);

  const charger = useCallback(async () => {
    setErreurChargement(null);
    try {
      const reponse = await api.get<{ data: Mission }>(`/missions/${id}`);
      setMission(reponse.data);
    } catch (e) {
      setErreurChargement(
        e instanceof ErreurApi && e.statut === 0
          ? { sorte: 'reseau' }
          : { sorte: 'serveur', message: e instanceof Error ? e.message : 'Chargement impossible.' },
      );
    } finally {
      setChargement(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  /** Envoie une action au serveur et remplace la mission par sa version à jour. */
  async function agir(faire: () => Promise<{ data: Mission }>) {
    setAction(true);
    setErreurAction(null);
    try {
      const reponse = await faire();
      setMission(reponse.data);
      return true;
    } catch (e) {
      setErreurAction(e instanceof ErreurApi ? e.message : "L'action a échoué.");
      return false;
    } finally {
      setAction(false);
    }
  }

  function accepter() {
    agir(() => api.patch<{ data: Mission }>(`/missions/${id}/reponse`, { accepte: true }));
  }

  async function confirmerRefus(motif: string) {
    const reussi = await agir(() =>
      api.patch<{ data: Mission }>(`/missions/${id}/reponse`, { accepte: false, motif_refus: motif }),
    );
    if (reussi) setRefusOuvert(false);
  }

  function demarrer() {
    agir(() => api.patch<{ data: Mission }>(`/missions/${id}/demarrer`, {}));
  }

  // ── Chargement et erreurs : un écran simple, avec un retour ──

  if (chargement) {
    return <EcranSquelette onRetour={navigation.goBack} />;
  }

  if (!mission) {
    return (
      <View style={[styles.page, { paddingTop: marges.top }]}>
        <View style={styles.enteteSimple}>
          <BoutonRond icone={ArrowLeft} libelle="Retour" onPress={navigation.goBack} />
          <Text style={styles.titreEnteteSimple}>Mission</Text>
        </View>
        <View style={styles.centre}>
          {erreurChargement?.sorte === 'reseau' ? (
            <EtatEcran
              ton="erreur"
              icone={WifiOff}
              titre="Serveur injoignable"
              texte="Impossible de charger cette mission. Vérifiez votre connexion internet."
              action={{ titre: 'Réessayer', icone: RefreshCw, onPress: charger }}
            />
          ) : (
            <EtatEcran
              ton="erreur"
              icone={CircleX}
              titre="Mission introuvable"
              texte={erreurChargement?.sorte === 'serveur' ? erreurChargement.message : ''}
              action={{ titre: 'Réessayer', icone: RefreshCw, onPress: charger }}
            />
          )}
        </View>
      </View>
    );
  }

  const telephone = mission.client.telephone;
  const nbNonLus = nonLus.missions[mission.id] ?? 0;
  const express = mission.priorite === 'EXPRESS';
  const montrerScan = mission.statut === 'EN_COURS' || mission.statut === 'LIVREE';

  return (
    <View style={styles.page}>
      {/* ── La carte ── */}
      <Animated.View style={[styles.zoneCarte, { height: hauteurCarte }]}>
        {point ? (
          <Carte
            style={StyleSheet.absoluteFill}
            reperes={[{
              id: mission.id,
              point,
              icone: express ? ZapPlein : Package,
              couleur: {
                fond: express ? couleurs.primaire : couleurs.encre,
                texte: couleurs.texteInverse,
              },
            }]}
            maPosition={autorisation === 'accordee'}
            decalageHaut={marges.top}
          />
        ) : (
          <CarteAbsente
            style={[StyleSheet.absoluteFill, styles.carteAbsente, { paddingTop: marges.top + 48 }]}
            texte="Pas de point posé sur la carte pour cette adresse. Fiez-vous à l'adresse écrite."
          />
        )}

        <View style={[styles.hautCarte, { top: marges.top + espaces.md - 4 }]} pointerEvents="box-none">
          <BoutonRond icone={ArrowLeft} libelle="Retour" onPress={navigation.goBack} />
          {point && autorisation === 'refusee' && (
            <View style={styles.bandeauPosition}>
              <BandeauAlerte
                ton="neutre"
                icone={LocateOff}
                titre="Position non autorisée"
                action={{ titre: 'Autoriser', onPress: redemander }}
              />
            </View>
          )}
        </View>
      </Animated.View>

      {/* ── La feuille blanche ── */}
      <View style={styles.feuille}>
        {/* La poignée : tirer vers le bas agrandit la carte. Sa zone de
            toucher est bien plus large que le petit trait qu'on voit. */}
        <View
          style={styles.zonePoignee}
          {...gestes}
          accessibilityRole="adjustable"
          accessibilityLabel="Agrandir ou réduire la carte"
        >
          <View style={styles.poignee} />
        </View>

        <ScrollView contentContainerStyle={styles.contenu}>
          {/* Qui, combien, où */}
          <View style={styles.ligneNom}>
            <Text style={styles.nom}>{mission.client.nom}</Text>
            <BadgeMission mission={mission} />
          </View>

          <View style={styles.ligneInfos}>
            <BadgeExpress priorite={mission.priorite} />
            <Text style={styles.infos}>
              {mission.colis.length} colis{telephone ? ` · ${telephone}` : ''}
            </Text>
          </View>

          <View style={styles.ligneAdresse}>
            <MapPin size={20} color={couleurs.texte} strokeWidth={2} />
            <Text style={styles.adresse}>{mission.adresseLivraison}</Text>
          </View>

          {/* Ce qui s'est passé, pour une mission terminée */}
          <EncartIssue mission={mission} />

          {/* Les gestes rapides */}
          <View style={styles.tuiles}>
            {telephone && (
              <Tuile icone={Phone} libelle="Appeler" onPress={() => Linking.openURL(`tel:${telephone}`)} />
            )}
            {/* « Y aller » (le trajet tracé sur la carte) est retiré pour
                l'instant, à la demande du propriétaire du projet. Le serveur
                sait déjà le calculer (GET /missions/{id}/itineraire) et la
                carte sait le dessiner (propriété `trace`) : le jour venu, il
                suffira de remettre ici une tuile qui les relie. */}
            {/* La conversation sur CETTE livraison, toujours présente : c'est
                aussi ici qu'on demande une précision d'adresse avant de se
                déplacer pour rien. */}
            <Tuile
              icone={MessageCircle}
              libelle="Messages"
              pastille={nbNonLus}
              onPress={() => navigation.navigate('MessagesMission', { id: mission.id })}
            />
          </View>

          {/* L'argent */}
          {mission.paiementALaLivraison && nombre(mission.montantDu) > 0 && (
            <EncartArgent mission={mission} />
          )}

          {/* Les colis */}
          <Text style={styles.titreSection}>Colis à remettre ({mission.colis.length})</Text>
          <View>
            {mission.colis.map((colis) => (
              <View key={colis.id} style={styles.ligneColis}>
                <View style={styles.rondColis}>
                  <Package size={20} color={couleurs.texte} strokeWidth={2} />
                </View>
                <View style={styles.colisTexte}>
                  <Text style={styles.reference}>Colis {colis.referenceMelc}</Text>
                  <Text style={styles.nature}>{colis.natureMarchandise}</Text>
                </View>
                {montrerScan &&
                  (colis.scanneLe ? (
                    <View style={styles.scanne}>
                      <CircleCheck size={16} color={couleurs.succes} strokeWidth={2.25} />
                      <Text style={styles.texteScanne}>Scanné</Text>
                    </View>
                  ) : (
                    <Text style={styles.texteNonScanne}>Non scanné</Text>
                  ))}
              </View>
            ))}
          </View>

          {erreurAction && (
            <View style={styles.erreurAction}>
              <BandeauAlerte icone={CircleX} titre="L'action n'a pas abouti" texte={erreurAction} />
            </View>
          )}
        </ScrollView>
      </View>

      {/* ── La barre d'action ── */}
      {estEnCours(mission.statut) && (
        <View style={[styles.barreAction, { paddingBottom: marges.bottom + espaces.md - 4 }]}>
          {mission.statut === 'PROPOSEE' && (
            <>
              <View style={styles.boutonSecondaire}>
                <Bouton titre="Refuser" variante="clair" onPress={() => setRefusOuvert(true)} desactive={action} />
              </View>
              <View style={styles.boutonPrincipal}>
                <Bouton titre="Accepter" icone={Check} onPress={accepter} chargement={action} />
              </View>
            </>
          )}
          {mission.statut === 'ACCEPTEE' && (
            <View style={styles.boutonPrincipal}>
              <Bouton titre="Démarrer la livraison" icone={Play} onPress={demarrer} chargement={action} />
            </View>
          )}
          {mission.statut === 'EN_COURS' && (
            <View style={styles.boutonPrincipal}>
              <Bouton
                titre="Remettre les colis"
                icone={ChevronRight}
                iconeApres
                onPress={() => navigation.navigate('Remise', { id: mission.id })}
              />
            </View>
          )}
        </View>
      )}

      <FeuilleMotif
        visible={refusOuvert}
        titre="Refuser la mission"
        sousTitre="Indiquez le motif. Le bureau le verra."
        motifs={MOTIFS_REFUS}
        titreConfirmer="Confirmer le refus"
        envoi={action}
        onConfirmer={confirmerRefus}
        onAnnuler={() => setRefusOuvert(false)}
      />
    </View>
  );
}

// ─── Les morceaux de l'écran ────────────────────────────────────────────────

type Icone = ComponentType<{ size?: number; color?: string; strokeWidth?: number; fill?: string }>;

/** L'éclair des Express, plein, comme sur les badges. */
function ZapPlein(props: { size?: number; color?: string; strokeWidth?: number }) {
  return <Zap {...props} fill={props.color} />;
}

/** Un bouton rond et blanc posé sur la carte (retour, recentrer…). */
function BoutonRond({ icone: IconeBouton, libelle, onPress }: { icone: Icone; libelle: string; onPress: () => void }) {
  return (
    <Pressable
      style={styles.boutonRond}
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={libelle}
    >
      <IconeBouton size={22} color={couleurs.texte} strokeWidth={2} />
    </Pressable>
  );
}

/** Une des trois tuiles « Appeler / Y aller / Messages ». */
function Tuile({
  icone: IconeTuile,
  libelle,
  pastille = 0,
  actif = false,
  desactive = false,
  onPress,
}: {
  icone: Icone;
  libelle: string;
  pastille?: number;
  /** Allumée (fond noir) : ce qu'elle commande est en cours d'affichage. */
  actif?: boolean;
  desactive?: boolean;
  onPress: () => void;
}) {
  const couleur = actif ? couleurs.texteInverse : couleurs.texte;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.tuile,
        pressed && styles.tuileAppuyee,
        actif && styles.tuileActive,
      ]}
      onPress={onPress}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityState={{ selected: actif, disabled: desactive }}
    >
      <View>
        <IconeTuile size={24} color={couleur} strokeWidth={2} />
        {pastille > 0 && (
          <View style={styles.pastille}>
            <Text style={styles.textePastille}>{pastille > 9 ? '9+' : pastille}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.libelleTuile, { color: couleur }]}>{libelle}</Text>
    </Pressable>
  );
}

/**
 * L'argent de la mission : ce qu'il reste à encaisser (ou ce qui a été
 * encaissé, une fois livrée), et où en est le paiement.
 */
function EncartArgent({ mission }: { mission: Mission }) {
  const du = nombre(mission.montantDu);
  const paye = nombre(mission.montantPaye);

  // Même règle que le serveur pour un colis (Colis::statutPaiement) : rien
  // reçu → non payé ; tout reçu → payé ; entre les deux → partiel.
  const statut: StatutPaiement = paye <= 0 ? 'NON_PAYE' : paye >= du ? 'PAYE' : 'PARTIEL';
  const teinte = badgesPaiement[statut === 'NON_PAYE' ? 'non_paye' : statut === 'PARTIEL' ? 'partiel' : 'paye'];

  const livree = mission.statut === 'LIVREE';

  return (
    <View style={styles.encartArgent}>
      <Banknote size={24} color={couleurs.texte} strokeWidth={2} />
      <View style={styles.argentTexte}>
        <Text style={styles.argentLibelle}>{livree ? 'Encaissé' : 'À encaisser'}</Text>
        <Text style={styles.argentMontant}>
          {montant(livree ? mission.montantPaye : mission.montantAEncaisser)}
        </Text>
      </View>
      <View style={[styles.badgePaiement, { backgroundColor: teinte.fond }]}>
        <Text style={[styles.texteBadgePaiement, { color: teinte.texte }]}>{LIBELLES_PAIEMENT[statut]}</Text>
      </View>
    </View>
  );
}

/** Le récit d'une mission terminée : livrée, refusée ou échouée. */
function EncartIssue({ mission }: { mission: Mission }) {
  if (mission.statut === 'LIVREE') {
    const p = mission.preuves;
    const preuves = [
      `${p.colisScannes} colis ${p.colisScannes > 1 ? 'scannés' : 'scanné'}`,
      p.photo ? 'Photo' : null,
      p.signature ? 'Signature du client' : null,
    ].filter(Boolean).join(' · ');

    return (
      <Encart fond={couleurs.succesDoux}>
        <View style={styles.ligneEncart}>
          <CircleCheck size={20} color={couleurs.succesTexte} strokeWidth={2.25} />
          <Text style={[styles.titreEncart, { color: couleurs.succesTexte }]}>
            Livrée le {dateEtHeure(mission.termineeLe)}
          </Text>
        </View>
        <Text style={styles.texteEncart}>{preuves}</Text>
        <View style={styles.ligneEncart}>
          {mission.certifieeLe ? (
            <>
              <CircleCheck size={16} color={couleurs.succesTexte} strokeWidth={2} />
              <Text style={styles.noteEncart}>
                Certifiée par {mission.certifieePar?.nom ?? 'le bureau'} le {dateEtHeure(mission.certifieeLe)}
              </Text>
            </>
          ) : (
            <>
              <Clock size={16} color={couleurs.texteDoux} strokeWidth={2} />
              <Text style={styles.noteEncart}>En attente de certification par le bureau</Text>
            </>
          )}
        </View>
      </Encart>
    );
  }

  if (mission.statut === 'REFUSEE') {
    return (
      <Encart fond={couleurs.carte}>
        <View style={styles.ligneEncart}>
          <Ban size={20} color={couleurs.texte} strokeWidth={2} />
          <Text style={styles.titreEncart}>
            {mission.motifRefus ? `Motif du refus : ${mission.motifRefus}` : 'Mission refusée'}
          </Text>
        </View>
        <Text style={styles.noteEncart}>Refusée par vous le {dateEtHeure(mission.repondueLe)}</Text>
      </Encart>
    );
  }

  if (mission.statut === 'ECHOUEE') {
    // « Client absent — Sonné trois fois » : le motif coché, puis la
    // précision écrite par le livreur (voir l'écran de remise).
    const [motif, ...suite] = (mission.motifEchec ?? '').split(SEPARATEUR_MOTIF);
    const precision = suite.join(SEPARATEUR_MOTIF);
    return (
      <Encart fond={couleurs.erreurDoux}>
        <View style={styles.ligneEncart}>
          <CircleX size={20} color={couleurs.erreur} strokeWidth={2.25} />
          <Text style={[styles.titreEncart, { color: couleurs.erreur }]}>
            {motif ? `Échec : ${motif}` : 'Échec de la livraison'}
          </Text>
        </View>
        {precision !== '' && <Text style={styles.texteEncart}>« {precision} »</Text>}
        <Text style={styles.noteEncart}>Signalé le {dateEtHeure(mission.termineeLe)}</Text>
      </Encart>
    );
  }

  return null;
}

function Encart({ fond, children }: { fond: string; children: ReactNode }) {
  return <View style={[styles.encart, { backgroundColor: fond }]}>{children}</View>;
}

/** Ce qu'on voit le temps que la mission arrive : la forme de l'écran, en gris. */
function EcranSquelette({ onRetour }: { onRetour: () => void }) {
  const marges = useSafeAreaInsets();
  return (
    <View style={styles.page}>
      <View style={[styles.zoneCarte, styles.carteAbsente, { height: HAUTEUR_CARTE + marges.top }]}>
        <View style={[styles.hautCarte, { top: marges.top + espaces.md - 4 }]}>
          <BoutonRond icone={ArrowLeft} libelle="Retour" onPress={onRetour} />
        </View>
      </View>
      <View style={styles.feuille}>
        <View style={styles.zonePoignee}>
          <View style={styles.poignee} />
        </View>
        <View style={styles.contenu}>
          <View style={styles.ligneNom}>
            <View style={[styles.barre, { width: '55%', height: 24 }]} />
            <View style={[styles.barre, { width: 80, height: 24 }]} />
          </View>
          <View style={[styles.barre, { width: '45%' }]} />
          <View style={[styles.barre, { width: '75%' }]} />
          <View style={[styles.barre, { height: 64, borderRadius: arrondis.carte }]} />
          <View style={[styles.barre, { height: 64, borderRadius: arrondis.carte }]} />
          <View style={[styles.barre, { width: '35%' }]} />
          <View style={[styles.barre, { height: 44, borderRadius: arrondis.carte }]} />
          <View style={[styles.barre, { height: 44, borderRadius: arrondis.carte }]} />
        </View>
      </View>
    </View>
  );
}

const ombre = {
  elevation: 3,
  shadowColor: couleurs.encre,
  shadowOpacity: 0.12,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },
  centre: {
    flex: 1,
    justifyContent: 'center',
  },
  enteteSimple: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    padding: espaces.md - 4,
  },
  titreEnteteSimple: {
    fontSize: textes.sousTitre,
    lineHeight: interlignes.sousTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },

  // Carte
  zoneCarte: {
    backgroundColor: couleurs.fondCarte,
  },
  carteAbsente: {
    backgroundColor: couleurs.fondCarte,
    borderWidth: 0,
    borderRadius: 0,
    paddingBottom: CHEVAUCHEMENT,
  },
  hautCarte: {
    position: 'absolute',
    left: espaces.md - 4,
    right: espaces.md - 4,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaces.sm,
  },
  bandeauPosition: {
    flex: 1,
  },
  boutonRond: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: couleurs.fond,
    alignItems: 'center',
    justifyContent: 'center',
    ...ombre,
  },

  // Feuille
  feuille: {
    flex: 1,
    marginTop: -CHEVAUCHEMENT,
    backgroundColor: couleurs.fond,
    borderTopLeftRadius: arrondis.carte + 8,
    borderTopRightRadius: arrondis.carte + 8,
    overflow: 'hidden',
  },
  zonePoignee: {
    alignItems: 'center',
    paddingTop: espaces.sm + 2,
    paddingBottom: espaces.sm,
  },
  poignee: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: couleurs.bordure,
  },
  contenu: {
    padding: espaces.md,
    paddingTop: espaces.md - 4,
    gap: espaces.md - 4,
  },
  ligneNom: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: espaces.sm,
  },
  nom: {
    flex: 1,
    fontSize: textes.titre,
    lineHeight: interlignes.titre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  ligneInfos: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: espaces.sm,
  },
  infos: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },
  ligneAdresse: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaces.sm,
  },
  adresse: {
    flex: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texte,
  },

  // Tuiles
  tuiles: {
    flexDirection: 'row',
    gap: espaces.sm,
  },
  tuile: {
    flex: 1,
    alignItems: 'center',
    gap: espaces.xs + 2,
    paddingVertical: espaces.md - 4,
    borderRadius: arrondis.carte,
    backgroundColor: couleurs.carte,
  },
  tuileAppuyee: {
    backgroundColor: couleurs.carteAppuyee,
  },
  tuileActive: {
    backgroundColor: couleurs.encre,
  },
  libelleTuile: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '700',
    color: couleurs.texte,
  },
  pastille: {
    position: 'absolute',
    top: -6,
    right: -12,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: couleurs.carte,
    backgroundColor: couleurs.primaire,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textePastille: {
    color: couleurs.texteInverse,
    fontSize: 11,
    lineHeight: 13,
    fontWeight: '700',
  },

  // Argent
  encartArgent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    padding: espaces.md,
    borderRadius: arrondis.carte,
    backgroundColor: couleurs.carte,
  },
  argentTexte: {
    flex: 1,
  },
  argentLibelle: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
  argentMontant: {
    fontSize: textes.titre,
    lineHeight: interlignes.titre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  badgePaiement: {
    height: 26,
    justifyContent: 'center',
    paddingHorizontal: espaces.md - 4,
    borderRadius: 13,
  },
  texteBadgePaiement: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '500',
  },

  // Encarts d'issue
  encart: {
    gap: espaces.sm,
    padding: espaces.md,
    borderRadius: arrondis.carte,
  },
  ligneEncart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  titreEncart: {
    flex: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.texte,
  },
  texteEncart: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texte,
  },
  noteEncart: {
    flex: 1,
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },

  // Colis
  titreSection: {
    marginTop: espaces.xs,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.texte,
  },
  ligneColis: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    paddingVertical: espaces.md - 4,
    borderBottomWidth: 1,
    borderBottomColor: couleurs.bordure,
  },
  rondColis: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: couleurs.carte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colisTexte: {
    flex: 1,
  },
  reference: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.texte,
  },
  nature: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },
  scanne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.xs,
  },
  texteScanne: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '500',
    color: couleurs.succes,
  },
  texteNonScanne: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteTresDoux,
  },
  erreurAction: {
    marginTop: espaces.sm,
  },

  // Barre d'action
  barreAction: {
    flexDirection: 'row',
    gap: espaces.md - 4,
    paddingHorizontal: espaces.md,
    paddingTop: espaces.md - 4,
    borderTopWidth: 1,
    borderTopColor: couleurs.bordure,
    backgroundColor: couleurs.fond,
  },
  boutonSecondaire: {
    flex: 1,
  },
  boutonPrincipal: {
    flex: 1.6,
  },

  // Squelette
  barre: {
    height: 16,
    borderRadius: 8,
    backgroundColor: couleurs.squelette,
  },
});
