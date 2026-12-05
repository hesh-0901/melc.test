/**
 * Écran de connexion — email + mot de passe, branché sur POST /auth/login.
 *
 * Cet écran ne décide de rien : il appelle seConnecter() du contexte Auth.
 * C'est le navigateur (RootNavigator) qui, voyant qu'un utilisateur est
 * connecté, affiche l'app à la place de cet écran.
 *
 * Deux sortes d'échec, montrées différemment parce qu'elles ne demandent pas
 * le même geste au livreur :
 *   - serveur injoignable → bandeau en haut du formulaire. Ses identifiants ne
 *     sont pas en cause : il doit vérifier son réseau, pas les retaper.
 *   - identifiants refusés → les deux champs passent en rouge, avec le message
 *     du serveur dessous. C'est là qu'il doit corriger.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, EyeOff, WifiOff } from 'lucide-react-native';

import { BandeauAlerte } from '../components/BandeauAlerte';
import { Bouton } from '../components/Bouton';
import { ChampSaisie } from '../components/ChampSaisie';
import { LogoMelc } from '../components/LogoMelc';
import { useAuth } from '../contexts/AuthContext';
import { ErreurApi } from '../lib/api';
import { couleurs, espaces, interlignes, textes } from '../theme';

/**
 * Place à laisser entre le champ touché et le clavier : de quoi voir le
 * message d'erreur éventuel et le bouton « Se connecter » en entier.
 */
const ESPACE_SOUS_LE_CHAMP = 110;

type Erreur =
  | { sorte: 'reseau' }
  | { sorte: 'identifiants'; message: string };

export default function ConnexionScreen() {
  const { seConnecter } = useAuth();
  const marges = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<Erreur | null>(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);

  const formulaireRempli = email.trim() !== '' && motDePasse !== '';

  async function validerConnexion() {
    if (!formulaireRempli || envoiEnCours) return;

    setErreur(null);
    setEnvoiEnCours(true);

    try {
      await seConnecter(email.trim(), motDePasse);
      // Pas de navigation ici : le changement de session suffit à faire
      // basculer l'app vers les écrans connectés.
    } catch (e) {
      // Statut 0 : la requête n'a jamais atteint le serveur (voir lib/api.ts).
      if (e instanceof ErreurApi && e.statut === 0) {
        setErreur({ sorte: 'reseau' });
      } else {
        setErreur({
          sorte: 'identifiants',
          message: e instanceof Error ? e.message : 'Connexion impossible.',
        });
      }
      setEnvoiEnCours(false);
    }
  }

  // Dès que le livreur retouche un champ, le rouge disparaît : il est en
  // train de corriger, inutile de continuer à le lui reprocher.
  function modifier(setter: (valeur: string) => void) {
    return (valeur: string) => {
      setter(valeur);
      if (erreur?.sorte === 'identifiants') setErreur(null);
    };
  }

  const erreurIdentifiants = erreur?.sorte === 'identifiants';

  return (
    // Quand le clavier sort, l'écran défile en douceur jusqu'au champ touché,
    // et garde aussi le bouton « Se connecter » visible juste au-dessus du
    // clavier (bottomOffset) : le livreur n'a pas à fermer le clavier pour
    // le trouver.
    <KeyboardAwareScrollView
      style={styles.page}
      bottomOffset={ESPACE_SOUS_LE_CHAMP}
      contentContainerStyle={[
        styles.contenu,
        { paddingTop: marges.top + 88, paddingBottom: marges.bottom + espaces.lg },
      ]}
      // Un appui sur le bouton doit le déclencher même clavier ouvert, au
      // lieu de seulement fermer le clavier.
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.logo}>
        <LogoMelc largeur={200} />
      </View>

      <View style={styles.formulaire}>
        {erreur?.sorte === 'reseau' && (
          <BandeauAlerte
            icone={WifiOff}
            titre="Serveur injoignable"
            texte="Vérifiez votre connexion internet, puis réessayez."
          />
        )}

        <ChampSaisie
          libelle="Email"
          value={email}
          onChangeText={modifier(setEmail)}
          placeholder="votre.nom@melc.cd"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="next"
          editable={!envoiEnCours}
          erreur={erreurIdentifiants}
        />

        <ChampSaisie
          libelle="Mot de passe"
          value={motDePasse}
          onChangeText={modifier(setMotDePasse)}
          placeholder="Votre mot de passe"
          secureTextEntry={!motDePasseVisible}
          autoComplete="current-password"
          editable={!envoiEnCours}
          // Permet de valider directement depuis le clavier du téléphone.
          onSubmitEditing={validerConnexion}
          returnKeyType="go"
          erreur={erreurIdentifiants ? erreur.message : undefined}
          action={
            <Pressable
              onPress={() => setMotDePasseVisible((v) => !v)}
              hitSlop={12}
              // Libellé lu par les lecteurs d'écran (l'icône seule ne dit rien).
              accessibilityRole="button"
              accessibilityLabel={
                motDePasseVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
              }
            >
              {motDePasseVisible ? (
                <EyeOff size={22} color={couleurs.texte} strokeWidth={2} />
              ) : (
                <Eye size={22} color={couleurs.texte} strokeWidth={2} />
              )}
            </Pressable>
          }
        />

        <View style={styles.bouton}>
          <Bouton
            titre="Se connecter"
            titreChargement="Connexion…"
            onPress={validerConnexion}
            desactive={!formulaireRempli}
            chargement={envoiEnCours}
          />
        </View>
      </View>

      {/* Pas de « mot de passe oublié » ni de création de compte : c'est le
          bureau qui gère les comptes des livreurs. Cette ligne le dit, pour
          que personne ne cherche le lien. */}
      <Text style={styles.piedDePage}>Votre compte est créé par le bureau MELC.</Text>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },
  contenu: {
    // flexGrow : le pied de page descend tout en bas de l'écran quand il y a
    // de la place, et suit le défilement quand le clavier en prend.
    flexGrow: 1,
    paddingHorizontal: espaces.lg,
  },
  logo: {
    alignItems: 'center',
  },
  formulaire: {
    marginTop: espaces.xl,
    gap: espaces.lg - 4,
  },
  bouton: {
    marginTop: espaces.xs,
  },
  piedDePage: {
    marginTop: 'auto',
    paddingTop: espaces.xl,
    fontSize: textes.petit,
    lineHeight: interlignes.petit,
    color: couleurs.texteDoux,
    textAlign: 'center',
  },
});
