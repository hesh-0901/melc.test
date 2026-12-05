/**
 * Onglet Scanner — lecture du code-barres d'un colis.
 *
 * Deux façons de trouver un colis, volontairement gardées toutes les deux :
 *   - la caméra, pour aller vite quand l'étiquette est lisible ;
 *   - la saisie manuelle, qui reste le filet de sécurité quand l'étiquette est
 *     abîmée, mal imprimée, ou que la caméra refuse d'accrocher.
 *
 * Dans les deux cas, on ouvre la MISSION qui contient ce colis.
 *
 * ⚠️ Le scanner d'un livreur est volontairement aveugle au reste de
 * l'entrepôt : il ne reconnaît que les colis de ses propres missions. Scanner
 * l'étiquette d'un colis qui ne lui est pas confié affiche « Ce colis ne vous
 * est pas assigné » — et c'est précisément la réponse qu'il attend quand il
 * charge son véhicule.
 */

import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
  type BarcodeType,
  type PermissionResponse,
} from 'expo-camera';
import {
  Camera,
  CameraOff,
  MessageSquare,
  PackageX,
  RefreshCw,
  Search,
  Settings,
  WifiOff,
} from 'lucide-react-native';

import { BandeauAlerte } from '../components/BandeauAlerte';
import { Bouton } from '../components/Bouton';
import { ChampSaisie } from '../components/ChampSaisie';
import { ErreurApi, api } from '../lib/api';
import type { Mission } from '../types/mission';
import type { ParamsOnglets } from '../navigation/types';
import { arrondis, couleurs, espaces, hauteurs, interlignes, textes } from '../theme';

/**
 * Formats de codes-barres reconnus.
 *
 * On restreint volontairement la liste : moins de formats à tester, plus la
 * lecture est rapide et moins elle se trompe. `code128` est le format habituel
 * des étiquettes de transport, `qr` sert aux étiquettes plus récentes.
 */
const FORMATS_CODES: BarcodeType[] = ['qr', 'code128', 'code39', 'ean13'];

/** Ce qui peut empêcher d'ouvrir un colis. */
type Probleme =
  | { sorte: 'pasAssigne'; code: string }
  | { sorte: 'reseau'; code: string }
  | { sorte: 'serveur'; message: string };

