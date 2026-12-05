/**
 * Une conversation avec le bureau.
 *
 * Sert les DEUX sortes de fils :
 *   — avec `missionId` : le fil d'une livraison précise
 *   — sans           : le fil général du livreur, pour ce qui ne concerne
 *                      aucune livraison (panne, retard, fin de journée)
 *
 * Le livreur n'a jamais à dire qui il est : sans mission précisée, le serveur
 * lui ouvre son propre fil.
 *
 * ── Un message qui ne part pas ──
 * Sur le terrain, la connexion coupe souvent. Un message tapé ne doit jamais
 * se perdre : il s'affiche aussitôt dans le fil, grisé tant qu'il n'est pas
 * arrivé, et marqué « Non envoyé · Réessayer » si l'envoi échoue. Un appui
 * suffit pour le renvoyer, sans rien retaper.
 */

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CircleAlert, MessageSquare, Send, WifiOff } from 'lucide-react-native';

import { BandeauAlerte } from './BandeauAlerte';
import { EcranAvecClavier } from './EcranAvecClavier';
import { EtatEcran } from './EtatEcran';
import { ErreurApi, api } from '../lib/api';
import { heure, jourLisible, memeJour } from '../lib/dates';
import { echo, type Message } from '../lib/echo';
import { couleurs, espaces, interlignes, textes } from '../theme';

interface Props {
  /** Absent = le fil général du livreur connecté. */
  missionId?: string;
  /** L'identifiant du livreur, nécessaire pour écouter son canal général. */
  livreurId: string;
  /**
   * Combien de messages du bureau n'étaient pas lus à l'ouverture. Sert à
   * poser le trait « Nouveaux messages » : le serveur les marque lus dès
   * qu'on les demande, il ne peut donc plus le dire lui-même.
   */
  nonLusAuDepart?: number;
  /** Prévient les onglets qu'on vient de lire, pour éteindre la pastille. */
  onLu?: () => void;
}

/** Un message tapé ici, pas encore confirmé par le serveur. */
interface MessageLocal {
  cle: string;
  texte: string;
  creeLe: string;
  etat: 'envoi' | 'echec';
}

/** Ce que le fil affiche : les messages du serveur, puis les nôtres en attente. */
type Element =
  | { sorte: 'serveur'; message: Message }
  | { sorte: 'local'; message: MessageLocal };

