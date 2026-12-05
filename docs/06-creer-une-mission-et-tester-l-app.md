# Créer une mission et tester l'application livreur

**À qui s'adresse ce guide :** à une personne qui va tester MELC Express sans
avoir participé à sa fabrication. Aucune connaissance en informatique n'est
nécessaire pour les parties 1 à 3. Seule la partie « Avant de commencer » est
technique : elle est à faire par la personne qui gère l'ordinateur de test.

**Ce que tu vas faire :**

1. Créer une livraison de A à Z sur le site du bureau, comme le ferait un
   employé de MELC.
2. Vérifier, sur le téléphone, chaque écran de l'application des livreurs.
3. Suivre une livraison complète, du bureau jusqu'à la porte du client, et
   retour.

Prévois **deux à trois heures**, en plusieurs fois si tu veux.

---

## Sommaire

- [Comprendre en deux minutes](#comprendre-en-deux-minutes)
- [Avant de commencer (partie technique)](#avant-de-commencer-partie-technique)
- [Comment noter un problème](#comment-noter-un-problème) (et simuler une coupure de réseau)
- [Partie 1 — Créer une mission sur le site du bureau](#partie-1--créer-une-mission-sur-le-site-du-bureau)
- [Partie 2 — Tester l'application du livreur](#partie-2--tester-lapplication-du-livreur)
- [Partie 3 — Une livraison complète, du bureau au client](#partie-3--une-livraison-complète-du-bureau-au-client)
- [Si quelque chose ne marche pas](#si-quelque-chose-ne-marche-pas)

---

## Comprendre en deux minutes

MELC Express transporte des colis de Chine jusqu'en RDC (Lubumbashi et
environs). Quand un colis arrive, il faut le remettre à son destinataire.
Pour ceux qui ont demandé la livraison chez eux, un **livreur** part à moto
avec le colis.

Le logiciel a deux faces :

- **Le site du bureau** (on l'appelle aussi « back-office ») : il s'ouvre dans
  le navigateur de l'ordinateur. Les employés y enregistrent les clients, les
  colis, les paiements, et confient les livraisons aux livreurs.
- **L'application du livreur** : sur son téléphone Android. Il y voit les
  livraisons qu'on lui a confiées, s'y rend, et prouve qu'il a bien remis les
  colis (scan, photo, signature du client).

### Les mots à connaître

| Mot | Ce que ça veut dire |
|---|---|
| **Client** | La personne qui reçoit le colis. |
| **Colis** | Un paquet. Chacun a un numéro (ex. `48213`) imprimé sur son étiquette, avec un code-barres. |
| **Mission** | Une livraison confiée à un livreur : **une adresse**, un client, un ou plusieurs colis. |
| **Express / Standard** | L'urgence du colis. Une mission Express est signalée par un **petit éclair**. |
| **Proposée / Acceptée / En route / Livrée / Échouée / Refusée** | Les étapes d'une mission. Chacune a sa couleur. |
| **Certifiée** | Le bureau a vérifié les preuves d'une livraison terminée : l'affaire est close. |
| **Encaisser** | Le livreur récupère de l'argent auprès du client à la livraison. |
| **Badge** | La petite étiquette de couleur qui indique l'état d'une mission. |

---

## Avant de commencer (partie technique)

> 👤 **Cette partie est à faire par la personne qui gère l'ordinateur de test.**
> Si c'est toi et que tu n'es pas à l'aise, demande-lui de la faire avec toi
> la première fois. Elle prend dix minutes.

### Lancer le logiciel sur l'ordinateur

Il faut **trois fenêtres de terminal** ouvertes en même temps, une par
commande ci-dessous (et une quatrième pour l'application du téléphone). Chacune doit rester ouverte pendant tout le test.

**Fenêtre 1 — le cœur du logiciel :**

```bash
cd ~/Projects/Melc/backend
php artisan serve --host=0.0.0.0
```

**Fenêtre 2 — la messagerie en direct** (sans elle, les messages n'arrivent
pas tout seuls) :

```bash
cd ~/Projects/Melc/backend
php artisan reverb:start
```

**Fenêtre 3 — le site du bureau :**

```bash
cd ~/Projects/Melc/frontend
npm run dev
```

Puis ouvrir dans le navigateur l'adresse affichée, en général
`http://localhost:5173`.

### Préparer les données de démonstration

Pour tester sans toucher aux vrais clients, le logiciel utilise des données
**fictives** : de faux clients, colis et livreurs. Pour les remettre à neuf
(au début, et chaque fois qu'un test a « utilisé » une livraison) :

```bash
cd ~/Projects/Melc/backend
php artisan migrate:fresh --seed
```

### Installer l'application sur le téléphone

**Étape 1 — Le réglage.** Dans `mobile/src/config.ts`, la ligne
`CIBLE_EN_DEVELOPPEMENT` doit valoir `'local'` (pour travailler sur les
données de démonstration).

**Étape 2 — Le câble.** Brancher le téléphone à l'ordinateur avec le câble
USB.

**Étape 3 — L'installation** (quelques minutes), dans une quatrième fenêtre :

```bash
cd ~/Projects/Melc/mobile
npx expo prebuild --platform android
npm run android
```

Les fois suivantes, si l'application est déjà installée et à jour :

```bash
cd ~/Projects/Melc/mobile
npx expo start --dev-client
```

**Étape 4 — À chaque fois**, juste après l'étape 3 :

```bash
cd ~/Projects/Melc/mobile
npm run cable
```

La liste qui s'affiche doit contenir **8081, 8000 et 8080**. Sans cette
commande, l'application affiche « Serveur injoignable ».

⚠️ Sur le téléphone, toujours ouvrir l'icône **MELC Express**, jamais
l'application « Expo Go ».

### Les comptes de test

Tous ont le même mot de passe : **`melc1234`**

| Adresse e-mail | Nom | Sert à |
|---|---|---|
| `agent@melc.cd` | Sarah Mwamba | Employée du bureau → **site du bureau** |
| `admin@melc.cd` | Glodie Lukose | Administratrice → **site du bureau** |
| `livreur@melc.cd` | Marie Kabila | Livreuse → **application** |
| `livreur2@melc.cd` | Joseph Tshibangu | Livreur → **application** |
| `livreur3@melc.cd` | David Mutombo | Livreur → **application** |

---

## Comment noter un problème

Utilise le **plan de test Word** (`Documents/MELC_Plan_de_test_mobile.docx`).
Chaque séance y a un tableau « Mes remarques ». Pour chaque problème, remplis
une ligne :

| Colonne | Exemple |
|---|---|
| **Écran** | Détail d'une mission |
| **Ce que j'ai fait → ce que j'ai vu** | J'ai touché « Appeler » → rien ne s'est passé |
| **Ce que j'attendais** | Que le téléphone compose le numéro du client |

💡 Une **capture d'écran** vaut mieux qu'une longue phrase. Sur la plupart des
téléphones Android : appuyer en même temps sur **marche/arrêt** et **volume
bas**.

💡 Note aussi ce qui te **gêne** sans être une panne : un texte trop petit, un
mot pas clair, un bouton difficile à trouver. Ces remarques comptent autant.

### Simuler une coupure de réseau

Plusieurs tests demandent de voir ce que fait l'application **sans réseau**.
Sur l'ordinateur de test, le téléphone communique **par le câble USB** : le
mode avion ne coupe donc rien. Pour simuler une coupure :

1. **Débranche le câble USB** du téléphone.
2. Fais le test.
3. **Rebranche le câble**, puis demande à la personne technique de relancer
   `npm run cable` : sans cela, l'application resterait « coupée ».

---

## Partie 1 — Créer une mission sur le site du bureau

**Objectif :** confier une livraison à un livreur, comme le ferait un employé.

Ouvre le site du bureau et connecte-toi avec **`agent@melc.cd` / `melc1234`**.

### Ce qu'il faut savoir avant

Une mission, c'est **une adresse**. Le site ne te fait pas créer une mission
« à la main » : il te **propose** des groupes de colis prêts à partir, et tu
choisis qui livre. Pour qu'un colis soit proposé, quatre choses doivent être
vraies :

1. le client a choisi d'être **livré chez lui** ;
2. une **adresse de livraison** est écrite ;
3. le colis n'a pas déjà été remis ;
4. il n'est pas déjà confié à un autre livreur.

Les étapes ci-dessous remplissent ces conditions une par une.

### Étape 1 — Le client

Menu **Clients**.

- Si le client existe déjà dans la liste, passe à l'étape 2.
- Sinon, bouton **Nouveau client** : nom, ville, code client (ex. `54100`) et
  **téléphone** (ex. `+243 81 234 5678`), puis enregistrer.

⚠️ Mets toujours le téléphone. Sans lui, le livreur n'aura **pas de bouton
« Appeler »** devant la porte du client.

☐ Le client apparaît dans la liste.

### Étape 2 — Le colis

Menu **Colis**, bouton **Nouveau colis** : choisis le client, puis remplis la
référence de l'envoi (ex. `PA26D663`), ce que contient le colis (ex.
« Vêtements »), la **priorité** (Express ou Standard), la quantité, le poids
et les frais. Enregistre.

Ouvre ensuite le colis (clic dessus). En bas de sa fiche, un bouton
**« Passer à : … »** le fait avancer d'une étape. Clique jusqu'à ce que le
colis soit à **Client prévenu** :

Commandé → En transit → Arrivé → **Client prévenu**

☐ Le colis affiche **Client prévenu**.

### Étape 3 — La livraison à domicile

Toujours dans la fiche du colis, bloc **mode de récupération** :

1. Choisis **Livraison à domicile**.
2. Choisis la **zone de livraison** (le quartier). Les frais de livraison
   s'affichent.
3. **Écris l'adresse**, la plus précise possible (ex. « Avenue Sendwe, N°42,
   C/Lubumbashi »).
4. Clique sur **Enregistrer**.

⚠️ Le champ adresse est marqué « optionnel », mais **sans adresse, la mission
sera refusée** plus loin. Remplis-le toujours.

☐ Le colis affiche **Mode choisi**.

### Étape 4 — Qui encaisse l'argent ?

Décide-le maintenant :

- **Le client a payé au bureau** : dans la fiche du colis, bloc **Paiement**,
  enregistre le montant reçu.
- **Le livreur encaissera chez le client** : ne fais rien ici, tu cocheras
  une case à l'étape 6.

⚠️ Si le colis n'est pas payé **et** que personne n'est chargé d'encaisser, le
site refusera la mission. C'est voulu : un colis ne part jamais sans qu'on
sache qui récupère l'argent.

### Étape 5 — Trouver la livraison à confier

Menu **Livraisons**, zone **À assigner**.

☐ Ton client apparaît, avec l'adresse, le nombre de colis, le quartier, et
« Tout est payé » ou « … $ à encaisser ».

☐ Les Express sont en haut de la liste.

💡 Plusieurs colis du **même client** pour la **même adresse** sont regroupés
d'office en une seule ligne : un seul trajet pour le livreur.

Clique sur **Assigner**.

### Étape 6 — Confier la mission

Une fenêtre « Assigner à un livreur » s'ouvre :

1. **Livreur** : choisis **Marie Kabila**. À côté de chaque nom, tu vois s'il
   est « libre » ou combien de livraisons il a déjà.
2. **Le livreur encaisse à la livraison** : coche si c'est lui qui doit
   récupérer l'argent. Le montant à réclamer s'affiche.
3. **Point de livraison** : clique sur la carte, à l'endroit exact de la
   maison du client. C'est facultatif, mais **fais-le** : le livreur verra
   ce point sur sa carte au lieu de chercher l'adresse.
4. Valide.

☐ La mission apparaît dans la liste des missions avec l'état **Proposée**.

☐ Elle a disparu de « À assigner ».

### Si le site refuse la mission

Un message explique pourquoi. Les cas possibles :

| Le message parle de… | Ce qu'il faut faire |
|---|---|
| colis de plusieurs clients | Une mission = un seul client. |
| colis pour des adresses différentes | Une mission = une seule adresse. |
| colis pas en livraison à domicile | Revoir l'étape 3. |
| colis sans adresse | Revoir l'étape 3 : écrire l'adresse. |
| colis pas payés | Revoir l'étape 4, ou cocher « le livreur encaisse ». |
| livreur désactivé | Choisir un autre livreur. |

### Après la livraison : la certification

Quand le livreur a terminé, la mission devient **Livrée**. Dans
**Livraisons**, ouvre-la :

☐ Tu vois les trois preuves : colis scannés, **photo** de la remise,
**signature** du client.

☐ Le bouton **Certifier** confirme que tout est en ordre. Le livreur verra
ensuite « Certifiée » dans son application.

---

## Partie 2 — Tester l'application du livreur

Sur le téléphone, ouvre **MELC Express**. Sauf mention contraire, connecte-toi
avec **`livreur@melc.cd` / `melc1234`** (Marie).

À chaque écran, regarde aussi :

- les textes se lisent-ils facilement, sans zoomer ?
- les boutons sont-ils faciles à toucher avec le pouce ?
- rien n'est-il coupé ou ne déborde-t-il de l'écran ?

### 2.1 — L'ouverture et la connexion

☐ À l'ouverture : un **écran noir avec le logo MELC en blanc**, puis l'écran
suivant, sans éclair blanc entre les deux.

☐ À la toute première connexion d'un livreur, le téléphone demande
l'autorisation d'utiliser l'**appareil photo**. Accepte. (La question ne
revient plus ensuite.)

☐ Écran de connexion : le logo au centre. Le bouton **« Se connecter »** reste
gris tant qu'il manque l'e-mail ou le mot de passe, puis devient **rouge**.

☐ L'**œil** à droite du mot de passe l'affiche en clair, puis le cache.

☐ Avec un **mauvais mot de passe** : les deux cases deviennent **rouges** avec
un message. Le rouge disparaît dès qu'on corrige.

☐ En touchant la case du mot de passe, l'écran **remonte doucement** et le
bouton reste visible au-dessus du clavier.

☐ **Sans réseau** (câble débranché, voir « Simuler une coupure de réseau ») :
un bandeau rose « Serveur injoignable » apparaît.

☐ Avec **`agent@melc.cd`** : un écran explique que l'application est
réservée aux livreurs, avec un bouton noir « Se déconnecter ».

☐ Après s'être connecté, fermer l'application puis la rouvrir : on est
**toujours connecté**, pas besoin de retaper le mot de passe.

### 2.2 — La liste des missions

C'est le premier écran après la connexion.

☐ En haut, un **bandeau noir** : « Mes missions », la date du jour, et le
nombre de missions à faire.

☐ Deux boutons **« À faire »** et **« Terminé »** font passer d'une liste à
l'autre, avec le bon nombre sur chacun.

☐ Chaque mission montre : le client, le nombre de colis, l'adresse, un
**badge de couleur** pour son état, et la somme **« À encaisser »** s'il y en
a une.

☐ Une mission **Express** porte une bulle noire avec un **éclair**.

☐ Pendant le chargement : des rectangles gris, puis les vraies missions.

☐ **Tirer la liste vers le bas** avec le doigt la met à jour.

Les couleurs des états :

| État | Couleur du badge |
|---|---|
| À accepter | jaune-orangé |
| Acceptée | bleu clair |
| En route | violet |
| Livrée | vert clair |
| Certifiée | vert foncé |
| Refusée | gris |
| Échouée | rouge |

### 2.3 — La carte des missions

Dans le bandeau noir, touche **Carte**.

☐ Chaque mission est une **épingle** : rouge avec un éclair pour une Express,
noire avec un colis pour une Standard.

☐ En bas, une **fiche** montre une mission. Toucher une autre épingle change
la fiche. **« Voir la mission »** l'ouvre.

☐ Ta propre position est un **point violet** (si tu as autorisé la
localisation).

☐ Si tu refuses la localisation, un bandeau propose **« Autoriser »**.

### 2.4 — La barre du bas

☐ Quatre onglets : **Mission · Scanner · Messages · Profil**.

☐ L'onglet ouvert est entouré d'une **pastille noire aux bouts bien ronds**,
quel que soit l'onglet.

☐ Un petit **rond rouge avec un chiffre** sur « Messages » signale des
messages non lus.

### 2.5 — Le détail d'une mission

Touche une mission de la liste.

☐ En haut, une **carte** avec l'emplacement du client, et un bouton rond
pour revenir.

☐ Le petit **trait gris** sous la carte : le faire glisser vers le bas
**agrandit la carte**, vers le haut la réduit. Le toucher simplement marche
aussi.

☐ Le nom du client, l'état, le nombre de colis, le téléphone et l'adresse
sont lisibles.

☐ **Appeler** compose le numéro du client.

☐ **Messages** ouvre la discussion avec le bureau au sujet de cette
livraison.

☐ La liste des colis à remettre est en bas.

Selon l'état de la mission, le grand bouton en bas change :

☐ Mission **à accepter** : deux boutons, **Refuser** et **Accepter**.

☐ **Refuser** ouvre une liste de raisons à cocher (« Moto en panne »…). On ne
peut pas confirmer sans en choisir une.

☐ Après **Accepter**, le bouton devient **« Démarrer la livraison »**, puis
**« Remettre les colis »**.

☐ Une mission **livrée** montre un encadré vert « Livrée le … », puis
« Certifiée par … » quand le bureau a vérifié.

☐ Une mission **refusée** montre la raison du refus ; une mission
**échouée**, la raison de l'échec.

⚠️ Refuser, livrer ou faire échouer une mission l'« utilise » : demande
ensuite de remettre les données de démonstration à neuf (voir « Avant de
commencer »).

### 2.6 — La remise des colis au client

C'est le moment le plus important du métier. Sur une mission **en route**,
touche **« Remettre les colis »**.

☐ En haut, trois étapes numérotées : **1 Scanner · 2 Photo · 3 Signature**.
L'étape en cours est en noir, les étapes finies en vert.

**① Scanner les colis**

☐ Viser l'étiquette d'un colis avec l'appareil photo : il passe à
« Scanné » (rond vert).

☐ **« Saisir un code à la main »** permet de taper le numéro d'un colis dont
l'étiquette est abîmée.

☐ Le bouton **« Continuer vers la photo »** reste gris tant qu'un colis
n'est pas scanné.

**② La photo**

☐ Un gros **bouton rouge rond** prend la photo. Ensuite : « Photo envoyée au
bureau ».

☐ **Câble débranché** au moment de la photo : « Photo non envoyée »
s'affiche. Rebranche (et fais relancer `npm run cable`), puis touche
**Réessayer** : la même photo part, sans la reprendre.

☐ **Reprendre** permet de refaire la photo.

**③ La signature**

☐ Le client signe avec le doigt dans le cadre. **Effacer** permet de
recommencer.

☐ **« Valider la signature »** reste gris tant que le cadre est vide.

**La clôture**

☐ Un encadré vert confirme que les trois preuves sont réunies.

☐ S'il y a de l'argent à encaisser, la somme due s'affiche. Connecte-toi
avec **David** (`livreur3@melc.cd`), mission de Freddy Kasongo (135 $), et
essaie :

- **135** → « Payé » ;
- **80** → « Partiel », et « Reste à payer 55 $ » ;
- **150** → refusé : on ne peut pas encaisser plus que dû.

☐ Il faut choisir **Espèces** ou **Mobile Money** dès qu'une somme est
encaissée.

☐ **« Clôturer la livraison »** ramène au détail, qui affiche « Livrée ».

**Si la livraison est impossible**

☐ **« Signaler un échec »** (en rouge, en bas, à toutes les étapes) ouvre une
liste de raisons (« Client absent »…) et une case pour préciser.

☐ Après confirmation, la mission affiche « Échec : » et la raison.

**Une coupure en plein milieu**

☐ Ferme complètement l'application au milieu d'une remise, puis rouvre-la :
on reprend **à l'étape où l'on était**, rien n'est perdu.

### 2.7 — Le Scanner

Onglet **Scanner** : il sert à retrouver une mission en scannant un colis.

☐ Scanner l'étiquette d'un colis de **Marie** ouvre la mission qui le
contient.

☐ Taper un numéro dans la case puis toucher la **loupe** fait la même chose.

☐ Le numéro d'un colis d'un **autre livreur** affiche « Ce colis ne vous est
pas assigné », avec un bouton pour écrire au bureau.

### 2.8 — Les messages

Onglet **Messages** : la discussion avec le bureau.

☐ Une **liste de conversations** : « Bureau — général » en haut (pour tout ce
qui ne concerne pas une livraison), puis une conversation par livraison.

☐ Chaque ligne montre le dernier message, son heure, et un **rond rouge**
s'il y a des messages non lus.

☐ Toucher une ligne ouvre la discussion. Mes messages sont en **noir à
droite**, ceux du bureau en **gris à gauche**, avec le nom de la personne et
l'heure.

☐ Un trait rouge « **Nouveaux messages** » sépare ce qui n'avait pas encore
été lu.

☐ Avec le site du bureau ouvert à côté (compte `agent@melc.cd`) : un message
envoyé depuis le téléphone apparaît **tout de suite** au bureau, et la
réponse arrive **tout de suite** sur le téléphone, sans rien toucher.

☐ **Câble débranché**, un message envoyé reste affiché avec « Non envoyé ·
Réessayer ». Une fois le câble rebranché (et `npm run cable` relancé),
**Réessayer** l'envoie.

ℹ️ Quand l'application est fermée, aucune notification n'arrive pour
l'instant. C'est prévu plus tard, ce n'est pas une panne.

### 2.9 — Le profil

☐ Les **initiales** du livreur dans un rond noir, son nom, son rôle.

☐ **« Se déconnecter »** (en rouge) ramène à l'écran de connexion.

### 2.10 — Les situations difficiles

☐ **Débrancher le câble** en plein milieu : l'application affiche des
messages clairs et ne se bloque jamais sur un écran rouge.

☐ Rebrancher (et faire relancer `npm run cable`), puis tirer la liste vers
le bas : tout revient.

☐ Dans les réglages du téléphone, mettre la **taille du texte au maximum**,
puis refaire un tour des écrans : noter ce qui déborde.

☐ Laisser l'application de côté 10 minutes, puis y revenir : elle reprend
normalement.

### 2.11 — La confidentialité (test le plus important)

☐ Connecte-toi successivement avec `livreur2@melc.cd` puis
`livreur3@melc.cd`. Chacun ne doit voir **que ses propres livraisons**, ses
propres colis au Scanner, et ses propres messages.

⚠️ Si un livreur voit quoi que ce soit d'un collègue, c'est le problème le
plus grave possible : note-le en premier.

---

## Partie 3 — Une livraison complète, du bureau au client

C'est le test qui prouve que tout fonctionne ensemble. Il faut l'ordinateur
(site du bureau, compte `agent@melc.cd`) **et** le téléphone (Marie).

1. **Ordinateur** : crée une mission en suivant la **Partie 1**, pour
   **Marie**, avec **un point sur la carte** et la case **« le livreur
   encaisse »** cochée.
2. **Téléphone** : la mission apparaît dans « À faire », et sur la carte. ☐
3. **Téléphone** : Accepter, puis Démarrer la livraison. ☐
4. **Téléphone** : dans Messages, écris au bureau au sujet de cette
   livraison. **Ordinateur** : réponds. ☐ La réponse arrive sur le téléphone
   sans rien toucher.
5. **Téléphone** : Remettre les colis → scan, photo, signature, et encaisse
   **une partie seulement** de la somme. ☐
6. **Ordinateur** : la mission est **Livrée**, la photo et la signature sont
   visibles, et le colis montre ce qui a été payé et ce qui reste dû. ☐
7. **Ordinateur** : **Certifier**. ☐
8. **Téléphone** : la mission affiche « **Certifiée par** … ». ☐

---

## Si quelque chose ne marche pas

| Ce que tu vois | Que faire |
|---|---|
| « Serveur injoignable » partout dans l'application | Demander à la personne technique de relancer `npm run cable` (et de vérifier que les trois fenêtres de terminal sont ouvertes). |
| Les messages n'arrivent qu'en sortant et revenant | La messagerie en direct n'est pas lancée (fenêtre de terminal n°2). |
| L'écran reste noir à l'ouverture | Fermer complètement l'application (liste des applications récentes, la faire glisser vers le haut), puis la rouvrir. |
| Un écran rouge plein de texte anglais | Faire une capture d'écran et la transmettre : c'est une panne à corriger. |
| La livraison n'apparaît pas dans « À assigner » | Revoir les étapes 2 et 3 de la Partie 1 (Client prévenu, livraison à domicile, adresse écrite). |
| Le site refuse la mission | Lire le message, puis le tableau « Si le site refuse la mission ». |
| Une mission de démonstration a déjà été utilisée | Faire remettre les données à neuf (voir « Avant de commencer »). |