export default function ScannerScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<ParamsOnglets>>();
  const marges = useSafeAreaInsets();

  const [permission, demanderPermission] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [probleme, setProbleme] = useState<Probleme | null>(null);
  const [rechercheEnCours, setRechercheEnCours] = useState(false);

  // Clavier ouvert, la caméra rétrécit : le champ et la réponse restent
  // visibles au-dessus du clavier, sans avoir à faire défiler.
  const [saisieActive, setSaisieActive] = useState(false);

  // La caméra déclenche onBarcodeScanned en continu, plusieurs fois par
  // seconde, tant que le code reste dans le cadre. Sans ce verrou on
  // empilerait des dizaines de navigations vers le même colis.
  const [scanArme, setScanArme] = useState(true);

  // Au retour sur cet onglet (après avoir consulté un colis), on réarme la
  // caméra pour pouvoir scanner le suivant.
  useFocusEffect(
    useCallback(() => {
      setScanArme(true);
      setProbleme(null);
    }, []),
  );

  /**
   * Cherche le colis scanné parmi les missions du livreur et ouvre la mission
   * qui le contient.
   *
   * 💡 Pourquoi chercher dans les missions plutôt que dans les colis : un
   * livreur n'a que quelques missions, et l'API les renvoie déjà avec leurs
   * colis. Une seule requête suffit donc, et surtout la réponse à sa vraie
   * question — « ce colis est-il pour moi ? » — est immédiate et sans
   * ambiguïté. Interroger la liste des colis donnerait le même résultat, le
   * serveur la restreignant à ses missions, mais sans dire DANS QUELLE mission
   * ranger le colis.
   */
  async function ouvrirColis(valeur: string): Promise<boolean> {
    const recherche = valeur.trim().toUpperCase();
    if (!recherche || rechercheEnCours) return false;

    setRechercheEnCours(true);
    setProbleme(null);

    try {
      const reponse = await api.get<{ data: Mission[] }>('/missions');

      const mission = reponse.data.find((m) =>
        m.colis.some((c) => c.referenceMelc.toUpperCase() === recherche),
      );

      if (!mission) {
        setProbleme({ sorte: 'pasAssigne', code: valeur.trim() });
        return false;
      }

      setCode('');
      // Le détail vit dans l'onglet Mission : on vise l'écran à l'intérieur.
      navigation.navigate('Mission', {
        screen: 'DetailMission',
        params: { id: mission.id },
      });
      return true;
    } catch (e) {
      setProbleme(
        e instanceof ErreurApi && e.statut === 0
          ? { sorte: 'reseau', code: valeur.trim() }
          : { sorte: 'serveur', message: e instanceof Error ? e.message : 'La recherche a échoué.' },
      );
      return false;
    } finally {
      setRechercheEnCours(false);
    }
  }

  function saisirCode(valeur: string) {
    setCode(valeur);
    // On efface la réponse précédente dès que le livreur corrige sa saisie.
    setProbleme(null);
  }

  async function codeLu({ data }: BarcodeScanningResult) {
    if (!scanArme) return;

    // On désarme immédiatement : que le colis soit trouvé ou non, on ne veut
    // pas relire le même code en boucle pendant que la requête est en vol.
    setScanArme(false);

    if (!(await ouvrirColis(data))) {
      // Colis inconnu ou réseau en panne : on recopie le code lu dans le champ
      // pour que le livreur voie ce qui a été scanné et puisse le corriger.
      setCode(data);
    }
  }

  return (
    <KeyboardAwareScrollView
      style={styles.page}
      contentContainerStyle={[styles.contenu, { paddingTop: marges.top + espaces.lg }]}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <Text style={styles.titre}>Scanner</Text>
      <Text style={styles.sousTitre}>Lisez l'étiquette d'un colis.</Text>

      <ZoneCamera
        permission={permission}
        demanderPermission={demanderPermission}
        scanArme={scanArme}
        onCodeLu={codeLu}
        reduite={saisieActive}
      />

      <View style={styles.ligneSaisie}>
        <View style={styles.champ}>
          <ChampSaisie
            libelle="Ou saisir le code du colis"
            value={code}
            onChangeText={saisirCode}
            placeholder="ex : 48213"
            autoCapitalize="characters"
            autoCorrect={false}
            onSubmitEditing={() => ouvrirColis(code)}
            onFocus={() => setSaisieActive(true)}
            onBlur={() => setSaisieActive(false)}
            returnKeyType="search"
          />
        </View>
        <Pressable
          style={({ pressed }) => [styles.boutonChercher, pressed && styles.boutonChercherAppuye]}
          disabled={rechercheEnCours || code.trim() === ''}
          onPress={() => ouvrirColis(code)}
          accessibilityRole="button"
          accessibilityLabel="Chercher le colis"
        >
          {rechercheEnCours ? (
            <ActivityIndicator color={couleurs.texteInverse} />
          ) : (
            <Search size={22} color={couleurs.texteInverse} strokeWidth={2.25} />
          )}
        </Pressable>
      </View>

      {probleme?.sorte === 'pasAssigne' && (
        <View style={styles.pasAssigne}>
          <View style={styles.ligneTitre}>
            <View style={styles.rondIcone}>
              <PackageX size={22} color={couleurs.erreur} strokeWidth={2} />
            </View>
            <Text style={styles.titreProbleme}>Ce colis ne vous est pas assigné</Text>
          </View>
          <Text style={styles.texteProbleme}>
            Le colis {probleme.code} ne fait partie d'aucune de vos missions. En cas de doute,
            écrivez au bureau.
          </Text>
          <Bouton
            titre="Écrire au bureau"
            icone={MessageSquare}
            variante="clair"
            onPress={() => navigation.navigate('Messages', { screen: 'FilGeneral' })}
          />
        </View>
      )}

      {probleme?.sorte === 'reseau' && (
        <BandeauAlerte
          icone={WifiOff}
          titre="Serveur injoignable"
          texte="Impossible de vérifier ce colis."
          action={{ titre: 'Réessayer', icone: RefreshCw, onPress: () => ouvrirColis(probleme.code) }}
        />
      )}

      {probleme?.sorte === 'serveur' && (
        <BandeauAlerte icone={WifiOff} titre="Recherche impossible" texte={probleme.message} />
      )}
    </KeyboardAwareScrollView>
  );
}

/**
 * Le cadre caméra, et ses états :
 *   - on ne sait pas encore si on a le droit → cadre noir, en attendant ;
 *   - jamais demandé (ou redemandable) → on explique, et on demande ;
 *   - refusé pour de bon → seule la page des réglages Android peut le rendre ;
 *   - accordé → le vrai flux vidéo, avec le viseur.
 */