export default function FilMessages({ missionId, livreurId, nonLusAuDepart = 0, onLu }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [enAttente, setEnAttente] = useState<MessageLocal[]>([]);
  const [chargement, setChargement] = useState(true);
  const [saisie, setSaisie] = useState('');
  const [horsLigne, setHorsLigne] = useState(false);

  // Mémorisé une fois pour toutes : la pastille va s'éteindre dès que le
  // serveur aura marqué les messages lus, mais le trait doit rester.
  const nouveaux = useRef(nonLusAuDepart).current;

  const refDefilement = useRef<ScrollView>(null);

  const parametre = missionId ? `?mission_id=${missionId}` : '';
  const canal = missionId ? `mission.${missionId}` : `livreur.${livreurId}`;

  // ─── L'historique ────────────────────────────────────────────────────────
  useEffect(() => {
    let annule = false;

    (async () => {
      setChargement(true);
      setHorsLigne(false);
      try {
        const r = await api.get<{ data: Message[] }>(`/messages${parametre}`);
        if (annule) return;
        setMessages(r.data);
        // Le serveur vient de les marquer comme lus.
        onLu?.();
      } catch {
        if (!annule) setHorsLigne(true);
      } finally {
        if (!annule) setChargement(false);
      }
    })();

    return () => { annule = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parametre]);

  // ─── Les messages qui arrivent ───────────────────────────────────────────
  useEffect(() => {
    const abonnement = echo()
      .private(canal)
      .listen('.message.envoye', (recu: Message) => {
        setMessages((precedents) =>
          // Celui qui écrit reçoit aussi son propre message par le canal :
          // sans ce garde-fou, il s'afficherait deux fois.
          precedents.some((m) => m.id === recu.id) ? precedents : [...precedents, recu],
        );
      });

    return () => {
      // Sans ce départ, revenir sur l'écran empilerait les écoutes et chaque
      // message s'afficherait autant de fois qu'on est passé par là.
      abonnement.stopListening('.message.envoye');
      echo().leave(canal);
    };
  }, [canal]);

  /** Envoie (ou renvoie) un message déjà posé dans le fil. */
  const expedier = useCallback(async (local: MessageLocal) => {
    setEnAttente((liste) => liste.map((m) => (m.cle === local.cle ? { ...m, etat: 'envoi' } : m)));
    try {
      const r = await api.post<{ data: Message }>('/messages', {
        ...(missionId ? { mission_id: missionId } : {}),
        texte: local.texte,
      });
      setEnAttente((liste) => liste.filter((m) => m.cle !== local.cle));
      setMessages((precedents) =>
        precedents.some((m) => m.id === r.data.id) ? precedents : [...precedents, r.data],
      );
      setHorsLigne(false);
    } catch (e) {
      // ⚠️ Le message reste dans le fil, marqué « Non envoyé ». L'effacer
      // obligerait à tout retaper, et le livreur cesserait vite d'utiliser
      // la messagerie.
      setEnAttente((liste) => liste.map((m) => (m.cle === local.cle ? { ...m, etat: 'echec' } : m)));
      if (e instanceof ErreurApi && e.statut === 0) setHorsLigne(true);
    }
  }, [missionId]);

  function envoyer() {
    const texte = saisie.trim();
    if (!texte) return;

    const local: MessageLocal = {
      cle: `local-${Date.now()}`,
      texte,
      creeLe: new Date().toISOString(),
      etat: 'envoi',
    };
    setEnAttente((liste) => [...liste, local]);
    setSaisie('');
    expedier(local);
  }

  const elements: Element[] = [
    ...messages.map((message) => ({ sorte: 'serveur' as const, message })),
    ...enAttente.map((message) => ({ sorte: 'local' as const, message })),
  ];

  // Le premier des messages non lus : on pose le trait juste avant. Ce sont
  // les derniers messages du bureau, en remontant depuis la fin du fil.
  let premierNouveau: string | null = null;
  if (nouveaux > 0) {
    let restant = nouveaux;
    for (let i = messages.length - 1; i >= 0 && restant > 0; i--) {
      if (!messages[i].duLivreur) {
        premierNouveau = messages[i].id;
        restant--;
      }
    }
  }

  const peutEnvoyer = saisie.trim() !== '';

  return (
    <EcranAvecClavier style={styles.page}>
      {horsLigne && (
        <View style={styles.bandeau}>
          <BandeauAlerte
            icone={WifiOff}
            titre="Serveur injoignable"
            texte="Les nouveaux messages arriveront au retour du réseau."
          />
        </View>
      )}

      <ScrollView
        ref={refDefilement}
        style={styles.messages}
        contentContainerStyle={[styles.messagesContenu, elements.length === 0 && styles.centre]}
        onContentSizeChange={() => refDefilement.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
      >
        {chargement ? (
          <BullesSquelette />
        ) : elements.length === 0 ? (
          horsLigne ? null : (
            <EtatEcran
              icone={MessageSquare}
              titre="Aucun message pour l'instant"
              texte={
                missionId
                  ? 'Écrivez au bureau si quelque chose vous bloque sur cette livraison.'
                  : 'Écrivez au bureau pour tout ce qui ne concerne pas une livraison.'
              }
            />
          )
        ) : (
          elements.map((element, i) => {
            const precedent = elements[i - 1];
            const nouveauJour = !precedent || !memeJour(precedent.message.creeLe, element.message.creeLe);
            const cle = element.sorte === 'serveur' ? element.message.id : element.message.cle;

            return (
              <Fragment key={cle}>
                {nouveauJour && <Separateur texte={jourLisible(element.message.creeLe)} />}
                {element.sorte === 'serveur' && element.message.id === premierNouveau && (
                  <Separateur texte="Nouveaux messages" rouge />
                )}
                {element.sorte === 'serveur' ? (
                  <Bulle
                    texte={element.message.texte}
                    deMoi={element.message.duLivreur}
                    // Qui a répondu, toujours : « le bureau » n'existe pas,
                    // c'est quelqu'un, et le livreur doit pouvoir relancer la
                    // bonne personne.
                    legende={`${element.message.duLivreur ? 'Moi' : element.message.auteur.nom} · ${heure(element.message.creeLe)}`}
                  />
                ) : (
                  <Bulle
                    texte={element.message.texte}
                    deMoi
                    attente
                    legende={element.message.etat === 'envoi' ? 'Envoi…' : undefined}
                    echec={element.message.etat === 'echec' ? () => expedier(element.message) : undefined}
                  />
                )}
              </Fragment>
            );
          })
        )}
      </ScrollView>

      <View style={styles.barreSaisie}>
        <TextInput
          style={styles.champ}
          value={saisie}
          onChangeText={setSaisie}
          placeholder="Écrire au bureau…"
          placeholderTextColor={couleurs.texteTresDoux}
          multiline
        />
        <Pressable
          style={[styles.boutonEnvoi, peutEnvoyer && styles.boutonEnvoiActif]}
          onPress={envoyer}
          disabled={!peutEnvoyer}
          accessibilityRole="button"
          accessibilityLabel="Envoyer le message"
        >
          <Send
            size={24}
            color={peutEnvoyer ? couleurs.texteInverse : couleurs.texteTresDoux}
            strokeWidth={2}
          />
        </Pressable>
      </View>
    </EcranAvecClavier>
  );
}

/**
 * Une bulle. Le livreur à droite en noir, le bureau à gauche en gris.
 *
 * `deMoi` vient du serveur (`duLivreur`) : les deux applications placent
 * ainsi les bulles selon la même règle, et une règle recopiée des deux côtés
 * finirait par diverger.
 */
function Bulle({
  texte,
  deMoi,
  legende,
  attente = false,
  echec,
}: {
  texte: string;
  deMoi: boolean;
  legende?: string;
  /** Pas encore confirmé par le serveur : la bulle est grisée. */
  attente?: boolean;
  /** Présent si l'envoi a échoué : ce qu'il faut faire pour réessayer. */
  echec?: () => void;
}) {
  return (
    <View style={[styles.rangee, { alignItems: deMoi ? 'flex-end' : 'flex-start' }]}>
      <View
        style={[
          styles.bulle,
          // Le coin pointu, en bas du côté de celui qui parle : comme le bec
          // d'une bulle de bande dessinée, il montre d'où vient le message.
          deMoi ? styles.becDroit : styles.becGauche,
          {
            backgroundColor: deMoi
              ? attente ? couleurs.texteDoux : couleurs.encre
              : couleurs.carte,
          },
        ]}
      >
        <Text style={[styles.texteBulle, { color: deMoi ? couleurs.texteInverse : couleurs.texte }]}>
          {texte}
        </Text>
      </View>

      {echec ? (
        <View style={styles.ligneEchec}>
          <CircleAlert size={14} color={couleurs.erreur} strokeWidth={2.25} />
          <Text style={styles.texteEchec}>Non envoyé · </Text>
          <Pressable onPress={echec} hitSlop={10} accessibilityRole="button">
            <Text style={[styles.texteEchec, styles.lien]}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        legende && <Text style={styles.legende}>{legende}</Text>
      )}
    </View>
  );
}

/** « Aujourd'hui », ou le trait rouge « Nouveaux messages ». */
function Separateur({ texte, rouge = false }: { texte: string; rouge?: boolean }) {
  const couleur = rouge ? couleurs.primaire : couleurs.bordure;
  return (
    <View style={styles.separateur}>
      <View style={[styles.trait, { backgroundColor: couleur }]} />
      <Text style={[styles.texteSeparateur, rouge && styles.texteSeparateurRouge]}>{texte}</Text>
      <View style={[styles.trait, { backgroundColor: couleur }]} />
    </View>
  );
}

/** La forme grise d'une conversation, le temps qu'elle arrive. */
function BullesSquelette() {
  return (
    <View style={styles.squelette}>
      {[
        { largeur: '62%', hauteur: 44, droite: false },
        { largeur: '48%', hauteur: 44, droite: true },
        { largeur: '70%', hauteur: 60, droite: false },
        { largeur: '40%', hauteur: 44, droite: true },
      ].map((b, i) => (
        <View
          key={i}
          style={[
            styles.bulleSquelette,
            { width: b.largeur as `${number}%`, height: b.hauteur, alignSelf: b.droite ? 'flex-end' : 'flex-start' },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },
  bandeau: {
    paddingHorizontal: espaces.md,
    paddingBottom: espaces.sm,
  },
  messages: {
    flex: 1,
  },
  // Mesures reprises de la maquette : 14 points entre deux messages,
  // 6 entre une bulle et sa légende.
  messagesContenu: {
    flexGrow: 1,
    padding: espaces.md,
    paddingBottom: espaces.sm,
    gap: espaces.md - 2,
  },
  centre: {
    justifyContent: 'center',
  },

  // Bulles
  rangee: {
    gap: espaces.xs + 2,
  },
  bulle: {
    maxWidth: '80%',
    paddingVertical: espaces.md - 4,
    paddingHorizontal: espaces.md,
    borderRadius: 20,
  },
  becDroit: {
    borderBottomRightRadius: 6,
  },
  becGauche: {
    borderBottomLeftRadius: 6,
  },
  texteBulle: {
    fontSize: textes.corps,
    lineHeight: interlignes.corps,
  },
  legende: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    color: couleurs.texteDoux,
  },
  ligneEchec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.xs,
  },
  texteEchec: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '700',
    color: couleurs.erreur,
  },
  lien: {
    textDecorationLine: 'underline',
  },

  // Séparateurs
  separateur: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaces.sm,
    marginVertical: espaces.xs,
  },
  trait: {
    flex: 1,
    height: 1,
  },
  texteSeparateur: {
    fontSize: textes.mini,
    lineHeight: interlignes.mini,
    fontWeight: '700',
    color: couleurs.texteDoux,
  },
  texteSeparateurRouge: {
    color: couleurs.primaire,
  },

  // Squelette
  squelette: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: espaces.md - 4,
  },
  bulleSquelette: {
    borderRadius: 18,
    backgroundColor: couleurs.squelette,
  },

  // Saisie
  barreSaisie: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espaces.sm,
    paddingVertical: espaces.md - 6,
    paddingHorizontal: espaces.md,
    borderTopWidth: 1,
    borderTopColor: couleurs.bordure,
    backgroundColor: couleurs.fond,
  },
  // 56 de haut, comme les autres champs et boutons de l'app.
  champ: {
    flex: 1,
    minHeight: 56,
    maxHeight: 130,
    borderRadius: 28,
    backgroundColor: couleurs.carte,
    paddingHorizontal: espaces.lg - 4,
    paddingTop: 17,
    paddingBottom: 17,
    fontSize: textes.corps,
    color: couleurs.texte,
  },
  boutonEnvoi: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: couleurs.carte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutonEnvoiActif: {
    backgroundColor: couleurs.primaire,
  },
});
