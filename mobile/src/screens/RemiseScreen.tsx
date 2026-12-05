/**
 * La remise chez le client, en trois étapes : scanner, photographier, faire
 * signer. Puis la clôture, avec l'encaissement s'il y a lieu.
 *
 * 💡 Pourquoi chaque étape part au serveur dès qu'elle est faite, au lieu de
 * tout envoyer à la fin : le livreur est debout devant un client, souvent sous
 * le soleil, avec un téléphone qui peut s'éteindre. S'il a scanné trois colis
 * et pris la photo, il ne doit pas avoir à tout recommencer parce que
 * l'application s'est fermée avant la signature.
 *
 * Disposition, à chaque étape : un en-tête (fermer, titre, client), la frise
 * des trois étapes, le contenu de l'étape, et en bas une barre fixe avec le
 * bouton pour avancer et le lien « Signaler un échec », toujours à portée.
 *
 * ⚠️ Les vérifications visibles ici ne protègent rien : le serveur refuse de
 * clôturer tant que les trois preuves ne sont pas réunies, et d'encaisser plus
 * que ce qui est dû (voir LivraisonController). L'écran ne fait que rendre ces
 * règles lisibles.
 */

import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
  type BarcodeType,
} from 'expo-camera';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Check,
  ChevronRight,
  CircleCheck,
  CircleX,
  CloudCheck,
  Flag,
  Image as IconeImage,
  Info,
  Keyboard,
  Package,
  RefreshCw,
  RotateCcw,
  Settings,
  WifiOff,
  X,
} from 'lucide-react-native';

import { BandeauAlerte } from '../components/BandeauAlerte';
import { Bouton } from '../components/Bouton';
import { ChampSaisie } from '../components/ChampSaisie';
import { FriseEtapes } from '../components/FriseEtapes';
import PadSignature from '../components/PadSignature';
import { ErreurApi, api } from '../lib/api';
import { LIBELLES_PAIEMENT, montant, nombre, type StatutPaiement } from '../types/colis';
import { SEPARATEUR_MOTIF, type Mission } from '../types/mission';
import type { ParamsPileMissions } from '../navigation/types';
import { arrondis, badgesPaiement, couleurs, espaces, interlignes, textes } from '../theme';

const FORMATS_CODES: BarcodeType[] = ['qr', 'code128', 'code39', 'ean13'];

/**
 * Qualité de la photo envoyée.
 *
 * Un cliché brut de téléphone pèse 3 à 5 Mo — plusieurs minutes d'attente
 * devant le client sur une connexion mobile, pour une preuve où seule la scène
 * compte. À 0,4 on tombe autour de quelques centaines de kilo-octets, largement
 * assez pour reconnaître une porte et un colis.
 */
const QUALITE_PHOTO = 0.4;

/** Les raisons d'échec les plus courantes, cochées d'un doigt. */
const MOTIFS_ECHEC = [
  'Client absent',
  'Client injoignable par téléphone',
  'Le client refuse le colis',
  'Adresse introuvable',
  'Autre motif',
];

type Etape = 'scan' | 'photo' | 'signature' | 'cloture';
type EtatPhoto = 'envoi' | 'envoyee' | 'echec';

