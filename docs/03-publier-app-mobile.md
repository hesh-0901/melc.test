# Guide 3 — Publier l'app mobile et la mettre à jour

Les guides 1 et 2 ont mis le **serveur** en ligne. Celui-ci met l'**app
Android** en ligne, en deux temps :

| Temps | Ce que fait l'app | Comment elle arrive sur le téléphone |
|-------|-------------------|--------------------------------------|
| **1. Aujourd'hui** | Données de démonstration, aucun serveur | Compilation complète + dépôt sur le Play Store |
| **2. Plus tard** | Vraies données de `api.melcexpress.com` | **Mise à jour à distance, en une commande** |

Le temps 2 ne repassera **pas** par Google : pas de nouvelle compilation, pas
de validation, pas d'attente. À condition d'avoir préparé le terrain
maintenant — c'est tout l'objet de la partie 2 de ce guide, et c'est la seule
étape qu'il ne faut surtout pas sauter.

Compte **3 à 5 heures** pour la première publication, dont beaucoup d'attente
passive (les compilations tournent sur les serveurs d'Expo, pas sur ton
ordinateur). Les mises à jour suivantes prendront **2 minutes**.

---

## Sommaire

- [Comment lire ce guide](#comment-lire-ce-guide)
- [Partie 0 — Le plan d'ensemble](#partie-0--le-plan-densemble)
- [Partie 1 — Préparer ton poste](#partie-1--préparer-ton-poste)
- [Partie 2 — Installer le système de mise à jour](#partie-2--installer-le-système-de-mise-à-jour)
- [Partie 3 — Écrire eas.json](#partie-3--écrire-easjson)
- [Partie 4 — Vérifier app.json](#partie-4--vérifier-appjson)
- [Partie 5 — La compilation d'essai](#partie-5--la-compilation-dessai)
- [Partie 6 — La compilation Play Store](#partie-6--la-compilation-play-store)
- [Partie 7 — La clé de signature](#partie-7--la-clé-de-signature)
- [Partie 8 — Préparer la fiche Play Store](#partie-8--préparer-la-fiche-play-store)
- [Partie 9 — Déposer sur la piste « test interne »](#partie-9--déposer-sur-la-piste--test-interne-)
- [Partie 10 — Installer depuis le Play Store](#partie-10--installer-depuis-le-play-store)
- [Partie 11 — Brancher les vraies données](#partie-11--brancher-les-vraies-données)
- [Partie 12 — Quand la mise à jour à distance ne suffit pas](#partie-12--quand-la-mise-à-jour-à-distance-ne-suffit-pas)
- [Partie 13 — Passer au grand public](#partie-13--passer-au-grand-public)
- [Fiche de secours](#fiche-de-secours--je-suis-bloqué)
- [Mémo des commandes](#mémo-des-commandes)

---

## Comment lire ce guide

Toutes les commandes se lancent **depuis le dossier `mobile/`** de ton projet,
sur ton ordinateur :

```bash
cd ~/Projects/Melc/mobile
```

Aucune commande ne touche au serveur Hetzner. Ici, tout se passe entre ton
ordinateur, les serveurs d'Expo et la Play Console.

On écrit `npx eas-cli` partout plutôt que `eas` : `npx` va chercher l'outil
tout seul, tu n'as rien à installer globalement et tu utilises toujours une
version à jour.

Chaque partie se termine par une vérification. Ne passe à la suivante que si
le ✅ est vert.

---

## Partie 0 — Le plan d'ensemble

### Ce qu'il y a dans une app Expo

Ton app est faite de deux couches superposées :

```
┌─────────────────────────────────────────┐
│  Ton code : écrans, logique, textes     │  ← JavaScript / TypeScript
│  (src/screens, src/lib, src/config.ts)  │     change souvent
├─────────────────────────────────────────┤
│  La coquille native Android             │  ← compilée une fois
│  (Expo, React Navigation, SecureStore)  │     change rarement
└─────────────────────────────────────────┘
```

La **coquille** est ce que Google valide et distribue. La couche du **haut**,
c'est ton travail quotidien.

### Les deux façons de mettre à jour

| | Mise à jour à distance | Nouvelle version Play Store |
|---|---|---|
| Ce qu'elle remplace | La couche du haut uniquement | Les deux couches |
| Commande | `npx eas-cli update` | `npx eas-cli build` + dépôt |
| Validation Google | Aucune | Quelques heures à 3 jours |
| Délai pour l'utilisateur | Prochain lancement de l'app | Quand il accepte dans le Play Store |
| Exemples | Corriger un texte, changer une couleur, **brancher la vraie API** | Ajouter la caméra, changer l'icône, monter de version Expo |

Le passage aux vraies données ne touche que `src/config.ts` et les écrans :
**c'est du JavaScript**, donc colonne de gauche.

### La pièce à poser maintenant

Une app Expo ne sait pas chercher de mise à jour à distance par défaut. Il
faut lui installer un module, `expo-updates`, qui est le petit facteur qui va
demander « y a-t-il du nouveau ? » à chaque lancement.

Et ce module doit être **présent dans la coquille**. Comme la coquille se
compile une fois pour toutes et que seul Google peut la remplacer :

> **Si tu publies sans `expo-updates`, il faudra une compilation complète et
> une validation Google pour la moindre virgule corrigée — pendant toute la
> vie de cette version.**

D'où l'ordre du guide : on installe le facteur (partie 2) **avant** de
compiler (partie 6).

### ✅ Vérification

Tu sais répondre à : « pourquoi installer `expo-updates` avant de compiler et
pas après ? »

---

## Partie 1 — Préparer ton poste

### 1a. Créer le compte Expo

Va sur [expo.dev](https://expo.dev) et crée un compte (gratuit). Note tes
identifiants dans ton gestionnaire de mots de passe : ce compte détiendra la
**clé de signature** de ton app, voir partie 7.

### 1b. Se connecter depuis le terminal

```bash
cd ~/Projects/Melc/mobile
npx eas-cli login
```

Il demande ton email et ton mot de passe Expo. C'est à faire une seule fois ;
la connexion reste enregistrée sur ton ordinateur.

### 1c. Rattacher le projet à ton compte

```bash
npx eas-cli init
```

Cette commande crée le projet côté Expo et écrit son identifiant dans
`app.json`, sous `expo.extra.eas.projectId`. Réponds « oui » quand il propose
de créer le projet.

### ✅ Vérification

```bash
npx eas-cli whoami
```

Affiche ton nom d'utilisateur Expo. Et `app.json` contient maintenant un bloc
`extra.eas.projectId`.

---

## Partie 2 — Installer le système de mise à jour

**C'est la partie décisive du guide.**

### 2a. Installer le module

```bash
npx expo install expo-updates
```

On utilise `npx expo install` et non `npm install` : Expo choisit
automatiquement la version compatible avec ton SDK 57. Avec `npm install`, tu
récupérerais une version trop récente qui casserait la compilation.

### 2b. Le configurer

```bash
npx eas-cli update:configure
```

Cette commande écrit dans `app.json` l'adresse où l'app ira chercher ses mises
à jour. Tu devrais voir apparaître quelque chose comme :

```json
"updates": {
  "url": "https://u.expo.dev/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

### 2c. Fixer la « version d'exécution »

Ouvre `app.json` et ajoute cette ligne dans le bloc `expo`, à côté de
`version` :

```json
"runtimeVersion": { "policy": "fingerprint" }
```

**À quoi ça sert.** C'est la sécurité qui empêche l'accident le plus grave du
système : envoyer du JavaScript moderne à une vieille coquille qui ne sait pas
l'exécuter — l'app plante au démarrage, chez tout le monde, et tu ne peux plus
rien corriger à distance puisqu'elle ne démarre plus.

Avec la politique `fingerprint`, Expo calcule une empreinte de ta coquille
native. Si tu ne changes que du JavaScript, l'empreinte reste identique et la
mise à jour part. Si tu as touché au natif (ajouté la caméra, par exemple),
l'empreinte change et Expo **refuse d'envoyer** la mise à jour en te disant
qu'il faut recompiler. C'est exactement le garde-fou qu'il te faut.

### ✅ Vérification

Ton `app.json` contient les trois choses : `extra.eas.projectId`,
`updates.url`, et `runtimeVersion`. Et `expo-updates` apparaît dans les
`dependencies` de `package.json`.

---

## Partie 3 — Écrire eas.json

Crée le fichier `mobile/eas.json` avec ce contenu :

```json
{
  "cli": {
    "version": ">= 12.0.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "channel": "production",
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

### Ce que chaque morceau veut dire

**`appVersionSource: "remote"`** — c'est Expo qui tient le compteur de version
Android, pas toi. Tu ne peux plus te tromper en oubliant de l'incrémenter, ce
qui est l'erreur numéro un des dépôts refusés.

**Les trois profils** sont trois façons de compiler la même app :

| Profil | Produit | Sert à |
|--------|---------|--------|
| `development` | App de développement | Coder au jour le jour (tu n'en auras pas besoin ici) |
| `preview` | Un fichier `.apk` | S'installer directement sur un téléphone, sans passer par le Store |
| `production` | Un fichier `.aab` | Le dépôt sur le Play Store |

**`.apk` contre `.aab`** : l'APK s'installe à la main sur un téléphone,
l'AAB non — c'est un format que seul Google sait ouvrir, pour découper l'app
et n'envoyer à chaque téléphone que ce qui le concerne. Le Play Store exige
l'AAB. D'où deux profils.

**`channel`** — l'étiquette qui relie une app installée à un flux de mises à
jour. Une app compilée avec `"channel": "production"` n'écoutera que les
mises à jour envoyées sur ce canal. C'est ce qui te permettra plus tard de
tester une mise à jour sur `preview` sans toucher aux téléphones de tes
livreurs.

**`autoIncrement: true`** — à chaque compilation de production, Expo augmente
tout seul le numéro de version Android.

### ✅ Vérification

```bash
npx eas-cli build:configure
```

S'il te répond que le projet est déjà configuré, c'est bon. Le fichier
`eas.json` est valide.

---

## Partie 4 — Vérifier app.json

Trois champs comptent avant de compiler.

**`android.package`** — c'est `cd.melc.express` chez toi. C'est l'identifiant
unique de ton app dans tout l'écosystème Android.

> ⚠️ Une fois la première version déposée, **cet identifiant est gravé pour
> toujours**. Le changer signifie repartir d'une app vide, sans les
> téléchargements ni les avis, et tes utilisateurs devraient désinstaller puis
> réinstaller. C'est le dernier moment pour en changer d'avis.

**`version`** — `"1.0.0"`, le numéro que voient tes utilisateurs. Tu le montes
quand tu veux, à la main.

**`versionCode`** — ne l'écris pas. Avec `appVersionSource: "remote"`, Expo
s'en charge.

### ✅ Vérification

```bash
npx expo config --type public | grep -E "package|version|runtimeVersion"
```

Tu dois voir `cd.melc.express`, `1.0.0` et la politique `fingerprint`.

---

## Partie 5 — La compilation d'essai

Avant de mobiliser la Play Console, on vérifie que l'app compile et tourne
vraiment sur un téléphone. Cette étape évite de découvrir un problème après
avoir rempli quinze formulaires Google.

```bash
npx eas-cli build --platform android --profile preview
```

**La première fois, il pose deux questions.** Il demande s'il doit générer une
clé de signature (« Generate a new Android Keystore? ») : réponds **oui**. Il
fait le travail et garde la clé sur ton compte Expo — voir partie 7.

Puis il envoie ton code sur les serveurs d'Expo et compile. **Compte 10 à
25 minutes**, plus le temps d'attente en file s'il y a du monde sur le palier
gratuit. Tu peux fermer le terminal, la compilation continue ; le lien de
suivi reste disponible sur [expo.dev](https://expo.dev).

À la fin, il affiche un lien de téléchargement et un QR code. Ouvre le lien
depuis le navigateur de ton téléphone Android, télécharge le `.apk`, et
autorise l'installation depuis une source inconnue quand Android le demande.

### ✅ Vérification

L'app s'ouvre sur ton téléphone. Tu te connectes avec un compte **livreur**
de la vraie base (créé au back-office, page Équipe), tu vois les onglets
Mission, Scanner, Bureau et Profil, et les missions qui lui sont assignées.

> Historique : jusqu'à la version 1.0, l'app avait un mode démonstration hors
> ligne (`agent@melc.cd`, n'importe quel mot de passe). Depuis la 1.1.0, elle
> parle toujours au vrai serveur.

Si l'app plante au démarrage, ne va pas plus loin : le problème sera identique
en production. Regarde les journaux avec un téléphone branché en USB
(`npx react-native log-android`) ou reviens me voir avec le message d'erreur.

---

## Partie 6 — La compilation Play Store

```bash
npx eas-cli build --platform android --profile production
```

Même attente. Cette fois le résultat est un fichier `.aab`. Télécharge-le
depuis le lien affiché et range-le quelque part de retrouvable, par exemple
`~/Téléchargements/melc-1.0.0.aab`.

### ✅ Vérification

Tu as un fichier `.aab` d'environ 40 à 80 Mo sur ton disque. Sur
[expo.dev](https://expo.dev), ta compilation est marquée « finished ».

---

## Partie 7 — La clé de signature

Prends deux minutes pour cette partie, elle protège deux ans de travail.

Android exige que chaque app soit signée par une clé cryptographique. Cette
clé **est** l'identité de ton app : Android n'accepte une mise à jour que si
elle est signée par la même clé que la version installée.

> **Si tu perds cette clé, tu ne peux plus jamais publier de mise à jour de
> MELC Express.** Il faut republier sous un autre identifiant, et faire
> réinstaller tout le monde.

Tu as deux filets de sécurité, garde les deux :

**1. Expo détient la clé.** Elle est sur ton compte, liée à ton projet. Fais
une copie locale, une fois, et range-la hors de ton ordinateur (clé USB,
coffre-fort de mots de passe) :

```bash
npx eas-cli credentials
```

Choisis Android → `production` → Keystore → *Download*. Ne mets **jamais** ce
fichier dans Git : il est déjà exclu par `.gitignore`, ne l'y force pas.

**2. Google en garde une copie.** À l'activation de « Signature d'application
Play » (proposée automatiquement au premier dépôt), Google conserve la clé
maîtresse. Même si tu perds la tienne, le support Google peut te rendre la
main. **Accepte cette option.**

### ✅ Vérification

Le fichier `.jks` (ou `.keystore`) est sauvegardé ailleurs que sur ton
ordinateur de travail, et son mot de passe est noté avec.

---

## Partie 8 — Préparer la fiche Play Store

Rassemble ces éléments avant d'ouvrir la Play Console, tu iras trois fois plus
vite.

### Les fichiers

| Élément | Format exact |
|---------|--------------|
| Icône | PNG **512 × 512** px, carré, sans transparence |
| Image de bannière | PNG ou JPEG **1024 × 500** px |
| Captures d'écran | **2 minimum**, prises sur ton téléphone (partie 5) |

Pour l'icône 512, agrandis `mobile/assets/icon.png`. Pour les captures :
bouton volume bas + bouton marche simultanément sur ton téléphone, puis
récupère les images.

### Les textes

| Champ | Limite | Suggestion |
|-------|--------|------------|
| Nom | 30 caractères | `MELC Express` |
| Description courte | 80 caractères | `Suivi des colis et livraisons entre la Chine et Lubumbashi.` |
| Description complète | 4000 caractères | Reprends les textes de ton site vitrine |

> 📁 Tout est déjà rédigé et prêt à coller dans `mobile/play-store/` :
> `fiche-play-store.md` (tous les textes et toutes les réponses aux
> déclarations), `icone-512.png` et `banniere-1024x500.png`.

### La politique de confidentialité

**Obligatoire**, c'est une page web publique. Ton site vitrine est l'endroit
naturel : `melcexpress.com/confidentialite`. Elle doit dire quelles données
l'app collecte, pourquoi, et comment un utilisateur demande leur suppression.

La page existe : `site/src/pages/Confidentialite.tsx`, servie à
`melcexpress.com/confidentialite` dès que le site est redéployé. Elle décrit
ce que l'app fait vraiment (compte, missions, preuves, messages ; position
utilisée mais jamais envoyée). **À relire à chaque fois que l'app se met à
traiter une donnée de plus.**

### Les déclarations

La Play Console te fera remplir une section « Contenu de l'application » :
questionnaire de classification, formulaire « Sécurité des données », public
cible, présence de publicité (non). Compte 30 à 45 minutes la première fois.

Une case mérite ton attention : **« Accès à l'application »**. Ton app a un
écran de connexion, donc Google demande comment ses examinateurs peuvent
entrer. Comme l'app parle au vrai serveur, crée-leur un **vrai compte
livreur** au back-office (par exemple `testeur.google@melcexpress.com`, avec
un mot de passe que tu ne changes plus) et assigne-lui une ou deux missions de
démonstration — un compte sans mission montre un écran vide, et l'examinateur
ne peut rien juger. Les instructions à coller sont dans `fiche-play-store.md`.

### La localisation, à déclarer avec soin

Depuis que l'app affiche une carte, elle demande la position du livreur.
Google traite la localisation comme une donnée sensible et pose deux questions
qu'il ne faut pas confondre :

- **« L'app accède-t-elle à la position ? »** → **Oui**. Elle sert à dessiner
  le rond bleu sur la carte, pour que le livreur se situe par rapport à
  l'adresse de livraison.
- **« Collectes-tu cette position ? »** (c'est-à-dire : l'envoies-tu à un
  serveur, la conserves-tu ?) → **Non**. La position ne quitte jamais le
  téléphone : aucune route de l'API ne la reçoit, rien n'est enregistré en
  base. Répondre « oui » par prudence serait une erreur — ça déclencherait
  tout un questionnaire de conservation et de partage sans objet.

> ⚠️ **Ne coche jamais la localisation en arrière-plan.** L'app ne la demande
> pas (`isAndroidBackgroundLocationEnabled: false` dans `app.json`), et
> déclarer ce dont on ne se sert pas oblige à justifier par écrit un usage qui
> n'existe pas. C'est le motif de refus le plus courant sur le Play Store.

Pense aussi à ajouter une phrase sur la localisation dans ta politique de
confidentialité : « l'application utilise la position de l'appareil pour
afficher la carte de livraison ; cette position n'est ni transmise ni
conservée ».

### ✅ Vérification

Tous les fichiers sont dans un dossier, tous les textes dans un document. Tu
n'auras plus qu'à copier-coller.

---

## Partie 9 — Déposer sur la piste « test interne »

### Pourquoi pas directement en production

Tu veux voir ce que ça fait une fois l'app en ligne. La piste **test interne**
te donne exactement cela — installation depuis le vrai Play Store, vraie fiche
d'app, vraies mises à jour automatiques — avec trois avantages décisifs :

- **Aucune validation Google.** Ton app est disponible en quelques minutes, pas
  en trois jours.
- **Aucun risque de refus.** Une app à données fictives déposée en production
  peut être rejetée au titre de la règle « fonctionnalité minimale », et un
  refus laisse une trace sur ton compte.
- **Personne ne peut tomber dessus par hasard.** Seuls les emails que tu
  inscris y ont accès. Ta version de démonstration ne sera jamais vue par un
  vrai client.

Tu passeras en production à la partie 13, quand les vraies données seront
branchées.

### Les étapes

1. [Play Console](https://play.google.com/console) → **Créer une application**.
   Nom `MELC Express`, langue français, type **Application**, **Gratuite**.
2. Remplis la section **Contenu de l'application** avec ce que tu as préparé
   en partie 8.
3. Remplis la **fiche Play Store** : icône, bannière, captures, descriptions.
4. Menu **Tests** → **Test interne** → **Créer une version**.
5. Quand il propose la **Signature d'application Play** : accepte.
6. Dépose ton fichier `.aab`. Écris dans les notes de version :
   `Première version — mode démonstration.`
7. Onglet **Testeurs** : crée une liste, ajoute ton adresse Gmail et celles de
   tes collègues. **Ce doit être des comptes Google**, ceux avec lesquels ils
   ouvrent le Play Store.
8. **Enregistrer** → **Vérifier la version** → **Démarrer le déploiement**.

> Le premier dépôt se fait à la main dans le navigateur. Les suivants pourront
> se faire en une commande, `npx eas-cli submit --platform android`, une fois
> l'app connue de Google.

### ✅ Vérification

La version apparaît comme « Disponible » sur la piste de test interne, et la
page te donne un **lien d'inscription** (`https://play.google.com/apps/internaltest/...`).

---

## Partie 10 — Installer depuis le Play Store

Envoie le lien d'inscription à tes testeurs. Chacun doit :

1. Ouvrir le lien sur son téléphone, connecté avec le compte Google inscrit.
2. Accepter de devenir testeur.
3. Cliquer sur « Télécharger sur Google Play » — le Play Store s'ouvre sur la
   fiche de MELC Express, comme pour n'importe quelle app.
4. Installer.

Compte parfois **jusqu'à quelques heures** avant que le lien fonctionne la
toute première fois : Google propage la version sur ses serveurs.

Si un testeur voit « Application non trouvée », c'est presque toujours qu'il
n'est pas connecté avec le bon compte Google, ou qu'il a plusieurs comptes sur
son téléphone.

### ✅ Vérification

L'app est sur ton téléphone, installée **depuis le Play Store**, avec sa fiche,
son icône et ses captures. C'est ce que tu voulais voir. 🎉

---

## Partie 11 — Brancher les vraies données

Cette partie se fera plus tard, quand `api.melcexpress.com` répondra (guide 2).
La voici pour que tu voies dès maintenant à quoi ressemble l'aboutissement.

### 11a. Modifier le code

Dans `mobile/src/config.ts`, deux lignes :

```ts
export const URL_API = 'https://api.melcexpress.com/api';
export const AUTH_STATIQUE = false;
```

> ⚠️ **`https`, pas `http`.** Android bloque le trafic non chiffré dans les
> apps compilées en production. Une adresse en `http://` donnerait « Serveur
> injoignable » sur tous les téléphones, sans autre explication. Ton API est
> déjà en HTTPS grâce au guide 2.

Puis remplace les données d'exemple par de vrais appels API dans les écrans
(`src/data/colisExemple.ts` disparaît au profit de `api.get(...)`). C'est un
chantier à part entière — on le fera brique par brique.

### 11b. Tester avant d'envoyer

Vérifie sur ton propre téléphone avant de toucher à ceux de tes livreurs, en
passant par le canal `preview` :

```bash
npx eas-cli update --branch preview --message "Vraies données API"
```

Cette mise à jour n'atteint que les téléphones ayant l'APK de la partie 5.

### 11c. Envoyer à tout le monde

```bash
npx eas-cli update --branch production --message "Vraies données API"
```

**Deux minutes.** Pas de compilation, pas de Google, pas d'attente.

### 11d. Comment tes utilisateurs la reçoivent

Le fonctionnement par défaut surprend souvent, autant le savoir :

| Lancement de l'app | Ce qui se passe |
|--------------------|-----------------|
| 1ᵉʳ | L'app démarre avec **l'ancienne** version, télécharge la nouvelle en fond |
| 2ᵉ | L'app démarre avec la **nouvelle** version |

Donc pour vérifier toi-même : ouvre l'app, ferme-la **complètement** (glisse-la
hors des applications récentes, ne te contente pas du bouton retour), rouvre.

Ce délai est voulu : il évite de bloquer l'utilisateur sur un écran de
chargement pendant qu'une mise à jour se télécharge sur une connexion lente —
un vrai sujet à Lubumbashi.

### ✅ Vérification

```bash
npx eas-cli update:list --branch production
```

Ta mise à jour est listée. Et sur ton téléphone, au deuxième lancement, l'écran
de connexion refuse un mot de passe inventé — preuve que l'app parle bien au
vrai serveur.

---

## Partie 12 — Quand la mise à jour à distance ne suffit pas

| Ce que tu changes | Suffit-il d'un `update` ? |
|-------------------|---------------------------|
| Un texte, une couleur, la mise en page | ✅ Oui |
| L'adresse de l'API, la logique métier | ✅ Oui |
| Un écran entier, un nouvel onglet | ✅ Oui |
| Une image dans `assets/` | ✅ Oui |
| **L'icône de l'app** | ❌ Non — recompiler |
| **Ajouter la caméra** (`expo-camera` pour le scanner) | ❌ Non — recompiler |
| **Ajouter les notifications** | ❌ Non — recompiler |
| **Monter de version Expo** (SDK 57 → 58) | ❌ Non — recompiler |
| **Changer le nom affiché de l'app** | ❌ Non — recompiler |

La règle simple : **si ça installe un paquet qui demande une permission
Android, ou si ça change ce que l'utilisateur voit avant d'ouvrir l'app, il
faut recompiler.**

Tu n'as pas à retenir ce tableau. La politique `fingerprint` de la partie 2c le
sait pour toi : `eas update` refusera de partir et te dira de recompiler.

Dans ce cas, le chemin est celui des parties 6 et 9, mais bien plus court :
compiler, puis `npx eas-cli submit --platform android`, et Google valide.

---

## Partie 13 — Passer au grand public

Quand les vraies données tournent et que tes testeurs sont satisfaits :

**Si ton compte Play Console est un compte d'organisation** — Play Console →
Test interne → **Promouvoir la version** → Production. Google valide en
quelques heures à trois jours.

**Si c'est un compte personnel** (créé après novembre 2023), Google impose
d'abord une étape : **12 testeurs minimum, inscrits sans interruption pendant
14 jours** sur une piste de **test fermé**. Ce n'est pas la piste de test
interne que tu utilises ici — il faut créer une piste « Test fermé » à part.

Pour savoir de quel type est ton compte : Play Console → **Paramètres** →
**Détails du compte développeur**, ligne « Type de compte ».

Si c'est un compte personnel, ouvre la piste de test fermé **dès maintenant**
et fais-y inscrire tes 12 personnes : les 14 jours tourneront pendant que tu
branches l'API, au lieu de te bloquer à la fin.

---

## Fiche de secours — je suis bloqué

**« La compilation échoue avec une erreur de dépendances. »**
Presque toujours un paquet installé avec `npm install` au lieu de
`npx expo install`. Lance `npx expo-doctor`, il nomme le coupable.

**« Google refuse mon dépôt : le code de version existe déjà. »**
Tu as déposé deux fois le même fichier. Recompile avec le profil `production`,
`autoIncrement` produira un nouveau numéro.

**« `eas update` dit que la version d'exécution ne correspond pas. »**
C'est le garde-fou de la partie 2c qui fonctionne : tu as touché au natif. Il
faut recompiler et redéposer (partie 12).

**« La mise à jour ne descend pas sur le téléphone. »**
Dans l'ordre : as-tu fermé l'app **complètement** puis rouverte deux fois ? Le
téléphone a-t-il du réseau ? La compilation installée a-t-elle le même canal
que la branche visée ? (`npx eas-cli channel:view production` te le dit.)

**« J'ai poussé une mise à jour qui casse l'app. »**
Ne recompile pas, ne panique pas :

```bash
npx eas-cli update:rollback
```

Les téléphones reviennent à la version précédente au prochain lancement.
**C'est le vrai bénéfice de tout ce guide** : une erreur en production se
répare en deux minutes au lieu de trois jours.

**« J'ai perdu ma clé de signature. »**
Si la Signature d'application Play est active (partie 7), ouvre un ticket au
support Google Play, ils la restaurent. Sinon, l'app est perdue et il faut
repartir d'un nouvel identifiant.

---

## Mémo des commandes

Toujours depuis `~/Projects/Melc/mobile`.

| Besoin | Commande |
|--------|----------|
| Qui suis-je | `npx eas-cli whoami` |
| APK d'essai (installation directe) | `npx eas-cli build -p android --profile preview` |
| AAB pour le Play Store | `npx eas-cli build -p android --profile production` |
| Envoyer l'AAB à Google | `npx eas-cli submit -p android` |
| **Mise à jour à distance (test)** | `npx eas-cli update --branch preview -m "..."` |
| **Mise à jour à distance (tous)** | `npx eas-cli update --branch production -m "..."` |
| Annuler la dernière mise à jour | `npx eas-cli update:rollback` |
| Historique des mises à jour | `npx eas-cli update:list --branch production` |
| État des canaux | `npx eas-cli channel:list` |
| Voir / sauvegarder la clé | `npx eas-cli credentials` |
| Vérifier la santé du projet | `npx expo-doctor` |
| Voir la config finale | `npx expo config --type public` |

---

## Les quatre règles de ce guide

1. **`expo-updates` avant la première compilation.** C'est la seule étape
   irrattrapable : sans lui, chaque correction coûte une validation Google
   pendant toute la vie de la version publiée.
2. **La clé de signature est sauvegardée hors de ton ordinateur.** La perdre,
   c'est perdre l'app et repartir de zéro.
3. **`npx expo install`, jamais `npm install`.** Expo choisit la version
   compatible avec ton SDK ; npm choisit la plus récente, qui casse la
   compilation.
4. **Toute mise à jour passe par `preview` avant `production`.** Tester sur
   ton téléphone coûte deux minutes ; casser l'app de tes livreurs un jour de
   tournée coûte bien plus.
