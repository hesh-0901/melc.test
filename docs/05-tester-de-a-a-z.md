# Guide 5 — Tester le logiciel de A à Z

Ce guide te fait parcourir **tout** ce que tu as construit, dans l'ordre où un
vrai jour de travail se déroule : le bureau reçoit un arrivage, prévient les
clients, encaisse, confie une livraison à un livreur ; le livreur la fait sur
son téléphone ; le bureau en accuse réception.

C'est le seul guide où tu ne construis rien. Tu regardes, tu cliques, et tu
notes ce qui te déplaît.

---

## Sommaire

- [Comment lire ce guide](#comment-lire-ce-guide)
- [Partie 0 — Les comptes et le jeu de démonstration](#partie-0--les-comptes-et-le-jeu-de-démonstration)
- [Partie 1 — Démarrer les trois serveurs](#partie-1--démarrer-les-trois-serveurs)
- [Partie 2 — Le back-office, page par page](#partie-2--le-back-office-page-par-page)
- [Partie 3 — L'application mobile](#partie-3--lapplication-mobile)
- [Partie 4 — Le cycle complet, bureau ↔ terrain](#partie-4--le-cycle-complet-bureau--terrain)
- [Partie 5 — Le site vitrine](#partie-5--le-site-vitrine)
- [Partie 6 — Remettre le jeu de démonstration à neuf](#partie-6--remettre-le-jeu-de-démonstration-à-neuf)
- [Fiche de secours](#fiche-de-secours--je-suis-bloqué)

---

## Comment lire ce guide

Les mêmes conventions que les guides 1 à 4 :

| Symbole | Signification |
|---------|---------------|
| 💡 | **Pourquoi** on fait ça — lis toujours cette partie en premier |
| 🖥️ | Une commande **à taper** dans ton terminal |
| ✅ | Ce que tu **dois voir** si tout va bien |
| ⚠️ | Un point où une erreur coûte cher — ralentis |
| 🆘 | Que faire si ça ne marche pas |

Et une convention propre à ce guide :

| Symbole | Signification |
|---------|---------------|
| ☐ | Une chose à vérifier. Coche mentalement, ou note ce qui cloche |

⚠️ **Note tout ce qui te surprend, même les petites choses** — un libellé mal
tourné, un bouton mal placé, un montant affiché sans devise. C'est maintenant
qu'on les corrige facilement, pas une fois l'application entre les mains des
livreurs.

---

## Partie 0 — Les comptes et le jeu de démonstration

💡 Une base vide ne montre rien : les listes sont vides, les rapports affichent
des zéros, et on ne peut pas juger si un écran est lisible. La base de
développement a donc été remplie d'une clientèle, d'arrivages et de livraisons
à chaque stade — de quoi parcourir l'application comme un vrai jour de travail.

⚠️ Ce sont des données **fictives**, dans ta base de développement `melc_db`
uniquement. Le serveur en ligne n'est pas concerné : rien de ce que tu feras
dans ce guide n'atteint tes vrais clients.

### Les six comptes

Tous ont le même mot de passe : **`melc1234`**

| E-mail | Qui | Rôle | Ce qu'il voit |
|--------|-----|------|---------------|
| `admin@melc.cd` | Glodie Lukose | ADMIN | Tout, y compris Équipe, Rapports et Paramètres |
| `agent@melc.cd` | Sarah Mwamba | AGENT | Le travail quotidien, sans les réglages |
| `agent2@melc.cd` | Patrick Ilunga | AGENT | Idem |
| `livreur@melc.cd` | Marie Kabila | LIVREUR | **L'app mobile seulement** — 3 missions |
| `livreur2@melc.cd` | Joseph Tshibangu | LIVREUR | 2 missions |
| `livreur3@melc.cd` | David Mutombo | LIVREUR | 3 missions |

💡 Trois livreurs et pas un seul : c'est ce qui permet de vérifier qu'un
livreur ne voit **jamais** les missions d'un autre. C'est la règle de sécurité
la plus importante du module Livraison.

### Ce que contient la démonstration

| Quoi | Combien | Détail |
|------|---------|--------|
| Clients | 12 | Lubumbashi, Likasi, Kolwezi, Kipushi |
| Arrivages | 3 | Un ancien tout traité, un en cours, un qui vient d'arriver |
| Colis | 30 | Répartis sur **les huit statuts** |
| Missions | 8 | Une par situation : proposée, acceptée, en cours, livrée, certifiée, échouée, refusée |
| Messages | 8 | Dont un non lu, pour voir la pastille |

### Les cas laissés exprès en attente

Ce sont eux que tu joueras toi-même :

| À faire | Où |
|---------|-----|
| **Accepter, livrer et clôturer une mission** | Mission proposée à Marie Kabila — Serge Kabongo, Av. Lumumba 230 (2 colis) |
| **Certifier une livraison terminée** | Mission de Joseph Tshibangu — Pascal Ilunga, Likasi |
| **Encaisser chez le client** | Mission proposée à David Mutombo — Freddy Kasongo, 135 $ à encaisser |
| **Créer une mission de toutes pièces** | 3 colis attendent encore d'être confiés à un livreur |

---

## Partie 1 — Démarrer les trois serveurs

💡 L'application locale, c'est trois programmes qui tournent en même temps :

| Programme | Rôle | Adresse |
|-----------|------|---------|
| **Laravel** | Le serveur : il détient les données et applique les règles | `localhost:8000` |
| **Reverb** | Le temps réel : il pousse les messages sans qu'on rafraîchisse | `localhost:8080` |
| **Vite** | Le back-office : les pages que tu vois dans le navigateur | `localhost:5173` |

⚠️ Il faut **trois terminaux séparés**, et les laisser ouverts. Fermer un
terminal arrête le programme qui y tourne.

### Terminal 1 — Laravel

🖥️
```bash
cd ~/Projects/Melc/backend
php artisan serve
```

✅ `INFO  Server running on [http://127.0.0.1:8000]`

### Terminal 2 — Reverb (le temps réel)

🖥️
```bash
cd ~/Projects/Melc/backend
php artisan reverb:start
```

✅ `INFO  Reverb server started on 0.0.0.0:8080`

💡 Sans lui, l'application fonctionne quand même — mais les messages
n'apparaissent qu'au rafraîchissement de la page. C'est exactement le genre de
panne qu'on ne remarque pas et qu'on prend pour un bug de la messagerie.

### Terminal 3 — Le back-office

🖥️
```bash
cd ~/Projects/Melc/frontend
npm run dev
```

✅ `Local: http://localhost:5173/`

Ouvre cette adresse dans ton navigateur.

☐ **La page de connexion s'affiche** avec le logo MELC.

---

## Partie 2 — Le back-office, page par page

Connecte-toi avec **`admin@melc.cd` / `melc1234`**.

☐ Un mauvais mot de passe affiche un refus clair, sans faire planter la page.
☐ Le bon mot de passe ouvre le tableau de bord.

---

### 2.1 — Tableau de bord

☐ Les chiffres ne sont pas à zéro.
☐ Les totaux correspondent à quelque chose de plausible (30 colis en tout).
☐ Rien n'affiche `NaN`, `undefined` ou `null`.
☐ Les montants ont une devise.

---

### 2.2 — Clients

☐ Les 12 clients apparaissent, avec leur code et leur téléphone.
☐ La recherche par **nom** fonctionne : tape `Mukendi`.
☐ La recherche par **code** fonctionne : tape `54100`.
☐ La recherche par **téléphone** fonctionne : tape `97 123`.

Clique sur **Jean-Pierre Mukendi** :

☐ Sa fiche s'ouvre sur le côté.
☐ Il a **deux numéros**, et le principal est signalé comme tel.
☐ Ses colis sont listés.

Crée un client (bouton **Nouveau client**) :

☐ Le formulaire refuse un enregistrement sans nom.
☐ Choisir la ville **Autre** fait apparaître un champ pour préciser laquelle.
☐ Un code déjà pris (essaie `54100`) est refusé avec un message compréhensible.
☐ Le client créé apparaît immédiatement dans la liste.

---

### 2.3 — Colis

☐ Les 30 colis s'affichent.
☐ Chaque ligne montre : référence, client, marchandise, poids, frais, statut, priorité.
☐ Les colis **EXPRESS** se distinguent des **STANDARD** au premier coup d'œil.
☐ Le filtre **Statut** fonctionne — essaie `PAYE` (7 colis attendus).
☐ Le filtre **Priorité** fonctionne.
☐ La recherche trouve un colis par sa référence : `MELC-2026-00015`.

Ouvre la fiche de **MELC-2026-00015** (Écrans plats 43") :

☐ L'historique des statuts se lit comme une frise, du plus ancien au plus récent.
☐ Le mode de récupération est indiqué (domicile, avec l'adresse).
☐ Le paiement affiche **payé**, avec le versement reçu.
☐ Le bouton d'**étiquette** produit une étiquette avec un code-barres lisible.

⚠️ **Garde cette étiquette ouverte ou imprime-la** — tu en auras besoin en
partie 4 pour la scanner avec le téléphone.

Ouvre **MELC-2026-00014** (Congélateur de Béatrice Mwadi) :

☐ Le paiement affiche **partiel** : 100 $ versés, 108 $ restants.
☐ Enregistre un versement de 50 $ : le reste passe à 58 $, toujours **partiel**.
☐ Enregistre le solde : le colis passe à **payé**.

💡 C'est la règle la plus importante du module Paiement : payé, partiel et non
payé ne sont **jamais stockés**. Ils sont recalculés à chaque affichage à
partir des versements. Un versement effacé fait donc reculer l'état tout seul,
sans qu'on ait à y penser.

Teste l'**import d'un fichier** (bouton **Importer**) :

☐ L'écran explique quel format de fichier il attend.
☐ Un fichier mal formé est refusé avec un message clair, sans rien importer.

---

### 2.4 — Livraisons

C'est le cœur du module. Trois zones : les missions, ce qui reste à assigner,
et la carte.

☐ Les **8 missions** apparaissent avec leur statut.
☐ Le filtre par statut fonctionne.
☐ Le filtre par livreur fonctionne.

Ouvre la mission **livrée de Joseph Tshibangu** (Pascal Ilunga, Likasi) :

☐ Les trois preuves sont là : colis scanné, **photo**, **signature**.
☐ La photo s'affiche (une image de démonstration : des cartons devant une porte).
☐ La signature est redessinée comme un tracé, pas comme une image floue.
☐ Le bouton **Certifier** est présent — ne clique pas encore, on le garde pour la partie 4.

Ouvre la mission **échouée de David Mutombo** :

☐ Le motif d'échec est visible en entier : « Client absent après trois appels… ».

Ouvre la mission **refusée** :

☐ Le motif du refus est visible : « Moto en panne… ».

💡 Un refus se trace, il ne s'efface pas. C'est ce qui permet de voir qu'un
livreur décline systématiquement.

Assigner une nouvelle mission (bouton **Assigner**) :

☐ **3 groupes** de colis à livrer apparaissent — et **aucun** colis à retirer à
   l'entrepôt ou en point relais.
☐ Les **EXPRESS** sont proposés en premier.
☐ Le groupe de Béatrice Mwadi indique ce qui reste à encaisser.
☐ La carte permet de poser le point de livraison à la souris.
☐ Choisis un livreur, valide : la mission apparaît aussitôt en **PROPOSEE**.

⚠️ Vérifie ce point, il est essentiel : un colis **déjà confié** à un livreur
ne doit **plus** apparaître dans la liste à assigner. Sinon deux livreurs
partiraient chercher le même carton.

---

### 2.5 — Équipe *(admin seulement)*

☐ Les 6 comptes apparaissent avec leur rôle.
☐ Créer un utilisateur : le formulaire exige un mot de passe d'au moins 8 caractères.
☐ Un e-mail déjà utilisé est refusé.
☐ Désactiver un compte le marque comme inactif.
☐ **Tu ne peux pas te désactiver toi-même** — c'est volontaire.

---

### 2.6 — Rapports *(admin seulement)*

☐ Les statistiques s'affichent sans erreur.
☐ Changer la période change les chiffres.
☐ Le tableau des colis se lit correctement.
☐ L'export produit un fichier ouvrable dans un tableur.

---

### 2.7 — Paramètres *(admin seulement)*

☐ Le nom de l'entreprise est modifiable, et la modification tient après rafraîchissement.
☐ Les **3 points relais** apparaissent avec leurs frais.
☐ Les **4 zones de livraison** apparaissent avec leurs frais.
☐ Créer une zone fonctionne ; elle est aussitôt proposée sur la fiche d'un colis.
☐ Désactiver un point relais le retire des choix proposés, sans effacer l'historique.

---

### 2.8 — Le verrouillage des rôles

💡 C'est le test de sécurité le plus important du back-office. Déconnecte-toi,
et reconnecte-toi avec **`agent@melc.cd` / `melc1234`**.

☐ Les entrées **Équipe**, **Rapports** et **Paramètres** ont **disparu** du menu.
☐ Clients, Colis et Livraisons restent accessibles et fonctionnent normalement.

⚠️ Le menu qui disparaît n'est qu'une politesse. La vraie barrière est sur le
serveur : même en connaissant l'adresse exacte, un agent se fait refuser
l'accès. C'est ce que vérifient les tests automatisés — tu n'as pas à le
refaire à la main.

---

## Partie 3 — L'application mobile

> ⚠️ **Partie dépassée.** L'application a été refaite (rouge et noir) et ne
> tourne plus dans Expo Go. Pour la tester, suis le guide
> [06 — Créer une mission et tester l'app](06-creer-une-mission-et-tester-l-app.md),
> qui remplace cette partie et la partie 4.

⚠️ **Avant tout : dire à l'application de parler à ton PC.**

Par défaut, l'app de développement vise le **serveur de production**. Si tu la
lances telle quelle, tu travailleras sur les **vraies données**, pas sur la
démonstration. Il faut donc changer deux lignes.

🖥️ Ouvre `mobile/src/config.ts` et modifie :

```ts
const URL_LOCALE = 'http://10.227.236.32:8000/api';
//                        ↑ l'adresse de ton PC sur le Wi-Fi

const CIBLE_EN_DEVELOPPEMENT: 'local' | 'production' = 'local';
```

💡 `localhost` ne marcherait pas : pour le téléphone, « localhost » désigne le
téléphone lui-même. Il faut l'adresse de ton PC sur le réseau Wi-Fi.

🖥️ Si l'app affiche « Serveur injoignable », c'est presque toujours que cette
adresse a changé — ta box en attribue une nouvelle à chaque redémarrage :

```bash
ip -4 -o addr show scope global | awk '{print $2, $4}'
```

Prends la ligne `wlp2s0`, sans le `/24`.

⚠️ **À remettre sur `'production'` avant toute publication.** Oublier cette
ligne enverrait tous les livreurs vers un ordinateur éteint. (Le garde-fou du
code empêche une version publiée de viser ton PC — mais ne t'y fie pas seul.)

### Démarrer l'application

🖥️ Dans un **quatrième** terminal :

```bash
cd ~/Projects/Melc/mobile
npx expo start
```

Puis, selon ce dont tu disposes :
- **Ton téléphone** : ouvre Expo Go et scanne le QR code affiché. Le téléphone
  doit être sur le **même Wi-Fi** que le PC.
- **Un émulateur Android** : tape `a` dans le terminal.

☐ L'écran de connexion s'affiche avec le logo MELC.

### Le livreur

Connecte-toi avec **`livreur@melc.cd` / `melc1234`** (Marie Kabila).

☐ Les onglets affichés sont : **Mes missions**, **Scanner**, **Bureau**, **Profil**.
☐ Marie voit **3 missions** : une proposée, une en cours, une livrée.
☐ Elle ne voit **aucune** mission de Joseph ou de David.

⚠️ Vérifie ce dernier point avec soin : c'est la garantie qu'un livreur ne peut
pas fouiller le travail des autres. Elle est assurée par le serveur, pas par
l'écran.

Ouvre la mission **en cours** (Chantal Ngoy, Av. Kambove 4, Ruashi) :

☐ L'adresse et le téléphone du client sont lisibles **sans zoomer**.
☐ La carte affiche le point de livraison.
☐ Le colis déjà scanné est signalé comme tel.
☐ Le bouton d'appel ouvre le téléphone sur le bon numéro.

### Un compte qui n'est pas livreur

Déconnecte-toi, connecte-toi avec **`agent@melc.cd`** :

☐ Un écran explique que l'application est réservée aux livreurs.
☐ Aucune mission n'est visible.

---

## Partie 4 — Le cycle complet, bureau ↔ terrain

💡 C'est le test qui compte vraiment. Les parties précédentes vérifient des
écrans ; celle-ci vérifie que le logiciel **tient debout de bout en bout** :
une marchandise part du bureau, traverse la ville, et revient certifiée.

Garde le back-office ouvert sur un écran et le téléphone dans la main.

### Étape 1 — Le livreur accepte *(téléphone)*

Reconnecte-toi en **`livreur@melc.cd`**. Ouvre la mission **proposée** —
Serge Kabongo, Av. Lumumba 230, **2 colis**.

☐ Les deux colis sont listés : Écrans plats 43" et Barres de son.
☐ **Accepter** fait passer la mission en **acceptée**.
☐ **Sur le back-office**, la mission change de statut — au rafraîchissement au pire.

### Étape 2 — Le livreur démarre *(téléphone)*

☐ **Démarrer la tournée** fait passer la mission en **en cours**.
☐ L'écran de remise s'ouvre sur la première étape : le scan.

### Étape 3 — Les trois preuves *(téléphone)*

**Scan** — affiche l'étiquette de `MELC-2026-00015` sur l'écran du PC et scanne-la.

☐ Le colis est compté : « 1 colis sur 2 ».
☐ Scanner **deux fois le même** colis est refusé avec un message clair.
☐ Scanner un colis **d'une autre mission** (essaie `MELC-2026-00019`) est refusé
   par « Ce colis ne fait pas partie de cette mission ».
☐ Sans caméra, la **saisie manuelle** de la référence fonctionne aussi.
☐ Scanne le second colis : « 2 colis sur 2 ».

**Photo** — prends une photo de n'importe quoi.

☐ La photo part et s'affiche.
☐ La reprendre remplace l'ancienne.

**Signature** — signe avec le doigt.

☐ Le tracé suit le doigt sans saccade.
☐ Effacer et recommencer fonctionne.

### Étape 4 — La clôture *(téléphone)*

☐ **Clôturer** est refusé tant qu'il manque une preuve.
☐ Avec les trois preuves, la clôture passe.
☐ Cette mission-ci ne demande **aucun encaissement** : les colis sont déjà payés.
☐ La mission passe en **livrée**.

⚠️ Essaie de clôturer en sautant la photo. Le serveur doit refuser, même si
l'écran te laissait passer. C'est ce refus qui donne sa valeur à la preuve de
livraison le jour où un client conteste avoir reçu sa marchandise.

### Étape 5 — Le bureau certifie *(back-office)*

Retourne sur **Livraisons**, ouvre la mission que tu viens de terminer :

☐ Les trois preuves sont là : les 2 colis scannés, ta photo, ta signature.
☐ **Certifier** marque la mission comme certifiée, avec ton nom et l'heure.
☐ Les deux colis sont passés à **REMIS** dans la page Colis.

☐ Fais de même avec la mission de Joseph (Pascal Ilunga, Likasi), laissée
   exprès non certifiée.

### Étape 6 — L'encaissement chez le client

💡 Le cas le plus délicat du module : le client paie au livreur, sur le pas de
sa porte, et l'argent doit se retrouver dans la comptabilité du bureau.

Connecte-toi en **`livreur3@melc.cd`** (David Mutombo), mission de
**Freddy Kasongo** — 135 $ à encaisser.

☐ L'app annonce clairement le montant attendu.
☐ Accepte, démarre, fournis les trois preuves.
☐ À la clôture, saisis **100 $ en cash**.
☐ **Sur le back-office**, le colis affiche **partiel**, avec 35 $ restants.
☐ Encaisse les 35 $ restants depuis le back-office : le colis passe à **payé**.

### Étape 7 — La messagerie en temps réel

💡 Ce test échoue silencieusement si Reverb n'est pas démarré : les messages
arrivent quand même, mais seulement au rafraîchissement. Garde donc le terminal
2 sous les yeux.

Ouvre la conversation d'une mission des deux côtés — la fiche mission au
back-office, l'écran **Bureau** sur le téléphone.

☐ Un message envoyé du **téléphone** apparaît sur le PC **sans rafraîchir**.
☐ Un message envoyé du **PC** apparaît sur le téléphone **sans rafraîchir**.
☐ La pastille de messages non lus s'efface quand la conversation est ouverte.
☐ Marie a **un message non lu** en arrivant (« Elle arrive dans dix minutes… »).
☐ Marie ne voit **pas** la conversation de Joseph.

---

## Partie 5 — Le site vitrine

🖥️ Dans un terminal :

```bash
cd ~/Projects/Melc/site
npm run dev
```

☐ Les 7 pages s'ouvrent sans erreur.
☐ Le menu fonctionne, y compris sur un écran étroit (réduis la fenêtre).
☐ La page **Confidentialité** est accessible — le Play Store l'exige.
☐ Les coordonnées de la page **Contact** sont les bonnes (des textes provisoires
   restent peut-être à remplacer).
☐ Les prix de la page **Tarifs** sont les bons (idem).
☐ Aucun lien ne mène à une page introuvable.

---

## Partie 6 — Remettre le jeu de démonstration à neuf

💡 Après ce parcours, la base est dans un état quelconque : des missions
terminées, des paiements enregistrés, des clients créés à la main. Pour tout
refaire depuis un état propre, on reconstruit la base.

⚠️ Cette commande **efface tout** dans `melc_db`. C'est sans danger tant qu'il
n'y a que des données de démonstration — mais lis-la deux fois avant de la
taper, et n'y touche **jamais** sur le serveur en ligne.

🖥️
```bash
cd ~/Projects/Melc/backend
php artisan migrate:fresh --seed
php artisan db:seed --class=DemoSeeder
```

✅ Un tableau récapitulatif s'affiche : 6 comptes, 12 clients, 30 colis, 8 missions.

💡 La première commande reconstruit les tables et crée le compte
`admin@melc.local` indispensable au logiciel. La seconde ajoute par-dessus la
clientèle et les livraisons fictives. Le jeu de démonstration est décrit dans
`backend/database/seeders/DemoSeeder.php` — chaque colis y est une ligne
lisible, que tu peux modifier pour éprouver un cas qui t'intéresse.

---

## Fiche de secours — je suis bloqué

| Le message | Ce qui se passe | Quoi faire |
|------------|-----------------|------------|
| Le back-office affiche « Une erreur est survenue » partout | Laravel n'est pas démarré | Terminal 1 : `php artisan serve` |
| Les messages n'arrivent qu'au rafraîchissement | Reverb n'est pas démarré | Terminal 2 : `php artisan reverb:start` |
| L'app mobile affiche « Serveur injoignable » | L'adresse du PC a changé, ou le téléphone n'est pas sur le même Wi-Fi | [Partie 3](#partie-3--lapplication-mobile) |
| L'app mobile montre des données inconnues | Elle parle encore au serveur de production | `CIBLE_EN_DEVELOPPEMENT = 'local'` dans `mobile/src/config.ts` |
| La messagerie reste muette, sans erreur | Les clés Reverb diffèrent entre serveur et application | `REVERB_APP_KEY` (backend/.env), `VITE_REVERB_APP_KEY` (frontend/.env) et `REVERB_CLE` (mobile/src/config.ts) doivent être **identiques** |
| `connection refused` sur le port 5432 | PostgreSQL n'est pas démarré | `sudo systemctl start postgresql` |
| Le scan refuse un colis qui est pourtant dans la mission | La référence saisie comporte une faute | Recopie-la depuis la fiche colis : `MELC-2026-000XX` |
| La photo de preuve s'affiche cassée | Le fichier a disparu du disque | Reconstruis le jeu de démonstration ([partie 6](#partie-6--remettre-le-jeu-de-démonstration-à-neuf)) |

---

Guides précédents : [1 — mise en service du serveur](01-mise-en-service-du-serveur.md) ·
[2 — mise en ligne](02-mise-en-ligne.md) ·
[3 — publier l'app mobile](03-publier-app-mobile.md) ·
[4 — lancer les tests](04-lancer-les-tests.md)