function ZoneCamera({
  permission,
  demanderPermission,
  scanArme,
  onCodeLu,
  reduite,
}: {
  permission: PermissionResponse | null;
  demanderPermission: () => void;
  scanArme: boolean;
  onCodeLu: (resultat: BarcodeScanningResult) => void;
  reduite: boolean;
}) {
  if (permission && !permission.granted) {
    const redemandable = permission.canAskAgain;
    return (
      <View style={styles.permission}>
        <View style={styles.rondBlanc}>
          {redemandable ? (
            <Camera size={26} color={couleurs.texte} strokeWidth={2} />
          ) : (
            <CameraOff size={26} color={couleurs.texte} strokeWidth={2} />
          )}
        </View>
        <Text style={styles.titrePermission}>
          {redemandable ? 'Autoriser la caméra' : 'Accès à la caméra refusé'}
        </Text>
        <Text style={styles.textePermission}>
          {redemandable
            ? "La caméra sert à lire le code-barres des étiquettes et à photographier les remises. Aucune photo n'est prise sans votre action."
            : 'Saisissez le code à la main, ou autorisez la caméra dans les réglages Android.'}
        </Text>
        <Bouton
          titre={redemandable ? 'Autoriser la caméra' : 'Ouvrir les réglages'}
          icone={redemandable ? undefined : Settings}
          variante="encre"
          compact
          onPress={redemandable ? demanderPermission : () => Linking.openSettings()}
        />
      </View>
    );
  }

  return (
    <View style={[styles.cadreCamera, { height: reduite ? 136 : 270 }]}>
      {permission?.granted && (
        <CameraView
          style={StyleSheet.absoluteFill}
          barcodeScannerSettings={{ barcodeTypes: FORMATS_CODES }}
          // Désarmé : on coupe l'écoute plutôt que d'ignorer les lectures.
          onBarcodeScanned={scanArme ? onCodeLu : undefined}
        />
      )}
      <View style={styles.viseur} pointerEvents="none">
        <View style={[styles.coin, styles.coinHautGauche]} />
        <View style={[styles.coin, styles.coinHautDroit]} />
        <View style={[styles.coin, styles.coinBasGauche]} />
        <View style={[styles.coin, styles.coinBasDroit]} />
        <View style={styles.ligneRouge} />
      </View>
      <Text style={styles.legende}>Placez le code-barres dans le cadre</Text>
    </View>
  );
}

const LONGUEUR_COIN = 34;
const EPAISSEUR_COIN = 3;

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

  // Caméra
  cadreCamera: {
    borderRadius: arrondis.carte + 4,
    backgroundColor: couleurs.fondCamera,
    overflow: 'hidden',
  },
  viseur: {
    position: 'absolute',
    top: espaces.md,
    right: espaces.md,
    bottom: 44,
    left: espaces.md,
  },
  coin: {
    position: 'absolute',
    width: LONGUEUR_COIN,
    height: LONGUEUR_COIN,
    borderColor: couleurs.texteInverse,
  },
  coinHautGauche: { top: 0, left: 0, borderTopWidth: EPAISSEUR_COIN, borderLeftWidth: EPAISSEUR_COIN, borderTopLeftRadius: 10 },
  coinHautDroit: { top: 0, right: 0, borderTopWidth: EPAISSEUR_COIN, borderRightWidth: EPAISSEUR_COIN, borderTopRightRadius: 10 },
  coinBasGauche: { bottom: 0, left: 0, borderBottomWidth: EPAISSEUR_COIN, borderLeftWidth: EPAISSEUR_COIN, borderBottomLeftRadius: 10 },
  coinBasDroit: { bottom: 0, right: 0, borderBottomWidth: EPAISSEUR_COIN, borderRightWidth: EPAISSEUR_COIN, borderBottomRightRadius: 10 },
  ligneRouge: {
    position: 'absolute',
    left: espaces.md,
    right: espaces.md,
    top: '50%',
    height: 2,
    backgroundColor: couleurs.primaire,
  },
  legende: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: espaces.md - 2,
    textAlign: 'center',
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '500',
    color: couleurs.texteInverse,
  },

  // Autorisation
  permission: {
    alignItems: 'center',
    gap: espaces.sm + 2,
    paddingHorizontal: espaces.lg,
    paddingVertical: espaces.lg,
    borderRadius: arrondis.carte + 4,
    backgroundColor: couleurs.carte,
  },
  rondBlanc: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: couleurs.fond,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titrePermission: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    fontWeight: '700',
    color: couleurs.texte,
  },
  textePermission: {
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
    textAlign: 'center',
  },

  // Saisie
  ligneSaisie: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espaces.sm,
  },
  champ: {
    flex: 1,
  },
  boutonChercher: {
    width: hauteurs.champ,
    height: hauteurs.champ,
    borderRadius: hauteurs.champ / 2,
    backgroundColor: couleurs.encre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutonChercherAppuye: {
    backgroundColor: couleurs.encreAppuyee,
  },

  // Colis pas assigné
  pasAssigne: {
    gap: espaces.md - 4,
    padding: espaces.md,
    borderRadius: arrondis.carte + 4,
    backgroundColor: couleurs.erreurDoux,
  },
  ligneTitre: {
    flexDirection: 'row',
    alignItems: 'center',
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
  titreProbleme: {
    flex: 1,
    fontSize: textes.sousTitre,
    lineHeight: interlignes.sousTitre,
    fontWeight: '700',
    color: couleurs.texte,
  },
  texteProbleme: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
    color: couleurs.texte,
  },
});
