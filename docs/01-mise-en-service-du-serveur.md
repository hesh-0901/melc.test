# Guide 1 — Mettre en service le serveur MELC Express

Ce guide t'accompagne pas à pas pour transformer un serveur Hetzner tout neuf
en une machine sûre, prête à héberger le site vitrine, le logiciel et la base
de données de MELC Express.

Aucune connaissance préalable n'est supposée. Prends ton temps : rien ici
n'est urgent, et **il vaut mieux comprendre une étape que d'aller vite**.

---

## Sommaire

- [Comment lire ce guide](#comment-lire-ce-guide)
- [Partie 0 — Comprendre ce qu'on fait](#partie-0--comprendre-ce-quon-fait)
- [Partie 1 — Le vocabulaire indispensable](#partie-1--le-vocabulaire-indispensable)
- [Partie 2 — Se connecter au serveur](#partie-2--se-connecter-au-serveur)
- [Partie 3 — Ce qui est déjà fait](#partie-3--ce-qui-est-déjà-fait)
- [Partie 4 — Étape 5 : fermer les portes](#partie-4--étape-5--fermer-les-portes-)
- [Partie 5 — Étape 6 : le pare-feu](#partie-5--étape-6--le-pare-feu)
- [Partie 6 — Étape 7 : le videur (fail2ban)](#partie-6--étape-7--le-videur-fail2ban)
- [Partie 7 — Étape 8 : les mises à jour automatiques](#partie-7--étape-8--les-mises-à-jour-automatiques)
- [Partie 8 — Étape 9 : l'heure de Lubumbashi](#partie-8--étape-9--lheure-de-lubumbashi)
- [Partie 9 — Vérification finale](#partie-9--vérification-finale)
- [Fiche de secours](#fiche-de-secours--je-suis-bloqué)

---

## Comment lire ce guide

Les conventions utilisées partout dans le document :

| Symbole | Signification |
|---------|---------------|
| 💡 | **Pourquoi** on fait ça — lis toujours cette partie en premier |
| 🖥️ | Une commande **à taper** dans ton terminal |
| ✅ | Ce que tu **dois voir** si tout va bien |
| ⚠️ | Un point où une erreur coûte cher — ralentis |
| 🆘 | Que faire si ça ne marche pas |

Quand tu vois un bloc comme celui-ci, c'est à copier-coller tel quel :

```bash
une commande à taper
```

Tu peux copier avec la souris et coller dans le terminal avec
`Ctrl + Shift + V` (le `Ctrl + V` habituel ne fonctionne pas dans un
terminal Linux).

---

## Partie 0 — Comprendre ce qu'on fait

### Le serveur, c'est quoi au juste ?

Imagine que tu viens de **louer un local commercial vide** à Falkenstein, en
Allemagne. C'est ça, ton serveur : un ordinateur qui tourne 24h/24 dans un
centre de données, que tu paies ~5 € par mois, et auquel tu accèdes à
distance.

Ce local a une adresse dans la rue : c'est son **adresse IP**,
`5.75.162.98`. N'importe qui sur Internet peut se présenter devant cette
porte.

Aujourd'hui, ce local est **vide et grand ouvert**. Notre travail se fait en
deux temps :

1. **Le sécuriser** — c'est l'objet de ce guide
2. **L'aménager** — installer le serveur web, la base de données, etc.
   (guide suivant)

### Pourquoi sécuriser AVANT d'installer ?

💡 Parce qu'un serveur neuf est attaqué dans l'heure qui suit sa création.

Ce n'est pas de la paranoïa et ça n'a rien de personnel : des robots
balaient en permanence toutes les adresses IP d'Internet, à la recherche de
machines mal protégées. Ils essaient des milliers de mots de passe à la
seconde. Une machine compromise sert ensuite à envoyer du spam, miner de la
cryptomonnaie ou attaquer d'autres serveurs.

Tu ne mettrais pas ta marchandise dans un entrepôt avant d'avoir posé une
serrure. C'est exactement le même raisonnement.

### Ce qu'on va construire au total

Un seul serveur portera tout MELC Express :

| Adresse | Ce qu'on y trouvera |
|---------|---------------------|
| `melcexpress.com` | le site vitrine public |
| `app.melcexpress.com` | le logiciel de gestion (colis, clients, paiements) |
| `api.melcexpress.com` | l'API Laravel, le moteur du logiciel |
| *(invisible depuis Internet)* | la base de données PostgreSQL |

---

## Partie 1 — Le vocabulaire indispensable

Six mots à connaître. Après ça, tout le reste devient lisible.

### `root` — le patron absolu

C'est le compte tout-puissant du serveur. Il peut **tout** faire, y compris
détruire le système entier en une commande, sans aucune demande de
confirmation.

💡 Travailler en `root` en permanence, c'est manipuler des marchandises sans
gants ni casque. Ça marche, jusqu'au jour où ça ne marche plus. Une faute de
frappe suffit.

### `melc` — ton compte de travail

Un compte normal, sans pouvoirs particuliers. C'est avec lui que tu
travailleras désormais.

### `sudo` — demander les pouvoirs, ponctuellement

Quand `melc` a besoin d'un droit d'administrateur, il préfixe sa commande par
`sudo` :

```bash
sudo apt-get install nginx
```

💡 C'est la différence entre « je porte les clés du coffre en permanence » et
« je vais chercher les clés du coffre, uniquement quand j'en ai besoin ». Le
geste explicite te fait réfléchir une demi-seconde avant une action
dangereuse.

⚠️ **Point qui va te surprendre.** Aujourd'hui tu es connecté en `root`, donc
les commandes fonctionnent sans `sudo`. À partir de l'étape 5, tu te
connecteras en `melc` et il faudra écrire `sudo` devant les commandes
d'administration. Si une commande répond `Permission denied`, c'est presque
toujours qu'il manque `sudo` devant.

### La clé SSH — ta serrure

Tu as créé une paire de fichiers sur ton PC :

| Fichier | Rôle | Règle absolue |
|---------|------|---------------|
| `~/.ssh/id_ed25519` | clé **privée** | Ne quitte **jamais** ton PC |
| `~/.ssh/id_ed25519.pub` | clé **publique** | Se donne sans risque |

💡 L'image juste : la clé **publique** est une **serrure** que tu poses sur la
porte du serveur. La clé **privée** est la seule **clé** qui l'ouvre. Tu peux
distribuer des serrures à qui tu veux — sans la clé, elles ne servent à rien.

C'est infiniment plus sûr qu'un mot de passe : un mot de passe se devine, se
tape à côté de quelqu'un, se réutilise ailleurs. Une clé de ce type ne se
devine pas, même avec tous les ordinateurs du monde.

Ta clé privée est elle-même protégée par ta phrase secrète. Deux verrous
successifs.

### SSH — le tunnel

C'est le moyen de piloter le serveur à distance depuis ton terminal. Tout ce
qui y transite est chiffré. C'est ta porte d'entrée quotidienne.

### Le pare-feu — le portail

Un serveur a 65 535 « portes » possibles, appelées **ports**, chacune
correspondant à un service. Le pare-feu décide lesquelles sont ouvertes.

| Port | Service | Décision |
|------|---------|----------|
| 22 | SSH (ton accès) | ouvert |
| 80 | Web non sécurisé (http) | ouvert |
| 443 | Web sécurisé (https) | ouvert |
| 5432 | Base de données PostgreSQL | **fermé** |
| tous les autres | — | **fermés** |

💡 PostgreSQL doit rester fermé : la base contiendra les données de tes
clients. Elle n'a aucune raison d'être joignable depuis Internet — seul le
logiciel, qui tourne sur la même machine, lui parlera.

---

## Partie 2 — Se connecter au serveur

Depuis ton terminal, sur ton PC :

🖥️ **Aujourd'hui** (tant que l'étape 5 n'est pas faite) :

```bash
ssh root@5.75.162.98
```

🖥️ **À partir de l'étape 5** :

```bash
ssh melc@5.75.162.98
```

✅ Tu obtiens une ligne qui se termine par `#` (root) ou `$` (melc). Tu es
dans le serveur : tout ce que tu tapes s'exécute **là-bas**, en Allemagne, et
non sur ton PC.

Pour ressortir : tape `exit`, ou `Ctrl + D`.

🆘 **Si tu vois `Permission denied (publickey)`** → ta clé n'est pas reconnue.
Ne recrée pas de clé, ne panique pas : passe à la [fiche de
secours](#fiche-de-secours--je-suis-bloqué).

### La console web Hetzner — ta porte de secours

Dans la console Hetzner, un bouton « Console » ouvre une fenêtre noire qui
demande `login:`.

💡 C'est l'équivalent de brancher un écran et un clavier directement sur la
machine. Elle passe par le réseau interne de Hetzner, **pas par Internet** :
elle fonctionne donc même quand le SSH est cassé.

Tu ne t'en sers **jamais** au quotidien. Elle existe pour le jour où plus
rien d'autre ne répond. Elle ne comprend que les mots de passe — c'est
pourquoi tu as défini un mot de passe `root` à l'étape 4.

⚠️ Cette console utilise un **clavier QWERTY**. Si ton clavier est AZERTY,
les lettres A/Q, Z/W, M et tous les chiffres sortiront ailleurs que là où tu
crois. C'est pour ça que ton mot de passe de secours ne doit contenir que des
lettres et des chiffres.

---

## Partie 3 — Ce qui est déjà fait

Récapitulatif, pour que tu saches où tu en es. **Tu n'as rien à retaper ici.**

| # | Étape | Ce que ça a changé |
|---|-------|--------------------|
| ✅ 1 | Système mis à jour | Les correctifs de sécurité parus depuis la création de l'image sont appliqués |
| ✅ 2 | Utilisateur `melc` créé | Un compte de travail existe, avec droits `sudo`, et ta clé SSH y est installée |
| ✅ 3 | Connexion `melc` testée | Vérifié : il entre avec ta clé et obtient les pleins pouvoirs via `sudo` |
| ✅ 4 | Mot de passe `root` défini | La console de secours Hetzner est utilisable |

💡 L'ordre n'était pas décoratif. On a créé et **testé** le nouvel accès
**avant** de fermer l'ancien. C'est la règle numéro un de l'administration à
distance : *on ne coupe jamais la branche sur laquelle on est assis.*

---

## Partie 4 — Étape 5 : fermer les portes ⚠️

**C'est l'étape la plus délicate du guide.** Une erreur ici peut te couper
l'accès à ton propre serveur. Rien d'irréparable — la console de secours est
là — mais lis chaque sous-étape avant de la taper.

### Ce qu'on va interdire, et pourquoi

| Interdiction | Raison |
|--------------|--------|
| Connexion SSH en `root` | `root` existe sur **toutes** les machines Linux du monde. C'est le nom que les robots essaient en premier. Le supprimer de l'équation élimine l'essentiel des attaques automatiques. |
| Connexion SSH par mot de passe | Un mot de passe peut être deviné par force brute. Une clé, non. En n'acceptant plus que les clés, il n'y a **plus rien à deviner**. |

⚠️ **Avant de commencer : garde ta session `root` actuelle ouverte** pendant
toute cette étape. C'est ton filet de sécurité. Si la nouvelle configuration
est mauvaise, cette session déjà établie continue de fonctionner et te permet
de réparer. Ferme-la seulement à la fin, après le test 5f.

### 5a. Regarder ce qui existe déjà

🖥️
```bash
ls /etc/ssh/sshd_config.d/
```

✅ Tu vois probablement `50-cloud-init.conf`. C'est un fichier posé par
Hetzner à la création du serveur, et il **autorise les mots de passe**.

💡 **Le piège à comprendre.** SSH lit ces fichiers par ordre alphabétique, et
pour chaque réglage, **c'est la première valeur rencontrée qui gagne** — pas
la dernière, contrairement à ce qu'on attendrait. Si notre fichier
s'appelait `99-melc.conf`, il serait lu *après* `50-cloud-init.conf` et nos
réglages seraient **purement et simplement ignorés, sans aucun message
d'erreur**. On croirait le serveur sécurisé alors qu'il ne le serait pas.

C'est pourquoi notre fichier s'appelle `10-melc-hardening.conf` : `10` passe
avant `50`.

### 5b. Écrire notre configuration

🖥️
```bash
cat > /etc/ssh/sshd_config.d/10-melc-hardening.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
EOF
```

💡 Décodage de cette commande, qui a l'air étrange :
- `cat > fichier` = « écris dans ce fichier »
- `<<'EOF'` = « tout ce qui suit, jusqu'à la ligne contenant `EOF`, est le
  contenu »
- `EOF` sur sa propre ligne ferme le bloc

C'est juste une façon de créer un fichier de plusieurs lignes sans ouvrir
d'éditeur de texte.

Et les quatre réglages :

| Réglage | Traduction |
|---------|-----------|
| `PermitRootLogin no` | root ne peut plus se connecter par SSH |
| `PasswordAuthentication no` | les mots de passe ne sont plus acceptés |
| `KbdInteractiveAuthentication no` | ferme une variante détournée du mot de passe |
| `PubkeyAuthentication yes` | les clés, elles, sont acceptées |

### 5c. Vérifier la syntaxe AVANT de redémarrer

🖥️
```bash
sshd -t && echo "syntaxe OK"
```

✅ Tu dois voir : `syntaxe OK`

⚠️ Si tu vois autre chose, **arrête-toi immédiatement**. Ne redémarre pas
SSH. Envoie-moi le message d'erreur. Redémarrer SSH avec une configuration
invalide, c'est se verrouiller dehors.

💡 Cette commande est un simulateur : elle relit la configuration et signale
les erreurs **sans rien appliquer**. Prends l'habitude de la lancer avant
tout redémarrage de SSH.

### 5d. Vérifier que nos réglages gagnent bien

🖥️
```bash
sshd -T | grep -Ei '^(permitrootlogin|passwordauthentication|pubkeyauthentication)'
```

✅ Tu dois lire exactement ces trois lignes :
```
permitrootlogin no
pubkeyauthentication yes
passwordauthentication no
```

⚠️ Si `passwordauthentication` affiche encore `yes`, c'est le problème
d'ordre des fichiers expliqué en 5a. **Ne continue pas**, dis-le-moi.

💡 `sshd -T` affiche la configuration **réellement appliquée**, tous fichiers
combinés. C'est la seule source de vérité — d'où l'intérêt de cette
vérification plutôt que de faire confiance au fichier qu'on vient d'écrire.

### 5e. Appliquer

🖥️
```bash
systemctl restart ssh
```

💡 Ta session actuelle **n'est pas coupée** : redémarrer SSH n'affecte que
les *nouvelles* connexions. Les connexions en cours survivent. C'est
précisément ce qui rend le filet de sécurité efficace.

### 5f. Le test qui compte ⚠️

**Sans fermer ta session root**, ouvre une **nouvelle fenêtre de terminal**
sur ton PC.

🖥️ Test 1 — le nouvel accès fonctionne :
```bash
ssh melc@5.75.162.98
```
✅ Tu entres sans mot de passe, l'invite se termine par `$`.

🖥️ Test 2 — l'ancien accès est bien fermé :
```bash
ssh root@5.75.162.98
```
✅ Tu obtiens `Permission denied (publickey)`. **C'est le résultat
souhaité** : ce refus est la preuve que ça fonctionne.

Une fois ces deux tests concluants, tu peux fermer ta session `root`
d'origine (`exit`). Elle a fait son travail.

🆘 Si le test 1 échoue, **ne ferme surtout pas la session root** et va à la
[fiche de secours](#fiche-de-secours--je-suis-bloqué).

---

À partir d'ici, tu es connecté en `melc` : **toutes les commandes qui suivent
commencent par `sudo`.**

---

## Partie 5 — Étape 6 : le pare-feu

💡 On installe le portail : trois portes ouvertes, tout le reste condamné.

⚠️ **L'ordre est vital.** On autorise le SSH **avant** d'allumer le pare-feu.
Dans l'autre sens, le pare-feu démarre en bloquant tout, y compris ta propre
connexion, et te déconnecte instantanément. C'est l'accident le plus courant
chez les débutants.

🖥️
```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
```

💡 `ufw` signifie *Uncomplicated Firewall* — le pare-feu simplifié d'Ubuntu.
`OpenSSH` est un raccourci pour le port 22.

🖥️ Puis on l'allume :
```bash
sudo ufw enable
```

Il demande confirmation, avec un avertissement sur la possible coupure de la
connexion SSH. Réponds `y`. C'est sans danger : on vient précisément
d'autoriser le SSH.

🖥️ Vérifier :
```bash
sudo ufw status verbose
```

✅ Tu dois voir `Status: active` et les trois règles (22, 80, 443).

---

## Partie 6 — Étape 7 : le videur (fail2ban)

💡 Le pare-feu laisse le port SSH ouvert — il le faut bien, c'est ton accès.
Des robots vont donc continuer à s'y présenter. `fail2ban` est le videur : il
surveille les tentatives, et **bannit automatiquement** toute adresse IP qui
échoue trop souvent.

🖥️
```bash
sudo apt-get install -y fail2ban
```

⚠️ **Il ne fonctionne pas correctement tel quel sur Ubuntu 24.04.** Par
défaut, fail2ban lit le fichier `/var/log/auth.log`, qu'Ubuntu 24.04 n'écrit
plus (les journaux sont passés dans un autre système, `systemd`). Sans la
configuration ci-dessous, fail2ban tourne en surveillant… un fichier vide. Il
paraît actif mais ne protège rien.

🖥️
```bash
sudo tee /etc/fail2ban/jail.local > /dev/null <<'EOF'
[sshd]
enabled  = true
backend  = systemd
maxretry = 5
bantime  = 1h
EOF
```

💡 Ici on écrit avec `sudo tee` au lieu de `cat >`, parce que `melc` n'a pas
le droit d'écrire dans `/etc`. La redirection `>` s'appliquerait **avant** le
`sudo` et échouerait ; `tee` contourne proprement le problème. Traduction des
réglages : après **5** échecs, l'adresse est bannie **1 heure**.

🖥️
```bash
sudo systemctl restart fail2ban
sudo fail2ban-client status sshd
```

✅ Tu vois une prison active, avec des compteurs à zéro.

💡 Reviens taper cette dernière commande dans quelques jours : tu y liras la
liste des adresses IP déjà bannies. C'est instructif — et ça rend très
concret pourquoi on a fait tout ça.

---

## Partie 7 — Étape 8 : les mises à jour automatiques

💡 Des failles de sécurité sont découvertes chaque semaine dans les logiciels
du serveur. Les correctifs existent, mais quelqu'un doit les appliquer. Ce
« quelqu'un », ce ne sera pas toi tous les matins : on automatise.

🖥️
```bash
sudo apt-get install -y unattended-upgrades
cat /etc/apt/apt.conf.d/20auto-upgrades
```

✅ Tu dois voir deux lignes se terminant par `"1";`

🖥️ Si le fichier est absent ou contient `"0"` :
```bash
sudo dpkg-reconfigure -plow unattended-upgrades
```
→ répondre **Yes** dans l'écran bleu.

💡 Seules les mises à jour **de sécurité** sont appliquées automatiquement,
pas les changements de version majeurs. Le risque qu'une mise à jour casse
ton application reste donc très faible, alors que le risque de rester
vulnérable, lui, est certain.

---

## Partie 8 — Étape 9 : l'heure de Lubumbashi

💡 Un serveur neuf est réglé sur UTC, le temps universel. Lubumbashi est à
UTC+2. Sans ce réglage, tous les journaux et — plus grave — toutes les dates
enregistrées par le logiciel (arrivée d'un colis, paiement reçu) seraient
décalées de deux heures. Ce genre de bug se découvre six mois plus tard, en
lisant un rapport incohérent.

🖥️
```bash
sudo timedatectl set-timezone Africa/Lubumbashi
timedatectl
```

✅ La ligne `Time zone` affiche `Africa/Lubumbashi (CAT, +0200)`

---

## Partie 9 — Vérification finale

Les quatre commandes qui confirment que tout est en place :

🖥️
```bash
sudo sshd -T | grep -Ei '^(permitrootlogin|passwordauthentication)'
sudo ufw status
sudo fail2ban-client status sshd
timedatectl | grep "Time zone"
```

✅ Résultats attendus :

| Commande | Attendu |
|----------|---------|
| `sshd -T` | `permitrootlogin no` et `passwordauthentication no` |
| `ufw status` | `Status: active`, ports 22/80/443 |
| `fail2ban-client` | prison `sshd` active |
| `timedatectl` | `Africa/Lubumbashi` |

Si les quatre répondent correctement : **ton serveur est sécurisé.** Il est
prêt à être aménagé.

### Ce que tu as accompli

- Le compte le plus attaqué d'Internet (`root`) ne peut plus se connecter
- Il n'existe plus aucun mot de passe à deviner sur ton serveur
- Trois portes ouvertes sur 65 535 ; tes futures données clients sont
  injoignables depuis l'extérieur
- Les insistants sont bannis automatiquement
- Les correctifs de sécurité s'appliquent seuls
- Les dates seront justes

**Prochaine étape (guide 2) :** installer Nginx, PHP, PostgreSQL et Node.js,
puis mettre le site vitrine en ligne.

---

## Fiche de secours — « je suis bloqué »

### `Permission denied (publickey)` en essayant `melc`

D'abord, vérifie l'évidence :

🖥️ Sur **ton PC** :
```bash
ssh-add -l
```
✅ Tu dois voir une ligne contenant `melc-prod`. Sinon :
```bash
ssh-add ~/.ssh/id_ed25519
```
(il te demandera ta phrase secrète)

Si le problème persiste et que tu as encore une session `root` ouverte,
répare depuis celle-ci :

🖥️
```bash
ls -la /home/melc/.ssh/
```
✅ Il faut `drwx------` sur le dossier et `-rw-------` sur
`authorized_keys`, tous deux appartenant à `melc`. SSH refuse par principe
des permissions trop ouvertes.

### Plus aucune connexion SSH ne fonctionne

Ce n'est pas grave, et c'est exactement le cas prévu.

1. Va sur la console Hetzner Cloud, serveur `melc-prod`
2. Clique sur **Console** (icône en haut à droite)
3. `login:` → tape `root`
4. `Password:` → ton mot de passe de secours (⚠️ clavier **QWERTY**, rien ne
   s'affiche pendant la frappe)
5. Tu es dans la machine, en root. Pour annuler le durcissement SSH :

```bash
rm /etc/ssh/sshd_config.d/10-melc-hardening.conf
systemctl restart ssh
```

Tu reviens à l'état d'avant l'étape 5, et on reprend tranquillement.

### Le pare-feu m'a coupé

Même procédure : console Hetzner, puis

```bash
ufw disable
```

### Une commande répond `Permission denied` (hors SSH)

Il manque `sudo` devant. C'est la cause dans la quasi-totalité des cas.

### Je ne sais plus où je suis

🖥️
```bash
whoami        # quel utilisateur
hostname      # quelle machine : "melc-prod" = le serveur
```

Si `hostname` ne répond pas `melc-prod`, tu es sur ton PC, pas sur le
serveur.

---

## Mémo — les commandes du quotidien

| Besoin | Commande |
|--------|----------|
| Se connecter | `ssh melc@5.75.162.98` |
| Ressortir | `exit` |
| Voir les IP bannies | `sudo fail2ban-client status sshd` |
| Voir le pare-feu | `sudo ufw status` |
| Mettre à jour à la main | `sudo apt-get update && sudo apt-get upgrade` |
| Espace disque restant | `df -h /` |
| Mémoire utilisée | `free -h` |

---

## Les trois règles à ne jamais oublier

1. **Ne coupe jamais la branche sur laquelle tu es assis.** Avant de fermer
   un accès, ouvre et **teste** le nouveau. Garde toujours une session
   ouverte quand tu modifies SSH ou le pare-feu.
2. **Ta clé privée ne quitte jamais ton PC.** Ni par email, ni dans Git, ni
   dans une conversation. Jamais.
3. **Vérifie après avoir appliqué.** Une commande qui ne renvoie pas d'erreur
   n'a pas forcément fait ce que tu croyais — d'où les ✅ à chaque étape.