export default function RemiseScreen() {
  const route = useRoute<RouteProp<ParamsPileMissions, 'Remise'>>();
  const navigation = useNavigation();
  const { id } = route.params;

  const [mission, setMission] = useState<Mission | null>(null);
  const [etape, setEtape] = useState<Etape>('scan');
  const [chargement, setChargement] = useState(true);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const [permission, demanderPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [scanArme, setScanArme] = useState(true);
  const [saisieOuverte, setSaisieOuverte] = useState(false);
  const [saisieManuelle, setSaisieManuelle] = useState('');

  const [photoLocale, setPhotoLocale] = useState<string | null>(null);
  const [etatPhoto, setEtatPhoto] = useState<EtatPhoto | null>(null);
  const [signature, setSignature] = useState<string | null>(null);

  const [montantRecu, setMontantRecu] = useState('');
  const [moyen, setMoyen] = useState<'CASH' | 'MOBILE_MONEY'>('CASH');

  const [vueEchec, setVueEchec] = useState(false);
  const [motifEchec, setMotifEchec] = useState<string | null>(null);
  const [precisionEchec, setPrecisionEchec] = useState('');

  const charger = useCallback(async () => {
    try {
      const r = await api.get<{ data: Mission }>(`/missions/${id}`);
      setMission(r.data);
      setMontantRecu(String(nombre(r.data.montantAEncaisser)));
      // Une photo déjà envoyée lors d'un passage précédent compte comme faite.
      if (r.data.preuves.photo) setEtatPhoto('envoyee');
      // On reprend le livreur là où il s'était arrêté plutôt que de le
      // ramener au début : c'est tout l'intérêt d'enregistrer chaque étape.
      setEtape(etapeCourante(r.data));
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Chargement impossible.');
    } finally {
      setChargement(false);
    }
  }, [id]);

  useEffect(() => { charger(); }, [charger]);

  /** Applique une action au serveur et remplace la mission par sa version à jour. */
  async function agir(action: () => Promise<{ data: Mission }>): Promise<Mission | null> {
    setOccupe(true);
    setErreur(null);
    try {
      const r = await action();
      setMission(r.data);
      return r.data;
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : "L'envoi a échoué.");
      return null;
    } finally {
      setOccupe(false);
    }
  }

  // ── Étape 1 : scanner ──

  async function scanner(reference: string) {
    const valeur = reference.trim();
    if (!valeur || occupe) {
      setScanArme(true);
      return;
    }
    const m = await agir(() =>
      api.patch<{ data: Mission }>(`/missions/${id}/scanner`, { reference: valeur }),
    );
    if (m) {
      setSaisieManuelle('');
      setSaisieOuverte(false);
    }
    // Réarmé dans tous les cas : un autre colis attend peut-être d'être lu.
    setScanArme(true);
  }

  // ── Étape 2 : la photo ──

  async function prendrePhoto() {
    if (!camera.current || occupe) return;
    try {
      const cliche = await camera.current.takePictureAsync({ quality: QUALITE_PHOTO });
      if (!cliche) return;
      setPhotoLocale(cliche.uri);
      envoyerPhoto(cliche.uri);
    } catch {
      setErreur("La photo n'a pas pu être prise. Réessayez.");
    }
  }

  /**
   * Envoie le cliché. En cas d'échec il reste affiché à l'écran : « Renvoyer la photo »
   * renvoie le MÊME cliché, sans demander au livreur de reprendre la scène.
   */
  async function envoyerPhoto(uri: string) {
    setEtatPhoto('envoi');
    setErreur(null);
    // Retenu avant l'envoi : sert au filet de sécurité plus bas.
    const avaitDejaUnePhoto = mission?.preuves.photo ?? false;
    try {
      const formulaire = new FormData();
      // React Native accepte cette forme d'objet là où le web attend un File.
      formulaire.append('photo', {
        uri,
        name: 'remise.jpg',
        type: 'image/jpeg',
      } as unknown as Blob);

      const r = await api.postFichier<{ data: Mission }>(`/missions/${id}/photo`, formulaire);
      setMission(r.data);
      setEtatPhoto('envoyee');
    } catch (e) {
      const sansReponse = e instanceof ErreurApi && e.statut === 0;

      // 💡 Filet de sécurité : « pas de réponse » ne veut pas dire « pas reçue ».
      // Sur un réseau mobile, la photo peut arriver au serveur et la réponse se
      // perdre au retour. Avant d'afficher une erreur, on demande donc au
      // serveur s'il a la photo. Seulement si la mission n'en avait aucune
      // avant : sinon on ne saurait pas si c'est l'ancienne ou la nouvelle.
      if (sansReponse && !avaitDejaUnePhoto) {
        try {
          const r = await api.get<{ data: Mission }>(`/missions/${id}`);
          if (r.data.preuves.photo) {
            setMission(r.data);
            setEtatPhoto('envoyee');
            return;
          }
        } catch {
          // Toujours injoignable : on tombe sur l'erreur ci-dessous.
        }
      }

      setEtatPhoto('echec');
      setErreur(
        sansReponse
          ? 'Vérifiez votre connexion, puis renvoyez la photo.'
          : e instanceof Error ? e.message : "La photo n'a pas pu être envoyée.",
      );
    }
  }

  function reprendrePhoto() {
    setPhotoLocale(null);
    setEtatPhoto(null);
    setErreur(null);
  }

  // ── Étape 3 : la signature ──

  async function envoyerSignature() {
    if (!signature) return;
    const m = await agir(() => api.put<{ data: Mission }>(`/missions/${id}/signature`, { signature }));
    if (m) setEtape('cloture');
  }

  // ── Clôture ──

  async function cloturer() {
    const somme = lireMontant(montantRecu) ?? 0;
    const corps: Record<string, unknown> = {};

    if (mission?.paiementALaLivraison && somme > 0) {
      corps.montant = somme;
      corps.moyen_paiement = moyen;
    }

    // De retour sur le détail, le livreur voit l'encadré vert « Livrée le… » :
    // c'est la confirmation, pas besoin d'une fenêtre de plus à fermer.
    const m = await agir(() => api.patch<{ data: Mission }>(`/missions/${id}/livrer`, corps));
    if (m) navigation.goBack();
  }

  // ── Échec ──

  async function confirmerEchec() {
    if (!motifEchec) return;
    const precision = precisionEchec.trim();
    const motif = precision ? `${motifEchec}${SEPARATEUR_MOTIF}${precision}` : motifEchec;

    const m = await agir(() => api.patch<{ data: Mission }>(`/missions/${id}/echouer`, { motif }));
    if (m) navigation.goBack();
  }

  function ouvrirEchec() {
    setErreur(null);
    setMotifEchec(null);
    setPrecisionEchec('');
    setVueEchec(true);
  }

  // ── Affichage ──

  if (chargement || !mission) {
    return (
      <View style={styles.page}>
        <Entete
          icone={X}
          titre="Remise des colis"
          sousTitre=""
          onRetour={navigation.goBack}
        />
        <View style={styles.centre}>
          {chargement ? (
            <ActivityIndicator color={couleurs.texte} size="large" />
          ) : (
            <Text style={styles.aide}>{erreur ?? 'Mission introuvable.'}</Text>
          )}
        </View>
      </View>
    );
  }

  const client = mission.client.nom;
  const lienEchec = <LienEchec onPress={ouvrirEchec} desactive={occupe} />;

  // ── La vue « Signaler un échec » ──
  if (vueEchec) {
    return (
      <View style={styles.page}>
        <Entete icone={X} titre="Signaler un échec" sousTitre={client} onRetour={() => setVueEchec(false)} />
        <Corps>
          <Text style={styles.aide}>Pourquoi la livraison n'a-t-elle pas pu se faire ?</Text>

          <View style={styles.motifs}>
            {MOTIFS_ECHEC.map((motif) => {
              const actif = motifEchec === motif;
              return (
                <Pressable
                  key={motif}
                  style={[styles.motif, actif && styles.motifActif]}
                  onPress={() => setMotifEchec(motif)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: actif }}
                >
                  <View style={[styles.radio, actif && styles.radioActif]}>
                    {actif && <View style={styles.radioPoint} />}
                  </View>
                  <Text style={[styles.texteMotif, actif && styles.texteMotifActif]}>{motif}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.libelle}>Précisez (facultatif)</Text>
          <TextInput
            style={styles.zoneTexte}
            value={precisionEchec}
            onChangeText={setPrecisionEchec}
            placeholder="Ex. : sonné trois fois, téléphone éteint."
            placeholderTextColor={couleurs.texteTresDoux}
            multiline
            maxLength={400}
          />

          {erreur && <BandeauAlerte icone={CircleX} titre="Échec non enregistré" texte={erreur} />}
        </Corps>

        <BarreBas indication="La mission passera en « Échouée ».">
          <Bouton
            titre="Confirmer l'échec"
            icone={Flag}
            variante="danger"
            onPress={confirmerEchec}
            desactive={!motifEchec}
            chargement={occupe}
          />
        </BarreBas>
      </View>
    );
  }

  // ── La clôture ──
  if (etape === 'cloture') {
    return (
      <VueCloture
        mission={mission}
        montantRecu={montantRecu}
        onMontant={setMontantRecu}
        moyen={moyen}
        onMoyen={setMoyen}
        occupe={occupe}
        erreur={erreur}
        onCloturer={cloturer}
        onRetour={navigation.goBack}
        lienEchec={lienEchec}
      />
    );
  }

  const tousScannes = mission.preuves.colisScannes >= mission.preuves.colisTotal;
  const cameraRefusee = permission !== null && !permission.granted;

  return (
    <View style={styles.page}>
      <Entete icone={X} titre="Remise des colis" sousTitre={client} onRetour={navigation.goBack} />

      <Corps>
        <FriseEtapes position={etape === 'scan' ? 0 : etape === 'photo' ? 1 : 2} />

        {/* ── Étape 1 : scanner les colis ── */}
        {etape === 'scan' && (
          <>
            {cameraRefusee ? (
              <CameraRefusee
                texte="Autorisez la caméra pour scanner, ou saisissez les codes à la main."
                peutRedemander={permission.canAskAgain}
                onAutoriser={demanderPermission}
              />
            ) : (
              <View style={[styles.cadreCamera, styles.cadreScan]}>
                {permission?.granted && (
                  <CameraView
                    style={StyleSheet.absoluteFill}
                    barcodeScannerSettings={{ barcodeTypes: FORMATS_CODES }}
                    onBarcodeScanned={(r: BarcodeScanningResult) => {
                      if (!scanArme || occupe) return;
                      setScanArme(false);
                      scanner(r.data);
                    }}
                  />
                )}
                <Viseur ligne legende="Visez le code-barres de l'étiquette" />
              </View>
            )}

            {erreur && <BandeauAlerte icone={CircleX} titre="Colis non scanné" texte={erreur} />}

            <View style={styles.enteteListe}>
              <Text style={styles.titreListe}>Colis scannés</Text>
              <Text style={styles.titreListe}>
                {mission.preuves.colisScannes} / {mission.preuves.colisTotal}
              </Text>
            </View>
            <View>
              {mission.colis.map((c) => {
                const scanne = c.scanneLe !== null;
                return (
                  <View key={c.id} style={styles.ligneColis}>
                    <View style={[styles.rondColis, scanne && styles.rondColisScanne]}>
                      {scanne ? (
                        <Check size={20} color={couleurs.texteInverse} strokeWidth={3} />
                      ) : (
                        <Package size={20} color={couleurs.texteDoux} strokeWidth={2} />
                      )}
                    </View>
                    <View style={styles.colisTexte}>
                      <Text style={styles.reference}>Colis {c.referenceMelc}</Text>
                      <Text style={styles.nature}>{c.natureMarchandise}</Text>
                    </View>
                    <Text style={scanne ? styles.texteScanne : styles.texteAScanner}>
                      {scanne ? 'Scanné' : 'À scanner'}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Le filet de sécurité : une étiquette abîmée se tape à la main. */}
            {saisieOuverte ? (
              <View style={styles.saisie}>
                <View style={styles.saisieChamp}>
                  <ChampSaisie
                    libelle="Code du colis"
                    value={saisieManuelle}
                    onChangeText={setSaisieManuelle}
                    placeholder="Ex. : 48214"
                    autoCapitalize="characters"
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={() => scanner(saisieManuelle)}
                  />
                </View>
                <Bouton
                  titre="Valider"
                  variante="encre"
                  compact
                  onPress={() => scanner(saisieManuelle)}
                  desactive={saisieManuelle.trim() === ''}
                  chargement={occupe}
                />
              </View>
            ) : (
              !tousScannes && (
                <View style={styles.centrer}>
                  <Pressable
                    style={({ pressed }) => [styles.boutonGris, pressed && styles.boutonGrisAppuye]}
                    onPress={() => setSaisieOuverte(true)}
                    accessibilityRole="button"
                  >
                    <Keyboard size={20} color={couleurs.texte} strokeWidth={2} />
                    <Text style={styles.texteBoutonGris}>Saisir un code à la main</Text>
                  </Pressable>
                </View>
              )
            )}
          </>
        )}

        {/* ── Étape 2 : la photo ── */}
        {etape === 'photo' && (
          <>
            {etatPhoto === null && (
              <Text style={styles.aide}>Photographiez les colis remis, avec le client si possible.</Text>
            )}

            {etatPhoto === null ? (
              cameraRefusee ? (
                <CameraRefusee
                  texte="Autorisez la caméra pour photographier la remise."
                  peutRedemander={permission.canAskAgain}
                  onAutoriser={demanderPermission}
                />
              ) : (
                <>
                  <View style={[styles.cadreCamera, styles.cadrePhoto]}>
                    {permission?.granted && (
                      <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" />
                    )}
                    <Viseur />
                  </View>
                  <View style={styles.centrer}>
                    <Pressable
                      style={({ pressed }) => [styles.declencheur, pressed && styles.declencheurAppuye]}
                      onPress={prendrePhoto}
                      accessibilityRole="button"
                      accessibilityLabel="Prendre la photo"
                    >
                      <View style={styles.declencheurCentre}>
                        <Camera size={26} color={couleurs.texteInverse} strokeWidth={2} />
                      </View>
                    </Pressable>
                  </View>
                </>
              )
            ) : (
              <>
                <View style={styles.apercu}>
                  {photoLocale ? (
                    <Image source={{ uri: photoLocale }} style={StyleSheet.absoluteFill} />
                  ) : (
                    <View style={styles.apercuVide}>
                      <IconeImage size={34} color={couleurs.texteDoux} strokeWidth={1.75} />
                      <Text style={styles.aide}>Photo de la remise</Text>
                    </View>
                  )}
                </View>

                {etatPhoto === 'envoi' && (
                  <View style={styles.etatPhoto}>
                    <ActivityIndicator color={couleurs.texteDoux} />
                    <Text style={styles.aide}>Envoi de la photo…</Text>
                  </View>
                )}
                {etatPhoto === 'envoyee' && (
                  <View style={styles.etatPhoto}>
                    <CloudCheck size={20} color={couleurs.succes} strokeWidth={2} />
                    <Text style={styles.textePhotoEnvoyee}>Photo envoyée au bureau</Text>
                  </View>
                )}
                {etatPhoto === 'echec' && (
                  <BandeauAlerte
                    icone={WifiOff}
                    titre="Photo non envoyée"
                    texte={erreur ?? undefined}
                  />
                )}
              </>
            )}
          </>
        )}

        {/* ── Étape 3 : la signature ── */}
        {etape === 'signature' && (
          <>
            <Text style={styles.aide}>
              Faites signer <Text style={styles.gras}>{client}</Text> avec le doigt dans le cadre.
            </Text>
            <PadSignature onChanger={setSignature} />
            {erreur && <BandeauAlerte icone={CircleX} titre="Signature non envoyée" texte={erreur} />}
          </>
        )}
      </Corps>

      {/* ── La barre du bas ── */}
      {etape === 'scan' && (
        <BarreBas
          indication={tousScannes ? undefined : `Scannez les ${mission.preuves.colisTotal} colis pour continuer.`}
          lienEchec={lienEchec}
        >
          <Bouton
            titre="Continuer vers la photo"
            icone={ChevronRight}
            iconeApres
            onPress={() => setEtape('photo')}
            desactive={!tousScannes}
          />
        </BarreBas>
      )}

      {etape === 'photo' && (
        <BarreBas lienEchec={lienEchec}>
          {etatPhoto !== null && (
            <View style={styles.deuxBoutons}>
              <View style={styles.boutonSecondaire}>
                <Bouton
                  titre="Reprendre"
                  icone={RotateCcw}
                  variante="clair"
                  onPress={reprendrePhoto}
                  desactive={etatPhoto === 'envoi'}
                />
              </View>
              <View style={styles.boutonPrincipal}>
                {/* Après un échec, « Continuer » ne mènerait nulle part : le
                    bouton principal sert alors à renvoyer le même cliché. */}
                {etatPhoto === 'echec' ? (
                  <Bouton
                    titre="Renvoyer la photo"
                    icone={RefreshCw}
                    onPress={() => photoLocale && envoyerPhoto(photoLocale)}
                    desactive={!photoLocale}
                  />
                ) : (
                  <Bouton
                    titre="Continuer"
                    icone={ChevronRight}
                    iconeApres
                    onPress={() => { setErreur(null); setEtape('signature'); }}
                    desactive={etatPhoto !== 'envoyee'}
                  />
                )}
              </View>
            </View>
          )}
        </BarreBas>
      )}

      {etape === 'signature' && (
        <BarreBas lienEchec={lienEchec}>
          <Bouton
            titre="Valider la signature"
            icone={Check}
            onPress={envoyerSignature}
            desactive={!signature}
            chargement={occupe}
          />
        </BarreBas>
      )}

    </View>
  );
}

// ─── La clôture ─────────────────────────────────────────────────────────────

/** Lit un montant tapé au clavier (« 80 », « 80,5 », « 80.5 »). Null si illisible. */
function lireMontant(texte: string): number | null {
  const propre = texte.trim().replace(',', '.');
  if (propre === '') return 0;
  const valeur = Number(propre);
  return Number.isFinite(valeur) && valeur >= 0 ? valeur : null;
}

function VueCloture({
  mission,
  montantRecu,
  onMontant,
  moyen,
  onMoyen,
  occupe,
  erreur,
  onCloturer,
  onRetour,
  lienEchec,
}: {
  mission: Mission;
  montantRecu: string;
  onMontant: (texte: string) => void;
  moyen: 'CASH' | 'MOBILE_MONEY';
  onMoyen: (moyen: 'CASH' | 'MOBILE_MONEY') => void;
  occupe: boolean;
  erreur: string | null;
  onCloturer: () => void;
  onRetour: () => void;
  lienEchec: React.ReactNode;
}) {
  const du = nombre(mission.montantAEncaisser);
  const aEncaisser = mission.paiementALaLivraison && du > 0;
  const recu = lireMontant(montantRecu);

  // Ce que le client laisse : rien, une partie, ou tout. Jamais plus que dû.
  const tropEleve = recu !== null && recu > du;
  const illisible = recu === null;
  const montantValide = !aEncaisser || (!tropEleve && !illisible);

  const statut: StatutPaiement | null =
    !aEncaisser || recu === null || tropEleve ? null
    : recu <= 0 ? 'NON_PAYE'
    : recu >= du ? 'PAYE'
    : 'PARTIEL';
  const teinte = statut
    ? badgesPaiement[statut === 'NON_PAYE' ? 'non_paye' : statut === 'PARTIEL' ? 'partiel' : 'paye']
    : null;
  const p = mission.preuves;

  return (
    <View style={styles.page}>
      <Entete icone={ArrowLeft} titre="Clôturer la livraison" sousTitre={mission.client.nom} onRetour={onRetour} />

      <Corps>
        <FriseEtapes position={3} />

        <View style={styles.encartPreuves}>
          <Text style={styles.titrePreuves}>Les 3 preuves sont réunies</Text>
          {[
            `${p.colisScannes} colis ${p.colisScannes > 1 ? 'scannés' : 'scanné'}`,
            'Photo de la remise',
            'Signature du client',
          ].map((ligne) => (
            <View key={ligne} style={styles.lignePreuve}>
              <CircleCheck size={20} color={couleurs.succes} strokeWidth={2} />
              <Text style={styles.textePreuve}>{ligne}</Text>
            </View>
          ))}
        </View>

        {aEncaisser ? (
          <>
            <View style={styles.ligneEntre}>
              <Text style={styles.titreListe}>Encaissement</Text>
              <Text style={styles.aide}>
                Montant dû <Text style={styles.gras}>{montant(mission.montantAEncaisser)}</Text>
              </Text>
            </View>

            <ChampSaisie
              libelle="Montant reçu du client"
              value={montantRecu}
              onChangeText={onMontant}
              keyboardType="decimal-pad"
              style={styles.saisieMontant}
              erreur={
                tropEleve ? `Le montant ne peut pas dépasser ${montant(mission.montantAEncaisser)}.`
                : illisible ? 'Montant illisible.'
                : undefined
              }
              action={<Text style={styles.devise}>$</Text>}
            />
            {montantValide && (
              <Text style={styles.note}>
                Paiement partiel accepté, jamais plus de {montant(mission.montantAEncaisser)}.
              </Text>
            )}

            {/* Le serveur a besoin de savoir comment l'argent est arrivé, dès
                qu'il y en a : c'est ce que le bureau rapproche en fin de journée. */}
            {recu !== null && recu > 0 && !tropEleve && (
              <View style={styles.moyens}>
                {(['CASH', 'MOBILE_MONEY'] as const).map((m) => (
                  <Pressable
                    key={m}
                    style={[styles.moyen, moyen === m && styles.moyenChoisi]}
                    onPress={() => onMoyen(m)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: moyen === m }}
                  >
                    <Text style={[styles.texteMoyen, moyen === m && styles.texteMoyenChoisi]}>
                      {m === 'CASH' ? 'Espèces' : 'Mobile Money'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {statut && teinte && (
              <View style={styles.ligneEntre}>
                <Text style={styles.texteStatut}>Statut du paiement</Text>
                <View style={[styles.badgePaiement, { backgroundColor: teinte.fond }]}>
                  <Text style={[styles.texteBadgePaiement, { color: teinte.texte }]}>
                    {LIBELLES_PAIEMENT[statut]}
                  </Text>
                </View>
              </View>
            )}
            {statut === 'PARTIEL' && recu !== null && (
              <View style={styles.ligneEntre}>
                <Text style={styles.aide}>Reste à payer</Text>
                <Text style={styles.reste}>{montant(String(du - recu))}</Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.encartInfo}>
            <Info size={20} color={couleurs.texteDoux} strokeWidth={2} />
            <Text style={styles.texteInfo}>Aucune somme à encaisser pour cette mission.</Text>
          </View>
        )}

        {erreur && <BandeauAlerte icone={CircleX} titre="Livraison non clôturée" texte={erreur} />}
      </Corps>

      <BarreBas lienEchec={lienEchec}>
        <Bouton
          titre="Clôturer la livraison"
          titreChargement="Clôture en cours…"
          icone={Check}
          onPress={onCloturer}
          desactive={!montantValide}
          chargement={occupe}
        />
      </BarreBas>
    </View>
  );
}

// ─── Les morceaux réutilisés d'une étape à l'autre ──────────────────────────

type Icone = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

function Entete({
  icone: IconeRetour,
  titre,
  sousTitre,
  onRetour,
}: {
  icone: Icone;
  titre: string;
  sousTitre: string;
  onRetour: () => void;
}) {
  const marges = useSafeAreaInsets();
  return (
    <View style={[styles.entete, { paddingTop: marges.top + espaces.sm }]}>
      <Pressable
        style={styles.boutonRetour}
        onPress={onRetour}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={IconeRetour === X ? 'Fermer' : 'Retour'}
      >
        <IconeRetour size={22} color={couleurs.texte} strokeWidth={2} />
      </Pressable>
      <View style={styles.enteteTextes}>
        <Text style={styles.titreEntete}>{titre}</Text>
        {sousTitre !== '' && <Text style={styles.sousTitreEntete}>{sousTitre}</Text>}
      </View>
    </View>
  );
}

/** Le contenu qui défile, et qui remonte en douceur quand le clavier sort. */
function Corps({ children }: { children: React.ReactNode }) {
  return (
    <KeyboardAwareScrollView
      style={styles.corps}
      contentContainerStyle={styles.contenu}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </KeyboardAwareScrollView>
  );
}

/** La barre fixée en bas : une indication, le bouton pour avancer, le lien d'échec. */
function BarreBas({
  indication,
  lienEchec,
  children,
}: {
  indication?: string;
  lienEchec?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const marges = useSafeAreaInsets();
  return (
    <View style={[styles.barreBas, { paddingBottom: marges.bottom + espaces.sm }]}>
      {indication && <Text style={styles.indication}>{indication}</Text>}
      {children}
      {lienEchec}
    </View>
  );
}

/** Toujours accessible : la livraison peut échouer à n'importe quelle étape. */
function LienEchec({ onPress, desactive }: { onPress: () => void; desactive: boolean }) {
  return (
    <Pressable
      style={styles.lienEchec}
      onPress={onPress}
      disabled={desactive}
      hitSlop={8}
      accessibilityRole="button"
    >
      <Flag size={18} color={couleurs.erreur} strokeWidth={2} />
      <Text style={styles.texteLienEchec}>Signaler un échec</Text>
    </Pressable>
  );
}

/** Les quatre coins blancs du viseur, et au besoin la ligne rouge du scanner. */
function Viseur({ ligne = false, legende }: { ligne?: boolean; legende?: string }) {
  return (
    <View style={styles.viseur} pointerEvents="none">
      <View style={[styles.coin, styles.coinHautGauche]} />
      <View style={[styles.coin, styles.coinHautDroit]} />
      <View style={[styles.coin, styles.coinBasGauche]} />
      <View style={[styles.coin, styles.coinBasDroit]} />
      {ligne && <View style={styles.ligneRouge} />}
      {legende && <Text style={styles.legende}>{legende}</Text>}
    </View>
  );
}

/**
 * La caméra a été refusée. Tant qu'Android accepte de reposer la question,
 * le bouton la repose ; après deux refus il ne le fait plus, et seule la page
 * des réglages de l'application permet de revenir en arrière.
 */
function CameraRefusee({
  texte,
  peutRedemander,
  onAutoriser,
}: {
  texte: string;
  peutRedemander: boolean;
  onAutoriser: () => void;
}) {
  return (
    <View style={styles.cameraRefusee}>
      <CameraOff size={26} color={couleurs.texte} strokeWidth={2} />
      <Text style={styles.titreListe}>Caméra non autorisée</Text>
      <Text style={[styles.aide, styles.texteCentre]}>{texte}</Text>
      <Bouton
        titre={peutRedemander ? 'Autoriser la caméra' : 'Ouvrir les réglages'}
        icone={Settings}
        variante="encre"
        compact
        onPress={peutRedemander ? onAutoriser : () => Linking.openSettings()}
      />
    </View>
  );
}

/** Reprend le livreur là où il s'était arrêté. */
function etapeCourante(m: Mission): Etape {
  if (m.preuves.colisScannes < m.preuves.colisTotal) return 'scan';
  if (!m.preuves.photo) return 'photo';
  if (!m.preuves.signature) return 'signature';
  return 'cloture';
}

const LONGUEUR_COIN = 28;
const EPAISSEUR_COIN = 3;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: couleurs.fond },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espaces.lg },
  corps: { flex: 1 },
  contenu: { padding: espaces.md, gap: espaces.md },
  gras: { fontWeight: '700', color: couleurs.texte },
  texteCentre: { textAlign: 'center' },
  centrer: { alignItems: 'center' },

  // En-tête
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    paddingHorizontal: espaces.md - 4,
    paddingBottom: espaces.sm,
  },
  boutonRetour: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: couleurs.carte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enteteTextes: { flex: 1 },
  titreEntete: {
    fontSize: textes.sousTitre,
    lineHeight: interlignes.sousTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  sousTitreEntete: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },

  // Textes
  aide: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
  },
  note: {
    marginTop: -espaces.sm,
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
  libelle: {
    marginBottom: -espaces.sm,
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '500',
    color: couleurs.texteDoux,
  },

  // Caméra
  cadreCamera: {
    borderRadius: arrondis.carte,
    backgroundColor: couleurs.fondCamera,
    overflow: 'hidden',
  },
  cadreScan: { height: 170 },
  cadrePhoto: { height: 320 },
  viseur: {
    position: 'absolute',
    top: espaces.md,
    right: espaces.md,
    bottom: espaces.md,
    left: espaces.md,
  },
  coin: {
    position: 'absolute',
    width: LONGUEUR_COIN,
    height: LONGUEUR_COIN,
    borderColor: couleurs.texteInverse,
  },
  coinHautGauche: { top: 0, left: 0, borderTopWidth: EPAISSEUR_COIN, borderLeftWidth: EPAISSEUR_COIN, borderTopLeftRadius: 8 },
  coinHautDroit: { top: 0, right: 0, borderTopWidth: EPAISSEUR_COIN, borderRightWidth: EPAISSEUR_COIN, borderTopRightRadius: 8 },
  coinBasGauche: { bottom: 0, left: 0, borderBottomWidth: EPAISSEUR_COIN, borderLeftWidth: EPAISSEUR_COIN, borderBottomLeftRadius: 8 },
  coinBasDroit: { bottom: 0, right: 0, borderBottomWidth: EPAISSEUR_COIN, borderRightWidth: EPAISSEUR_COIN, borderBottomRightRadius: 8 },
  ligneRouge: {
    position: 'absolute',
    left: espaces.md,
    right: espaces.md,
    top: '42%',
    height: 2,
    backgroundColor: couleurs.primaire,
  },
  legende: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: espaces.sm,
    textAlign: 'center',
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '500',
    color: couleurs.texteInverse,
  },
  cameraRefusee: {
    alignItems: 'center',
    gap: espaces.sm,
    padding: espaces.lg,
    borderRadius: arrondis.carte,
    backgroundColor: couleurs.carte,
  },

  // Liste des colis
  enteteListe: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: -espaces.sm,
  },
  titreListe: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.texte,
  },
  ligneColis: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    paddingVertical: espaces.sm + 2,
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
  rondColisScanne: { backgroundColor: couleurs.succes },
  colisTexte: { flex: 1 },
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
  texteScanne: {
    fontSize: textes.mini,
    fontWeight: '700',
    color: couleurs.succes,
  },
  texteAScanner: {
    fontSize: textes.mini,
    color: couleurs.texteDoux,
  },
  saisie: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espaces.sm,
  },
  saisieChamp: { flex: 1 },
  boutonGris: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
    height: 48,
    paddingHorizontal: espaces.lg - 4,
    borderRadius: 24,
    backgroundColor: couleurs.carte,
  },
  boutonGrisAppuye: { backgroundColor: couleurs.carteAppuyee },
  texteBoutonGris: {
    fontSize: textes.bouton,
    fontWeight: '700',
    color: couleurs.texte,
  },

  // Photo
  declencheur: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: couleurs.encre,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: couleurs.fond,
  },
  declencheurAppuye: { transform: [{ scale: 0.94 }] },
  declencheurCentre: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: couleurs.primaire,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apercu: {
    height: 320,
    borderRadius: arrondis.carte,
    backgroundColor: couleurs.squelette,
    overflow: 'hidden',
  },
  apercuVide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaces.sm,
  },
  etatPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  textePhotoEnvoyee: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    fontWeight: '700',
    color: couleurs.succesTexte,
  },

  // Clôture
  encartPreuves: {
    gap: espaces.sm,
    padding: espaces.md,
    borderRadius: arrondis.carte,
    backgroundColor: couleurs.succesDoux,
  },
  titrePreuves: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.succesTexte,
  },
  lignePreuve: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
  },
  textePreuve: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texte,
  },
  ligneEntre: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  saisieMontant: {
    fontSize: textes.titre,
    fontWeight: '700',
  },
  devise: {
    fontSize: textes.corps,
    color: couleurs.texteDoux,
  },
  moyens: {
    flexDirection: 'row',
    gap: espaces.sm,
  },
  moyen: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moyenChoisi: {
    borderColor: couleurs.encre,
    backgroundColor: couleurs.encre,
  },
  texteMoyen: {
    fontSize: textes.petit,
    fontWeight: '700',
    color: couleurs.texteDoux,
  },
  texteMoyenChoisi: { color: couleurs.texteInverse },
  texteStatut: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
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
  reste: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.texte,
  },
  encartInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    padding: espaces.md,
    borderRadius: arrondis.carte,
    backgroundColor: couleurs.carte,
  },
  texteInfo: {
    flex: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texte,
  },

  // Échec
  motifs: { gap: espaces.sm },
  motif: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.md - 4,
    minHeight: 52,
    paddingHorizontal: espaces.md - 2,
    borderRadius: arrondis.champ,
    backgroundColor: couleurs.carte,
  },
  motifActif: { backgroundColor: couleurs.primaireDoux },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: couleurs.texteTresDoux,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActif: { borderColor: couleurs.primaire },
  radioPoint: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: couleurs.primaire,
  },
  texteMotif: {
    flex: 1,
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texte,
  },
  texteMotifActif: { fontWeight: '700' },
  zoneTexte: {
    minHeight: 88,
    padding: espaces.md - 2,
    borderRadius: arrondis.champ,
    backgroundColor: couleurs.carte,
    fontSize: textes.corps,
    color: couleurs.texte,
    textAlignVertical: 'top',
  },

  // Barre du bas
  barreBas: {
    gap: espaces.sm + 2,
    paddingHorizontal: espaces.md,
    paddingTop: espaces.md - 4,
    borderTopWidth: 1,
    borderTopColor: couleurs.bordure,
    backgroundColor: couleurs.fond,
  },
  indication: {
    textAlign: 'center',
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
  deuxBoutons: {
    flexDirection: 'row',
    gap: espaces.md - 4,
  },
  boutonSecondaire: { flex: 1 },
  boutonPrincipal: { flex: 1.3 },
  lienEchec: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaces.sm,
    paddingVertical: espaces.xs + 2,
  },
  texteLienEchec: {
    fontSize: textes.petit,
    fontWeight: '700',
    color: couleurs.erreur,
  },
});
