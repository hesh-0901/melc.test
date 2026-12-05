# Guide 2 — Mettre MELC Express en ligne

Le guide 1 a **sécurisé** le serveur. Celui-ci l'**aménage** : installer les
logiciels, brancher le nom de domaine `melcexpress.com`, y déposer le site
vitrine, le back-office et l'API, et poser le cadenas HTTPS.

À la fin, ces quatre adresses répondront depuis n'importe où dans le monde :

| Adresse | Ce qu'on y trouve |
|---------|-------------------|
| `melcexpress.com` | le site vitrine public |
| `www.melcexpress.com` | la même chose (redirigé) |
| `app.melcexpress.com` | le back-office : colis, clients, paiements |
| `api.melcexpress.com` | l'API Laravel (servira surtout à l'app mobile) |

Compte **2 à 4 heures** si tout se passe bien, réparties sur plusieurs
séances si tu veux. Rien n'est urgent. Chaque partie se termine par une
vérification : ne passe à la suivante que si le ✅ est vert.

---

## Sommaire

- [Comment lire ce guide](#comment-lire-ce-guide)
- [Partie 0 — Le plan d'ensemble](#partie-0--le-plan-densemble)
- [Partie 1 — Brancher le nom de domaine (DNS)](#partie-1--brancher-le-nom-de-domaine-dns)
- [Partie 2 — Reconnaître le terrain](#partie-2--reconnaître-le-terrain)
- [Partie 3 — Installer les outils](#partie-3--installer-les-outils)
- [Partie 4 — La base de données](#partie-4--la-base-de-données)
- [Partie 5 — Déposer le code sur le serveur](#partie-5--déposer-le-code-sur-le-serveur)
- [Partie 6 — Mettre l'API Laravel en route](#partie-6--mettre-lapi-laravel-en-route)
- [Partie 7 — Construire les deux sites React](#partie-7--construire-les-deux-sites-react)
- [Partie 8 — Nginx : ouvrir les trois adresses](#partie-8--nginx--ouvrir-les-trois-adresses)
- [Partie 9 — Le cadenas HTTPS](#partie-9--le-cadenas-https)
- [Partie 10 — Le test bout en bout](#partie-10--le-test-bout-en-bout)
- [Partie 11 — Quitter Vercel proprement](#partie-11--quitter-vercel-proprement)
- [Partie 12 — Déployer une mise à jour, plus tard](#partie-12--déployer-une-mise-à-jour-plus-tard)
- [Partie 13 — Les sauvegardes](#partie-13--les-sauvegardes)
- [Partie 14 — La messagerie en temps réel](#partie-14--la-messagerie-en-temps-réel)
- [Fiche de secours](#fiche-de-secours--je-suis-bloqué)
- [Mémo des commandes](#mémo-des-commandes)

---

## Comment lire ce guide

Mêmes conventions que le guide 1 :

| Symbole | Signification |
|---------|---------------|
| 💡 | **Pourquoi** on fait ça — lis toujours cette partie en premier |
| 🖥️ | Une commande **à taper** |
| ✅ | Ce que tu **dois voir** si tout va bien |
| ⚠️ | Un point où une erreur coûte cher — ralentis |
| 🆘 | Que faire si ça ne marche pas |

⚠️ **Une précision qui évite beaucoup de confusion.** Certaines commandes se
tapent sur **ton PC**, d'autres sur **le serveur**. C'est indiqué à chaque
fois. En cas de doute :

```bash
hostname
```

Si ça répond `melc-prod`, tu es sur le serveur. Sinon tu es sur ton PC.

Sauf mention contraire, tu es connecté au serveur avec le compte `melc` :

```bash
ssh melc@5.75.162.98
```

Et rappel du guide 1 : en tant que `melc`, les commandes d'administration
demandent `sudo` devant. Si une commande répond `Permission denied`, c'est
presque toujours ça.

---

## Partie 0 — Le plan d'ensemble

### Ce qu'on va installer

Reprenons l'image du local commercial. Le guide 1 a posé la serrure et le
portail. Maintenant on installe le mobilier :

| Logiciel | Son rôle, en une phrase |
|----------|-------------------------|
| **Nginx** | Le réceptionniste : il reçoit toutes les visites et les oriente |
| **PHP-FPM** | Le moteur qui fait tourner Laravel (ton API) |
| **PostgreSQL** | Le classeur où sont rangés clients, colis et paiements |
| **Node.js** | L'outil qui transforme ton code React en fichiers pour navigateur |

### Le chemin d'une visite

Quand quelqu'un tape `app.melcexpress.com` dans son navigateur :

```
   Navigateur du client
          │
          │  1. « où est app.melcexpress.com ? »
          ▼
      DNS mondial ──────────► « à l'adresse 5.75.162.98 »
          │
          │  2. la visite part vers ton serveur
          ▼
   ┌──────────────────────────────────────────────┐
   │  Ton serveur, 5.75.162.98                    │
   │                                              │
   │   Pare-feu (port 443 ouvert) ── Nginx        │
   │                                    │         │
   │             ┌──────────────────────┼───────┐ │
   │             ▼                      ▼       │ │
   │   fichiers du back-office    l'adresse /api │ │
   │   (frontend/dist)                  │        │ │
   │                                    ▼        │ │
   │                              PHP-FPM ► Laravel
   │                                    │        │ │
   │                                    ▼        │ │
   │                              PostgreSQL     │ │
   │             (invisible depuis Internet)     │ │
   │             └───────────────────────────────┘ │
   └──────────────────────────────────────────────┘
```

### 💡 Une décision importante, prise pour toi

Ton back-office appelle l'API avec l'adresse **relative** `/api` — regarde la
première ligne de `frontend/src/lib/api.ts` :

```ts
const BASE_URL = '/api';
```

« Relative » veut dire : *le serveur sur lequel je suis déjà*. Donc si le
back-office est servi sur `app.melcexpress.com`, il appellera
`app.melcexpress.com/api/...`.

On va donc faire en sorte que **`app.melcexpress.com` serve les deux** : les
pages du back-office **et** l'API, sur la même adresse.

Pourquoi c'est un bon choix :

- **Aucune ligne de code à modifier.** Ça marchera en production exactement
  comme sur ton PC.
- **Aucun problème de CORS.** Les navigateurs bloquent par sécurité les
  pages qui appellent une autre adresse que la leur. En restant sur la même
  adresse, le problème n'existe tout simplement pas. (Si tu as déjà entendu
  des développeurs jurer contre « le CORS », c'est de ça qu'il s'agit — on
  s'en dispense.)
- **Rien de perdu.** On monte quand même `api.melcexpress.com` en parallèle,
  parce que l'app mobile, elle, en aura besoin : une application Android ne
  vit pas « sur » une adresse web, elle doit appeler une adresse complète.

Les deux portes mènent au même Laravel. Un seul moteur, deux entrées.

---

## Partie 1 — Brancher le nom de domaine (DNS)

💡 **Ce qu'est le DNS.** Ton serveur a une adresse chiffrée, `5.75.162.98`.
Personne ne va la retenir. Le DNS est l'annuaire mondial qui traduit
`melcexpress.com` en `5.75.162.98`. Créer un « enregistrement A », c'est
écrire une ligne dans cet annuaire.

⚠️ **On commence par là et c'est volontaire.** Une modification DNS met de
quelques minutes à quelques heures à se répandre dans le monde. En la
lançant maintenant, elle aura le temps de se propager pendant que tu
installes les logiciels. Et surtout : les certificats HTTPS de la partie 9
**exigent** que le DNS fonctionne déjà.

### 1a. Aller chez ton registrar

Connecte-toi là où tu as acheté `melcexpress.com` et cherche la section
**DNS**, **Zone DNS** ou **Gestion des enregistrements**.

⚠️ **Si le domaine pointe actuellement vers Vercel**, tu vas y trouver des
lignes existantes de type `CNAME` vers `cname.vercel-dns.com`, ou un `A`
vers une adresse commençant par `76.` — **supprime-les d'abord**. Deux
réglages contradictoires pour le même nom donnent un résultat imprévisible.

### 1b. Créer les quatre lignes

| Type | Nom | Valeur | TTL |
|------|-----|--------|-----|
| `A` | `@` | `5.75.162.98` | 300 |
| `A` | `www` | `5.75.162.98` | 300 |
| `A` | `app` | `5.75.162.98` | 300 |
| `A` | `api` | `5.75.162.98` | 300 |

Décodage :

- **`@`** signifie « le domaine nu », donc `melcexpress.com` lui-même.
- **`A`** veut dire « ce nom pointe vers cette adresse IPv4 ».
- **TTL 300** = 300 secondes. C'est la durée pendant laquelle le reste du
  monde a le droit de mémoriser la réponse. Une valeur basse pendant
  l'installation te permet de corriger vite si tu te trompes. Tu pourras la
  remonter à 3600 quand tout sera stable.

💡 Certains registrars veulent le nom complet (`app.melcexpress.com`)
plutôt que juste `app`. Regarde comment les lignes existantes sont écrites
et imite-les.

### 1c. Vérifier

Attends 5 à 10 minutes, puis 🖥️ **sur ton PC** :

```bash
dig +short melcexpress.com
dig +short www.melcexpress.com
dig +short app.melcexpress.com
dig +short api.melcexpress.com
```

✅ Les quatre doivent répondre `5.75.162.98`, et rien d'autre.

🆘 Si `dig` n'existe pas sur ton PC : `sudo apt-get install dnsutils`. Sinon
utilise le site `dnschecker.org`, qui a l'avantage de montrer la propagation
pays par pays.

🆘 **Si une ligne ne répond rien**, c'est normal les premières minutes.
Relance dans un quart d'heure. Si après deux heures c'est toujours vide,
retourne vérifier l'orthographe chez ton registrar : une faute de frappe
dans le nom est la cause n°1.

⚠️ **N'avance pas dans la partie 9 (HTTPS) tant que les quatre lignes ne
répondent pas.** Les trois autres parties, en revanche, tu peux les faire
tout de suite en parallèle.

---

## Partie 2 — Reconnaître le terrain

Trois vérifications rapides avant d'installer quoi que ce soit.

🖥️ **Sur le serveur** :

```bash
lsb_release -a
free -h
df -h /
```

✅ Attendu :

- `Description: Ubuntu 24.04...` — c'est la version sur laquelle ce guide
  est écrit. Si tu vois un autre numéro, **arrête-toi et signale-le** :
  les noms de paquets PHP changent d'une version à l'autre.
- Au moins **3,5 Gi** de mémoire totale.
- Au moins **15 G** d'espace libre sur `/`.

### Ajouter de la mémoire tampon (swap)

💡 Compiler React consomme beaucoup de mémoire d'un coup. Avec 4 Go, ça
passe — mais tout juste. Le *swap* est une réserve sur le disque dur que
Linux utilise quand la mémoire vive est pleine. C'est lent, mais c'est
infiniment mieux qu'une compilation qui meurt en cours de route avec un
message incompréhensible.

🖥️
```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

La dernière ligne rend le swap permanent : il sera remonté automatiquement
si le serveur redémarre.

🖥️ Vérifier :
```bash
free -h
```
✅ La ligne `Swap:` affiche maintenant `2,0Gi`.

---

## Partie 3 — Installer les outils

### 3a. Rafraîchir la liste des paquets

🖥️
```bash
sudo apt-get update
```

💡 Cette commande ne met rien à jour : elle télécharge le *catalogue* à jour
des logiciels disponibles. C'est le geste réflexe avant toute installation.

### 3b. Nginx, PHP et PostgreSQL

🖥️
```bash
sudo apt-get install -y \
  nginx \
  postgresql \
  php8.3-fpm php8.3-cli php8.3-pgsql php8.3-mbstring php8.3-xml \
  php8.3-curl php8.3-zip php8.3-bcmath php8.3-intl php8.3-gd \
  git unzip curl
```

💡 **Pourquoi autant de `php8.3-quelquechose` ?** PHP est livré minimal, et
chaque extension ajoute une capacité. Laravel a besoin de `pgsql` (parler à
PostgreSQL), `mbstring` (les accents et les caractères chinois),
`xml`, `curl` (appeler d'autres services), `zip`, `bcmath` (calculs de
montants sans erreur d'arrondi), `intl` (formats de dates et de langues),
`gd` (images, pour les étiquettes et QR codes).

Le `-y` répond « oui » d'avance à la question de confirmation.

⚠️ **Si `apt` répond `Unable to locate package php8.3-fpm`**, ton Ubuntu
n'est pas la version attendue. Ne bricole pas : reviens vers moi avec la
sortie de `lsb_release -a`.

### 3c. Node.js

💡 Ubuntu propose une version de Node trop ancienne pour ton projet (Vite 8
et React 19 exigent Node 20 minimum). On ajoute donc le dépôt officiel de
Node pour installer la version 22, qui est la version « LTS » — celle
maintenue longtemps et recommandée en production.

🖥️
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### 3d. Composer

💡 Composer est à PHP ce que `npm` est à JavaScript : il télécharge les
bibliothèques dont Laravel dépend.

🖥️
```bash
curl -sS https://getcomposer.org/installer -o /tmp/composer-setup.php
sudo php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer
rm /tmp/composer-setup.php
```

### 3e. Vérification

🖥️
```bash
nginx -v
php -v
psql --version
node -v
npm -v
composer -V
```

✅ Attendu, dans cet ordre :

| Commande | Réponse acceptable |
|----------|--------------------|
| `nginx -v` | `nginx version: nginx/1.24` ou plus |
| `php -v` | `PHP 8.3.x` ou plus |
| `psql --version` | `psql (PostgreSQL) 16.x` ou plus |
| `node -v` | `v22.x.x` |
| `npm -v` | `10.x` ou plus |
| `composer -V` | `Composer version 2.x` |

🖥️ Et vérifions que les deux services tournent :

```bash
systemctl is-active nginx php8.3-fpm postgresql
```
✅ Trois fois `active`.

### 3f. Repérer le « socket » PHP

💡 Nginx et PHP communiquent par un fichier spécial appelé *socket*. Son
nom contient le numéro de version de PHP, et on en aura besoin dans la
configuration Nginx. Autant le noter maintenant plutôt que de se tromper
plus tard.

🖥️
```bash
ls /run/php/
```

✅ Tu dois voir `php8.3-fpm.sock`. **Note ce nom** : si ton serveur a une
autre version de PHP, remplace `php8.3-fpm.sock` par ce que tu vois
réellement, partout dans la suite du guide.

### 3g. Un premier signe de vie

🖥️ **Sur ton PC** :
```bash
curl -I http://melcexpress.com
```

✅ `HTTP/1.1 200 OK` et une page « Welcome to nginx ». Ça ne veut pas dire
que ton site marche — c'est la page d'accueil par défaut de Nginx. Mais ça
prouve trois choses d'un coup : le DNS fonctionne, le pare-feu laisse
passer le port 80, et Nginx est vivant. C'est déjà énorme.

---

## Partie 4 — La base de données

### 4a. Créer l'utilisateur et la base

💡 On ne fait jamais tourner une application avec le compte administrateur
de la base. On crée un compte dédié, qui ne peut toucher qu'à **sa** base.
Même logique que `root` / `melc` du guide 1.

D'abord, fabrique un mot de passe solide 🖥️ :

```bash
LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 32; echo
```

⚠️ **Copie ce mot de passe dans un endroit sûr immédiatement** (ton
gestionnaire de mots de passe). Tu vas en avoir besoin trois fois dans les
minutes qui viennent, et il n'est affiché qu'une fois.

💡 **Pourquoi uniquement des lettres et des chiffres ?** Le générateur
classique (`openssl rand -base64`) produit aussi des `/`, des `+` et des
`=`. Ces caractères ont un sens spécial dans une adresse de connexion : dans
`postgresql://melc:MOT/DE+PASSE@127.0.0.1/...`, le `/` marque la fin du mot
de passe et tout ce qui suit est mal interprété. Tu obtiens une erreur
incompréhensible alors que le mot de passe est bon.

32 caractères alphanumériques donnent la même solidité (plus de 190 bits) et
se collent sans précaution dans une URL, dans le fichier `.env` de Laravel
et dans les scripts de sauvegarde. On s'épargne le problème plutôt que de le
contourner.

🖥️ Ouvre la console PostgreSQL :

```bash
sudo -u postgres psql
```

💡 `sudo -u postgres` veut dire « exécute cette commande en te faisant
passer pour l'utilisateur `postgres` ». C'est le compte administrateur créé
par PostgreSQL à l'installation, et le seul autorisé à créer des bases.

L'invite change et devient `postgres=#`. Tape maintenant, ligne par ligne
(⚠️ **le point-virgule final est obligatoire**, sinon PostgreSQL attend
patiemment la suite) :

```sql
CREATE USER melc WITH PASSWORD 'COLLE-ICI-LE-MOT-DE-PASSE';
CREATE DATABASE melc_db OWNER melc;
\q
```

`\q` te fait ressortir vers le terminal normal.

### 4b. Vérifier la connexion

🖥️
```bash
psql "postgresql://melc:COLLE-ICI-LE-MOT-DE-PASSE@127.0.0.1:5432/melc_db" -c '\conninfo'
```

✅ `You are connected to database "melc_db" as user "melc" on host
"127.0.0.1"`.

🆘 `FATAL: password authentication failed` → le mot de passe collé ne
correspond pas à celui donné au `CREATE USER`. Recommence en le
recopiant depuis ton gestionnaire de mots de passe, sans espace avant ou
après.

🆘 **`could not translate host name` ou une erreur qui n'a aucun rapport** →
ton mot de passe contient un caractère spécial (`/`, `+`, `@`, `#`…) et
casse l'URL. Deux solutions :

1. **La bonne :** change-le pour un mot de passe alphanumérique.
   🖥️ Génère-en un avec la commande de la partie 4a, puis :
   ```bash
   sudo -u postgres psql -c "ALTER USER melc WITH PASSWORD 'LE-NOUVEAU';"
   ```
   ⚠️ Si tu as déjà écrit le `.env` de Laravel (partie 6b), pense à y
   reporter le nouveau mot de passe, puis `php artisan config:cache`.

2. **Le contournement**, si tu veux garder ce mot de passe : ne passe pas
   par une URL, mais par une variable et des options séparées. Les
   apostrophes simples protègent tout le contenu.
   ```bash
   PGPASSWORD='TON/MOT+DE+PASSE' psql -h 127.0.0.1 -U melc -d melc_db -c '\conninfo'
   ```

### 4c. Vérifier qu'elle est bien invisible depuis Internet

⚠️ C'est **la** vérification qui protège tes données clients.

🖥️
```bash
sudo ss -tlnp | grep 5432
```

✅ Tu dois voir `127.0.0.1:5432` — et **surtout pas** `0.0.0.0:5432`.

💡 `127.0.0.1` signifie « moi-même, en interne ». La base n'écoute que les
demandes venant du serveur lui-même. Même si quelqu'un connaissait le mot de
passe, il ne pourrait pas s'y connecter depuis Internet : il n'y a
littéralement pas de chemin. C'est le réglage par défaut de PostgreSQL, et
on le garde.

---

## Partie 5 — Déposer le code sur le serveur

💡 **Pourquoi passer par GitHub plutôt que copier des fichiers ?** Parce que
`git pull` te donnera plus tard des mises à jour en une commande, avec la
possibilité de revenir en arrière si une version casse quelque chose. Copier
des fichiers à la main, c'est se condamner à ne plus jamais savoir quelle
version tourne réellement.

### 5a. Donner au serveur le droit de lire ton dépôt

💡 Ton dépôt GitHub est privé. Le serveur a donc besoin d'une autorisation.
On lui fabrique **sa propre clé**, différente de la tienne, et **en lecture
seule**. Comme ça : si un jour le serveur est compromis, l'attaquant peut
lire ton code (qu'il a déjà, puisqu'il est sur le serveur) mais **ne peut
rien modifier** dans ton dépôt.

🖥️ **Sur le serveur**, fabrique la clé :

```bash
ssh-keygen -t ed25519 -C "melc-prod deploy" -f ~/.ssh/github_deploy -N ""
```

💡 `-N ""` crée la clé **sans phrase secrète**. Contrairement à ta clé
personnelle, c'est ici volontaire : le serveur doit pouvoir s'en servir
tout seul, sans personne pour taper une phrase. C'est acceptable
précisément parce que cette clé est en lecture seule et ne sert qu'à ce
dépôt.

🖥️ Affiche la clé publique :

```bash
cat ~/.ssh/github_deploy.pub
```

Copie **toute la ligne** (elle commence par `ssh-ed25519` et finit par
`melc-prod deploy`).

Puis dans ton navigateur :

1. Va sur `https://github.com/glodielukose/Melc`
2. **Settings** (onglet du dépôt, pas celui de ton compte)
3. Dans la colonne de gauche : **Deploy keys**
4. **Add deploy key**
5. Title : `melc-prod`
6. Key : colle la ligne
7. ⚠️ **Ne coche PAS** « Allow write access »
8. **Add key**

🖥️ Dis maintenant à Git quelle clé utiliser :

```bash
cat >> ~/.ssh/config <<'FIN'

Host github.com
    HostName github.com
    User git
    IdentityFile ~/.ssh/github_deploy
    IdentitiesOnly yes
FIN
chmod 600 ~/.ssh/config
```

🖥️ Teste :

```bash
ssh -T git@github.com
```

La première fois, il demande `Are you sure you want to continue connecting?`
→ réponds `yes`.

✅ `Hi glodielukose/Melc! You've successfully authenticated, but GitHub does
not provide shell access.`

💡 Le « but GitHub does not provide shell access » ressemble à une erreur.
C'en est pas une : GitHub confirme t'avoir reconnu, tout en précisant qu'il
ne donne pas de terminal. C'est exactement la réponse attendue.

### 5b. Récupérer le code

🖥️
```bash
sudo mkdir -p /var/www
sudo chown melc:melc /var/www
git clone git@github.com:glodielukose/Melc.git /var/www/melc
```

💡 `/var/www` est l'emplacement conventionnel des sites web sous Linux.
Le `chown` en fait le propriétaire `melc`, pour que tu puisses déployer
plus tard **sans `sudo`** — moins de `sudo` au quotidien, moins de risques.

🖥️ Vérifier :
```bash
ls /var/www/melc
```
✅ `backend  docs  frontend  mobile  site` (et quelques fichiers).

💡 Tu remarqueras qu'il n'y a ni `node_modules`, ni `vendor`, ni `dist`. Ces
dossiers ne sont pas versionnés — ils se **reconstruisent** à partir du
code. C'est le rôle des parties 6 et 7.

---

## Partie 6 — Mettre l'API Laravel en route

🖥️ Place-toi dans le backend (toutes les commandes de cette partie s'y
exécutent) :

```bash
cd /var/www/melc/backend
```

### 6a. Installer les bibliothèques

🖥️
```bash
composer install --no-dev --optimize-autoloader
```

💡 Deux options qui comptent :

- **`--no-dev`** : n'installe pas les outils de développement (tests, débogueur).
  Moins de code sur le serveur = moins de surface d'attaque, et une
  installation plus rapide.
- **`--optimize-autoloader`** : pré-calcule la carte des fichiers. Laravel
  n'a plus à chercher où se trouve chaque classe à chaque requête. Gain de
  vitesse net en production.

Ça prend une à deux minutes. Des avertissements en jaune sont normaux.

### 6b. Écrire la configuration de production

💡 Le fichier `.env` contient les réglages **propres à cette machine** :
mot de passe de la base, adresse du site, niveau de journalisation. Il n'est
volontairement pas dans Git (regarde `.gitignore`) — c'est pour ça qu'il
faut l'écrire à la main ici.

🖥️
```bash
nano .env
```

Colle ceci, puis **remplace `MOT_DE_PASSE_POSTGRES`** par le mot de passe de
la partie 4a :

```dotenv
APP_NAME="MELC Express"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://api.melcexpress.com

APP_LOCALE=fr
APP_FALLBACK_LOCALE=fr
APP_FAKER_LOCALE=fr_FR

LOG_CHANNEL=stack
LOG_STACK=daily
LOG_LEVEL=warning

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=melc_db
DB_USERNAME=melc
DB_PASSWORD=MOT_DE_PASSE_POSTGRES

SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_SECURE_COOKIE=true

CACHE_STORE=database
QUEUE_CONNECTION=database
FILESYSTEM_DISK=local

MAIL_MAILER=log
MAIL_FROM_ADDRESS="contact@melcexpress.com"
MAIL_FROM_NAME="MELC Express"
```

Enregistre avec `Ctrl+O` puis `Entrée`, quitte avec `Ctrl+X`.

⚠️ **Les trois lignes qui comptent vraiment :**

| Ligne | Pourquoi c'est critique |
|-------|-------------------------|
| `APP_ENV=production` | Laravel bascule en mode strict : plus de raccourcis de développement |
| `APP_DEBUG=false` | **Le plus important.** En `true`, la moindre erreur affiche à l'écran ton mot de passe de base de données, tes chemins de fichiers et une partie de ton code. À un visiteur inconnu. C'est la fuite de données la plus banale du web. |
| `LOG_LEVEL=warning` | En `debug`, le serveur écrirait des gigaoctets de journaux et remplirait le disque en quelques semaines |

`LOG_STACK=daily` fait un fichier de journal par jour, plus facile à
consulter qu'un fichier unique qui grossit sans fin.

💡 **À propos de l'heure.** Tu remarqueras qu'il n'y a pas de ligne de fuseau
horaire. C'est volontaire : `config/app.php` fixe Laravel sur `UTC`, et
c'est la bonne pratique — les dates sont **stockées** en UTC dans la base, et
**affichées** à l'heure locale par le navigateur du client. Le serveur, lui,
est bien à l'heure de Lubumbashi (guide 1) pour ses journaux et ses tâches
planifiées. Si tu voulais un jour que Laravel lui-même raisonne en heure de
Lubumbashi, ce serait une modification d'une ligne dans `config/app.php` —
mais ne la fais pas maintenant, et pas pendant une mise en ligne.

🖥️ Protège le fichier :
```bash
chmod 640 .env
```
💡 Personne d'autre que toi (et le groupe) ne peut le lire. Il contient un
mot de passe de base de données.

### 6c. La clé d'application

🖥️
```bash
php artisan key:generate
```

💡 Cette clé chiffre les sessions et les cookies. Elle est unique à ton
installation. ⚠️ **Ne la change plus jamais** une fois l'application en
service : tout ce qui a été chiffré avec deviendrait illisible.

### 6d. Créer les tables

🖥️
```bash
php artisan migrate --force
```

💡 Les « migrations » sont les 15 fichiers de `database/migrations` : chacun
décrit une table (clients, colis, paiements…). Laravel les exécute dans
l'ordre et note lesquelles sont déjà passées, pour ne jamais les rejouer.

`--force` est obligatoire en production : Laravel demande confirmation par
défaut, parce qu'une migration modifie la structure de tes données. Ici tu
confirmes d'avance.

✅ Une quinzaine de lignes `DONE`.

🖥️ Crée l'entreprise et le compte administrateur :
```bash
php artisan db:seed --force
```

### 6e. ⚠️ Remplacer le compte de démonstration

⚠️ **Ne saute surtout pas cette étape.** Le fichier
`database/seeders/DatabaseSeeder.php` crée un compte de développement dont
les identifiants sont écrits en clair dans ton code, visible par quiconque a
accès au dépôt : `admin@melc.local` / `melc1234`.

Sur un serveur public, ce compte est une porte ouverte. On le transforme
immédiatement en ton vrai compte.

🖥️ D'abord, fabrique un mot de passe solide :

```bash
openssl rand -base64 18
```

Note-le dans ton gestionnaire de mots de passe. Puis 🖥️ :

```bash
php artisan tinker
```

💡 `tinker` est une console interactive qui te met « à l'intérieur » de ton
application. Tape ces lignes une par une (l'invite est `>>>`) :

```php
$u = App\Models\Utilisateur::where('email', 'admin@melc.local')->firstOrFail();
$u->email = 'glodielukose@gmail.com';
$u->nom = 'Glodie Lukose';
$u->mot_de_passe_hash = 'COLLE-ICI-LE-MOT-DE-PASSE-GENERE';
$u->save();
exit
```

✅ Après `$u->save();` tu dois voir `= true`.

💡 Tu colles le mot de passe **en clair** et c'est normal : le modèle
`Utilisateur` le hache automatiquement avant de l'enregistrer. Dans la base,
il ne sera jamais lisible.

🖥️ Vérifie qu'il ne reste qu'un compte, le bon :
```bash
php artisan tinker --execute="App\Models\Utilisateur::all(['id','nom','email','role'])->each(fn(\$u) => print_r(\$u->toArray()));"
```
✅ Un seul utilisateur, avec **ton** email et le rôle `admin`.

### 6f. Les droits sur les dossiers

💡 Deux dossiers doivent être **modifiables par Nginx/PHP**, parce que
l'application y écrit pendant qu'elle tourne :

- `storage/` — journaux, fichiers téléversés, sessions
- `bootstrap/cache/` — configuration pré-calculée

Tout le reste du code doit rester en lecture seule pour PHP. C'est un
principe de sécurité de base : si une faille permet à un attaquant d'écrire
un fichier, il ne doit pas pouvoir écrire dans ton code.

🖥️
```bash
sudo chown -R melc:www-data storage bootstrap/cache
sudo find storage bootstrap/cache -type d -exec chmod 2775 {} \;
sudo find storage bootstrap/cache -type f -exec chmod 664 {} \;
```

💡 Décodage :
- `melc:www-data` — tu restes propriétaire, mais `www-data` (le compte sous
  lequel tourne Nginx/PHP) fait partie du groupe.
- `2775` sur les dossiers : le `2` est le bit *setgid*. Il fait que **tout
  nouveau fichier créé dans ce dossier appartient automatiquement au groupe
  `www-data`**. Sans lui, les journaux créés par PHP deviendraient
  illisibles pour toi, et inversement. C'est la cause d'une bonne moitié des
  erreurs de permissions Laravel.

### 6g. Mettre la configuration en cache

🖥️
```bash
php artisan config:cache
php artisan route:cache
```

💡 Laravel fusionne tous les fichiers de configuration en un seul fichier
pré-calculé, et fait pareil avec les routes. Sur un petit serveur, ça divise
le temps de réponse par deux ou trois.

⚠️ **Le piège classique, retiens-le maintenant :** une fois la
configuration mise en cache, **modifier `.env` ne change plus rien**.
Laravel lit le cache, pas le fichier. À chaque fois que tu touches `.env`,
il faut relancer :

```bash
php artisan config:cache
```

Note-le quelque part. Tu vas te faire avoir une fois — autant que ce soit
une fois seulement.

### 6h. Vérifier que PHP peut vraiment parler à la base

🖥️
```bash
php artisan migrate:status
```
✅ La liste des migrations, toutes en `Ran`.

C'est le test le plus utile de cette partie : il prouve que Laravel lit sa
configuration, trouve PostgreSQL et s'y authentifie.

---

## Partie 7 — Construire les deux sites React

💡 **Ce que veut dire « construire ».** Ton code React n'est pas
compréhensible par un navigateur : il est écrit en TypeScript, réparti sur
des dizaines de fichiers, avec des imports Tailwind. La « construction »
(`npm run build`) le transforme en trois ou quatre fichiers optimisés dans
un dossier `dist/`. C'est **uniquement** ce dossier `dist/` que Nginx
servira. Il n'y a aucun Node.js en train de tourner en permanence — juste
des fichiers statiques, ce qui est à la fois le plus rapide et le plus sûr.

### 7a. Le site vitrine

🖥️
```bash
cd /var/www/melc/site
npm ci
npm run build
```

💡 **`npm ci` plutôt que `npm install`** : `ci` installe exactement les
versions figées dans `package-lock.json`, sans jamais rien mettre à jour de
sa propre initiative. En production, on veut que le serveur ait
**strictement** ce que tu as testé sur ton PC. Pas « à peu près ».

Compte 1 à 3 minutes. ✅ La fin ressemble à :

```
dist/index.html                   0.55 kB
dist/assets/index-XXXXXXXX.css   28.14 kB
dist/assets/index-XXXXXXXX.js   215.32 kB
✓ built in 12.34s
```

### 7b. Le back-office

🖥️
```bash
cd /var/www/melc/frontend
npm ci
npm run build
```

⚠️ Celui-ci est plus gros (lecteur de QR codes, génération d'étiquettes) :
compte 2 à 5 minutes, et ne t'inquiète pas si le serveur semble figé —
c'est la compilation TypeScript.

### 7c. Vérifier

🖥️
```bash
ls /var/www/melc/site/dist/index.html /var/www/melc/frontend/dist/index.html
```
✅ Les deux chemins s'affichent, sans `No such file or directory`.

🆘 **Si un build échoue avec `Killed` ou `JavaScript heap out of memory`** :
c'est un manque de mémoire. Vérifie que le swap de la partie 2 est bien
actif (`free -h`), puis relance. Si ça persiste, construis une application à
la fois en fermant tout le reste.

🆘 **Si `tsc` signale des erreurs de types** : le code ne compile pas, ce
n'est pas un problème de serveur. Note le message et reviens vers moi.

---

## Partie 8 — Nginx : ouvrir les trois adresses

💡 **Comment Nginx fonctionne.** Un fichier par site, rangé dans
`/etc/nginx/sites-available/`. Un lien symbolique vers
`/etc/nginx/sites-enabled/` pour l'activer. Nginx lit l'en-tête `Host` de
chaque visite et choisit le bloc `server` dont le `server_name` correspond.
Trois adresses, trois fichiers.

### 8a. Retirer le site par défaut

🖥️
```bash
sudo rm /etc/nginx/sites-enabled/default
```

💡 On ne supprime que le **lien**, pas le fichier : il reste dans
`sites-available/` si tu veux le relire un jour. C'est lui qui affiche la
page « Welcome to nginx » ; sans lui, une visite vers un nom inconnu
n'obtiendra plus rien — ce qui est le comportement souhaité.

### 8b. Le site vitrine

🖥️
```bash
sudo nano /etc/nginx/sites-available/melc-vitrine
```

```nginx
# ── melcexpress.com — le site vitrine public ────────────────────────────────
server {
    listen 80;
    listen [::]:80;
    server_name melcexpress.com www.melcexpress.com;

    root /var/www/melc/site/dist;
    index index.html;

    # Le site est une application React : toutes les adresses (/tarifs,
    # /contact…) doivent renvoyer index.html, et c'est le routeur React qui
    # décide ensuite quoi afficher. Sans cette ligne, un visiteur qui
    # rafraîchit la page /tarifs obtiendrait une erreur 404.
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Vite met une empreinte dans le nom des fichiers (index-A1B2C3.js) :
    # un fichier donné ne change jamais de contenu. On autorise donc le
    # navigateur à le garder un an — le site se recharge instantanément
    # pour les visiteurs qui reviennent.
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    access_log /var/log/nginx/melc-vitrine.access.log;
    error_log  /var/log/nginx/melc-vitrine.error.log;
}
```

### 8c. Le back-office (et l'API sur la même adresse)

🖥️
```bash
sudo nano /etc/nginx/sites-available/melc-app
```

```nginx
# ── app.melcexpress.com — le back-office + l'API sur la même adresse ────────
server {
    listen 80;
    listen [::]:80;
    server_name app.melcexpress.com;

    root /var/www/melc/frontend/dist;
    index index.html;

    # Imports CSV de colis, photos de livraison : la limite Nginx par défaut
    # est de 1 Mo, largement insuffisante.
    client_max_body_size 20M;

    # ── L'API Laravel, montée sous /api ─────────────────────────────────────
    # Ces deux blocs viennent AVANT « location / » par lisibilité, mais Nginx
    # choisit de toute façon le préfixe le plus long : /api gagne sur /.
    #
    # Le back-office appelle « /api/... » (voir frontend/src/lib/api.ts).
    # En servant l'API sur la même adresse, il n'y a aucun CORS à configurer.
    location /api {
        root /var/www/melc/backend/public;
        try_files $uri /index.php?$query_string;
    }

    location = /index.php {
        root /var/www/melc/backend/public;
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.3-fpm.sock;
        fastcgi_hide_header X-Powered-By;
    }

    # ── Le back-office React ────────────────────────────────────────────────
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    access_log /var/log/nginx/melc-app.access.log;
    error_log  /var/log/nginx/melc-app.error.log;
}
```

💡 **Comment ces deux blocs `/api` fonctionnent ensemble.** Une visite vers
`/api/colis` : Nginx cherche le fichier `/var/www/melc/backend/public/api/colis`,
ne le trouve pas (il n'existe pas — c'est une route, pas un fichier), et
bascule donc sur `/index.php`. Ce dernier bloc passe la main à PHP, qui
exécute le point d'entrée de Laravel. Laravel, lui, voit toujours l'adresse
d'origine `/api/colis` et la fait correspondre à `routes/api.php`.

### 8d. L'API sur sa propre adresse

💡 Ce troisième fichier sert la **même** application Laravel, mais sur
`api.melcexpress.com`. Il ne sert à rien pour le back-office ; il sera
indispensable à l'app mobile, qui doit appeler une adresse complète.

🖥️
```bash
sudo nano /etc/nginx/sites-available/melc-api
```

```nginx
# ── api.melcexpress.com — l'API Laravel, pour l'app mobile ──────────────────
server {
    listen 80;
    listen [::]:80;
    server_name api.melcexpress.com;

    root /var/www/melc/backend/public;
    index index.php;

    client_max_body_size 20M;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.3-fpm.sock;
        fastcgi_hide_header X-Powered-By;
    }

    # Interdit l'accès aux fichiers cachés (.env, .git…), sauf le dossier
    # que Let's Encrypt utilisera pour vérifier le domaine.
    location ~ /\.(?!well-known).* {
        deny all;
    }

    access_log /var/log/nginx/melc-api.access.log;
    error_log  /var/log/nginx/melc-api.error.log;
}
```

⚠️ Ce `root` pointe vers `backend/**public**`, jamais vers `backend/`.
C'est fondamental : seul le dossier `public/` doit être atteignable depuis
Internet. Si tu pointais vers `backend/`, ton fichier `.env` — avec le mot
de passe de la base — serait téléchargeable par n'importe qui.

### 8e. Activer et recharger

🖥️
```bash
sudo ln -s /etc/nginx/sites-available/melc-vitrine /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/melc-app     /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/melc-api     /etc/nginx/sites-enabled/
sudo nginx -t
```

⚠️ **Ne recharge jamais Nginx sans avoir lancé `nginx -t` d'abord.** Cette
commande vérifie la syntaxe sans rien appliquer.

✅ ```
nginx: configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
```

🖥️ Alors seulement :
```bash
sudo systemctl reload nginx
```

💡 `reload` et non `restart` : Nginx relit sa configuration **sans couper**
les visites en cours.

### 8f. Vérifier en HTTP

🖥️ **Sur ton PC** :

```bash
curl -sI http://melcexpress.com | head -1
curl -sI http://app.melcexpress.com | head -1
curl -s  http://api.melcexpress.com/up | head -3
curl -si http://app.melcexpress.com/api/dashboard | head -1
```

✅ Attendu :

| Commande | Réponse attendue | Pourquoi |
|----------|------------------|----------|
| vitrine | `HTTP/1.1 200 OK` | le site vitrine répond |
| app | `HTTP/1.1 200 OK` | le back-office répond |
| `/up` | du HTML contenant `Application up` | Laravel vit et sa base répond |
| `/api/dashboard` | `HTTP/1.1 401 Unauthorized` | **c'est un succès** |

💡 **Pourquoi le 401 est une bonne nouvelle.** Il veut dire : « j'ai bien
reçu ta demande, j'ai bien trouvé la route, mais tu n'es pas connecté ». La
chaîne Nginx → PHP → Laravel → routes fonctionne de bout en bout. Un `404`
signifierait que la route n'est pas trouvée ; un `502` que PHP ne répond pas.

🆘 **`502 Bad Gateway`** → Nginx ne joint pas PHP. Vérifie que le chemin du
socket dans tes fichiers correspond bien à ce que montre `ls /run/php/`
(partie 3f), puis `sudo systemctl status php8.3-fpm`.

🆘 **`404` sur `/api/dashboard`** → le cache des routes est périmé :
`cd /var/www/melc/backend && php artisan route:cache`.

🆘 **`500` partout** → 🖥️ `tail -30 /var/www/melc/backend/storage/logs/laravel.log`.
Neuf fois sur dix, c'est un problème de permissions (partie 6f) ou un mot de
passe de base incorrect dans `.env` (et n'oublie pas `config:cache` après
correction).

---

## Partie 9 — Le cadenas HTTPS

💡 **Pourquoi c'est non négociable.** En HTTP, tout circule en clair. Le mot
de passe que tu tapes pour te connecter au back-office traverse une dizaine
de réseaux intermédiaires — l'opérateur Wi-Fi, le fournisseur d'accès, les
opérateurs de transit — lisible par chacun d'eux. HTTPS chiffre le tout de
bout en bout.

Ce n'est pas théorique : ton back-office manipule des noms de clients, des
adresses et des montants.

**Let's Encrypt** délivre ces certificats gratuitement, et **Certbot** est
l'outil qui les demande, installe et renouvelle automatiquement.

⚠️ **Prérequis absolu :** les quatre `dig` de la partie 1c doivent répondre
`5.75.162.98`. Let's Encrypt vérifie que tu contrôles réellement le domaine
en visitant `http://ton-domaine/.well-known/...`. Si le DNS n'est pas prêt,
la demande échoue — et il y a une limite de 5 échecs par heure.

### 9a. Installer Certbot

🖥️
```bash
sudo apt-get install -y certbot python3-certbot-nginx
```

### 9b. Demander les certificats

🖥️
```bash
sudo certbot --nginx \
  -d melcexpress.com \
  -d www.melcexpress.com \
  -d app.melcexpress.com \
  -d api.melcexpress.com
```

Il pose trois questions :

1. **Ton adresse email** → mets-en une que tu lis vraiment. Elle sert
   uniquement à te prévenir si un renouvellement échoue. C'est le seul
   filet de sécurité contre un site qui affiche « connexion non sécurisée »
   du jour au lendemain.
2. **Accepter les conditions** (`A`) → oui.
3. **Recevoir des emails de l'EFF** (`Y`/`N`) → comme tu veux, sans effet.

✅ ```
Congratulations! You have successfully enabled HTTPS on
https://melcexpress.com, https://www.melcexpress.com,
https://app.melcexpress.com and https://api.melcexpress.com
```

💡 **Ce que Certbot vient de faire dans ton dos** — et c'est très bien :
il a modifié tes trois fichiers Nginx pour ajouter des blocs `listen 443
ssl`, et il a transformé les blocs port 80 en redirections automatiques vers
HTTPS. Tes fichiers ne ressemblent plus tout à fait à ce que tu as écrit ;
c'est normal, et les lignes ajoutées sont marquées `# managed by Certbot`.

### 9c. Vérifier le renouvellement automatique

⚠️ Les certificats Let's Encrypt durent **90 jours**. Le renouvellement
automatique n'est pas un confort, c'est ce qui empêche ton site de tomber
dans trois mois.

🖥️
```bash
sudo systemctl list-timers | grep certbot
sudo certbot renew --dry-run
```

✅ Un minuteur `certbot.timer` actif, et `Congratulations, all simulated
renewals succeeded`.

💡 `--dry-run` fait une répétition générale complète sans consommer de
quota. Si elle passe, le vrai renouvellement passera.

### 9d. Aligner Laravel sur HTTPS

🖥️
```bash
cd /var/www/melc/backend
php artisan config:cache
```

💡 On avait déjà mis `APP_URL=https://...` et `SESSION_SECURE_COOKIE=true`
dans `.env` à la partie 6b. Ce dernier réglage interdit au navigateur
d'envoyer le cookie de session en clair — il n'avait pas de sens avant que
HTTPS existe, il en a maintenant.

### 9e. Vérifier

🖥️ **Sur ton PC** :
```bash
curl -sI https://melcexpress.com | head -1
curl -sI http://melcexpress.com | head -2
curl -sI https://app.melcexpress.com | head -1
curl -si https://app.melcexpress.com/api/dashboard | head -1
```

✅ Attendu :
- `https://melcexpress.com` → `HTTP/2 200`
- `http://melcexpress.com` → `HTTP/1.1 301` + `Location: https://...`
- `https://app.melcexpress.com` → `HTTP/2 200`
- `/api/dashboard` → `HTTP/2 401`

---

## Partie 10 — Le test bout en bout

Les `curl` prouvent que la mécanique tourne. Reste à vérifier que
l'application **fonctionne pour un humain**.

### 10a. Le site vitrine

Ouvre `https://melcexpress.com` dans ton navigateur.

✅ Vérifie :
- Un **cadenas fermé** dans la barre d'adresse
- Les six pages accessibles depuis le menu
- Le menu hamburger sur mobile (réduis la fenêtre pour tester)
- ⚠️ **Rafraîchis avec F5 sur une page interne** comme `/tarifs`. Si tu
  obtiens une erreur 404, c'est que la ligne `try_files ... /index.html`
  manque dans `melc-vitrine`.
- `https://www.melcexpress.com` mène bien au même site

### 10b. Le back-office

Ouvre `https://app.melcexpress.com`.

✅ La page de connexion s'affiche. Connecte-toi avec l'email et le mot de
passe définis à la partie 6e.

⚠️ **Si la connexion échoue**, ouvre les outils de développement du
navigateur (`F12`), onglet **Réseau**, et refais l'essai. Regarde la ligne
`login` :

| Ce que tu vois | Ce que ça veut dire |
|----------------|---------------------|
| `401` | Les identifiants ne correspondent pas → refais la partie 6e |
| `404` | Nginx n'a pas trouvé l'API → `php artisan route:cache` |
| `500` | Erreur Laravel → `tail -30 storage/logs/laravel.log` sur le serveur |
| `502` | PHP ne répond pas → `sudo systemctl status php8.3-fpm` |
| Rien du tout | Le bloc `location /api` manque dans `melc-app` |

Une fois connecté, fais le parcours complet :
- Le tableau de bord affiche des chiffres (à zéro, c'est normal)
- Créer un client
- Créer un colis pour ce client
- Générer son étiquette (code-barres + QR code)
- Enregistrer un paiement
- Se déconnecter, se reconnecter — **les données sont toujours là**

💡 Ce dernier point est le vrai test : il prouve que PostgreSQL enregistre
durablement, et pas seulement dans la mémoire de la page.

### 10c. La vérification de sécurité

🖥️ **Sur ton PC**, essaie de télécharger ce qui ne doit pas l'être :

```bash
curl -sI https://api.melcexpress.com/.env | head -1
curl -sI https://api.melcexpress.com/storage/logs/laravel.log | head -1
curl -sI https://app.melcexpress.com/.git/config | head -1
```

✅ **Les trois doivent répondre `404` ou `403`.** Jamais `200`.

⚠️ Si l'un répond `200`, arrête tout et corrige le `root` du fichier Nginx
concerné : il doit pointer vers `backend/public`, pas vers `backend`.

🖥️ Vérifie enfin que le pare-feu du guide 1 tient toujours :
```bash
sudo ufw status
```
✅ `22`, `80`, `443`, et rien d'autre. En particulier **pas de 5432**.

---

## Partie 11 — Quitter Vercel proprement

Le site vitrine tournait sur Vercel. Maintenant qu'il est servi par ton
serveur, il faut détacher l'ancien hébergement — sinon tu auras deux
versions du site en circulation, et tu ne sauras plus laquelle les visiteurs
voient.

1. Va sur `vercel.com`, ouvre le projet du site
2. **Settings** → **Domains**
3. Retire `melcexpress.com` et `www.melcexpress.com` du projet
4. Tu peux garder le projet Vercel (il restera joignable par son adresse
   `xxx.vercel.app`) ou le supprimer. Le garder quelques semaines ne coûte
   rien et fait un filet de sécurité.

💡 Le fichier `site/vercel.json` peut rester dans le dépôt : il est
totalement ignoré par Nginx. Le supprimer serait plus propre, mais ce n'est
pas urgent.

⚠️ Vérifie ensuite qu'il ne reste **aucun** enregistrement DNS pointant vers
Vercel (partie 1a). Un `CNAME` oublié sur `www` suffit à envoyer la moitié
de tes visiteurs sur l'ancien site.

---

## Partie 12 — Déployer une mise à jour, plus tard

💡 À chaque fois que tu auras modifié le code et poussé sur GitHub, il
faudra rejouer la même séquence sur le serveur. Autant l'écrire une fois
pour toutes dans un script.

🖥️
```bash
nano ~/deployer.sh
```

```bash
#!/usr/bin/env bash
#
# Déploie la dernière version de MELC Express.
# Usage :  ~/deployer.sh
#
# set -e     : on s'arrête à la première erreur, sans jamais continuer
#              sur une base à moitié migrée.
# set -u     : une variable non définie est une erreur.
# pipefail   : une erreur au milieu d'un enchaînement compte comme une erreur.
set -euo pipefail

echo "▶ Récupération du code…"
cd /var/www/melc
git pull --ff-only

echo "▶ API Laravel…"
cd /var/www/melc/backend
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan config:cache
php artisan route:cache

echo "▶ Site vitrine…"
cd /var/www/melc/site
npm ci
npm run build

echo "▶ Back-office…"
cd /var/www/melc/frontend
npm ci
npm run build

echo "▶ Redémarrage de PHP…"
sudo systemctl reload php8.3-fpm

echo "✅ Déploiement terminé."
```

🖥️ Rends-le exécutable :
```bash
chmod +x ~/deployer.sh
```

Désormais, une mise à jour tient en une commande :

```bash
ssh melc@5.75.162.98
~/deployer.sh
```

💡 **`git pull --ff-only`** refuse de fusionner quoi que ce soit : si le
serveur avait des modifications locales, la commande s'arrête au lieu de
créer un mélange incompréhensible. C'est exactement ce qu'on veut sur un
serveur de production — le code y arrive de GitHub, jamais l'inverse.

⚠️ **Si une migration touche à des données existantes**, fais une sauvegarde
avant (partie 13) : `~/sauvegarder.sh && ~/deployer.sh`.

---

## Partie 13 — Les sauvegardes

⚠️ **C'est la partie qu'on saute toujours, et qu'on regrette toujours.**
Ton serveur contient bientôt la liste de tes clients, tous tes colis et tous
tes paiements. Un disque qui lâche, une commande `DELETE` malheureuse, et
tout disparaît. Vingt minutes maintenant valent mieux qu'un désastre plus
tard.

### 13a. Le script de sauvegarde

🖥️
```bash
mkdir -p ~/sauvegardes
nano ~/sauvegarder.sh
```

```bash
#!/usr/bin/env bash
#
# Sauvegarde la base de données MELC Express.
# Garde les 14 derniers jours, supprime les plus anciennes.
set -euo pipefail

DOSSIER="$HOME/sauvegardes"
FICHIER="$DOSSIER/melc_db_$(date +%Y-%m-%d_%H%M).sql.gz"

# On lit le mot de passe depuis le .env de Laravel : un seul endroit à
# mettre à jour si tu le changes un jour.
MOT_DE_PASSE=$(grep '^DB_PASSWORD=' /var/www/melc/backend/.env | cut -d= -f2-)

PGPASSWORD="$MOT_DE_PASSE" pg_dump \
    --host=127.0.0.1 --username=melc --dbname=melc_db \
    | gzip > "$FICHIER"

# Ne garde que les sauvegardes des 14 derniers jours.
find "$DOSSIER" -name 'melc_db_*.sql.gz' -mtime +14 -delete

echo "✅ Sauvegarde : $FICHIER ($(du -h "$FICHIER" | cut -f1))"
```

🖥️
```bash
chmod +x ~/sauvegarder.sh
~/sauvegarder.sh
```

✅ Un message avec un chemin et une taille.

### 13b. L'automatiser

🖥️
```bash
crontab -e
```

(Il demande un éditeur la première fois : choisis `nano`, l'option 1.)

Ajoute cette ligne à la fin :

```cron
# Sauvegarde de la base MELC Express, tous les jours à 2 h du matin.
0 2 * * * /home/melc/sauvegarder.sh >> /home/melc/sauvegardes/journal.txt 2>&1
```

💡 Les cinq champs sont : minute, heure, jour du mois, mois, jour de la
semaine. `0 2 * * *` = « à la minute 0 de l'heure 2, tous les jours ». Le
serveur étant à l'heure de Lubumbashi (guide 1), ce sera bien 2 h du matin
chez toi. `>> journal.txt 2>&1` note le résultat dans un fichier — y compris
les erreurs, ce qui te permettra de savoir si ça a cessé de fonctionner.

🖥️ Vérifie que la ligne est enregistrée :
```bash
crontab -l
```

### 13c. Rapatrier les sauvegardes

⚠️ Une sauvegarde stockée **sur le serveur qu'elle protège** ne protège de
rien. Si le disque meurt, elle meurt avec.

🖥️ **Sur ton PC**, une fois par semaine :

```bash
rsync -avz melc@5.75.162.98:~/sauvegardes/ ~/Sauvegardes-MELC/
```

💡 `rsync` ne retransfère que ce qui a changé. Le premier passage est long,
les suivants durent quelques secondes.

### 13d. Les instantanés Hetzner

💡 Le script ci-dessus sauvegarde **la base de données**. Il ne sauvegarde
pas le serveur lui-même : si la machine est perdue, tu devrais refaire tous
les guides 1 et 2 avant de pouvoir restaurer.

Dans la console Hetzner Cloud, ton serveur → **Backups** → activer.
Ça coûte 20 % du prix du serveur (~1 €/mois) et ça garde une image complète
de la machine, restaurable en quelques clics.

À ce tarif, c'est la meilleure ligne de ton budget.

### 13e. Tester une restauration

⚠️ **Une sauvegarde jamais testée n'est pas une sauvegarde.** Fais-le une
fois, maintenant, pendant que la base est presque vide et qu'une erreur ne
coûte rien.

🖥️ Sur le serveur :
```bash
sudo -u postgres psql -c "CREATE DATABASE melc_test OWNER melc;"
gunzip -c ~/sauvegardes/melc_db_*.sql.gz | psql "postgresql://melc:MOT_DE_PASSE@127.0.0.1:5432/melc_test"
psql "postgresql://melc:MOT_DE_PASSE@127.0.0.1:5432/melc_test" -c '\dt'
```

✅ La liste de tes tables s'affiche : la sauvegarde est exploitable.

🖥️ Fais le ménage :
```bash
sudo -u postgres psql -c "DROP DATABASE melc_test;"
```

---

## Partie 14 — La messagerie en temps réel

💡 **Pourquoi une partie à part.** Les parties 1 à 13 mettent en ligne le site,
le back-office et l'API. La messagerie entre les livreurs et le bureau est
arrivée plus tard, et elle demande **un serveur de plus** : Reverb. Fais cette
partie quand le reste tourne déjà — elle ne casse rien de ce qui précède, et
tout continue de fonctionner si tu la remets à plus tard. Seule la messagerie
restera muette.

⚠️ Reverb n'est pas un site web ordinaire. Il garde une **ligne ouverte en
permanence** avec chaque téléphone et chaque navigateur connecté, pour pouvoir
prévenir sans qu'on lui demande. C'est ce qui fait apparaître la réponse du
bureau immédiatement chez le livreur.

### 14a. Une cinquième ligne DNS

Chez ton registrar, ajoute une ligne de plus, sur le modèle des quatre de la
[partie 1b](#1b-créer-les-quatre-lignes) :

| Type | Nom | Valeur | TTL |
|------|-----|--------|-----|
| `A` | `temps-reel` | `5.75.162.98` | 300 |

### 14b. Les réglages dans `.env`

🖥️ **Sur le serveur**, dans `/var/www/melc/backend/.env`, ajoute :

```bash
BROADCAST_CONNECTION=reverb
REVERB_APP_ID=000000
REVERB_APP_KEY=a_remplacer
REVERB_APP_SECRET=a_remplacer

REVERB_HOST=temps-reel.melcexpress.com
REVERB_PORT=443
REVERB_SCHEME=https

REVERB_SERVER_HOST=127.0.0.1
REVERB_SERVER_PORT=8080
```

Fabrique les trois valeurs à remplacer :

🖥️

```bash
echo "REVERB_APP_ID=$(shuf -i 100000-999999 -n 1)"
echo "REVERB_APP_KEY=$(openssl rand -hex 16)"
echo "REVERB_APP_SECRET=$(openssl rand -hex 16)"
```

⚠️ Deux distinctions à ne pas confondre :

- **`REVERB_HOST` / `REVERB_PORT`** = ce que les applications contactent depuis
  l'extérieur, donc l'adresse publique en HTTPS.
- **`REVERB_SERVER_HOST` / `REVERB_SERVER_PORT`** = ce sur quoi Reverb se met à
  l'écoute **sur la machine**. `127.0.0.1` et non `0.0.0.0` : ainsi Reverb n'est
  joignable que depuis le serveur lui-même, et tout passe forcément par nginx —
  qui, lui, sait chiffrer. Sans ça, le port 8080 serait ouvert en clair sur
  Internet.

- **`REVERB_APP_KEY`** est **publique** : elle est embarquée dans le
  back-office et dans l'app mobile, donc lisible par n'importe qui. C'est
  normal.
- **`REVERB_APP_SECRET`** ne doit **JAMAIS** sortir du serveur. C'est lui qui
  signe les autorisations d'accès aux conversations : quiconque l'obtiendrait
  pourrait écouter les échanges de tous les livreurs.

Puis 🖥️ :

```bash
cd /var/www/melc/backend && php artisan config:cache
```

### 14c. Faire tourner Reverb en permanence

💡 Lancer `php artisan reverb:start` à la main marcherait — jusqu'à ce que tu
fermes ta session, ou que le serveur redémarre. On confie donc son démarrage à
systemd, le gestionnaire de services de Linux, qui le relancera aussi s'il
plante.

🖥️

```bash
sudo nano /etc/systemd/system/melc-reverb.service
```

Colle ceci :

```ini
[Unit]
Description=MELC Express — serveur de messages en temps réel (Reverb)
After=network.target

[Service]
Type=simple
User=www-data
Restart=always
# Laisse respirer avant de relancer : sans cette pause, un plantage au
# démarrage ferait boucler systemd des centaines de fois par minute.
RestartSec=5
WorkingDirectory=/var/www/melc/backend
ExecStart=/usr/bin/php artisan reverb:start

[Install]
WantedBy=multi-user.target
```

🖥️ Puis :

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now melc-reverb
sudo systemctl status melc-reverb --no-pager
```

✅ Tu dois lire `active (running)`.

🆘 Si tu vois `failed`, regarde pourquoi :

```bash
sudo journalctl -u melc-reverb -n 40 --no-pager
```

### 14d. Nginx : ouvrir l'adresse publique

🖥️

```bash
sudo nano /etc/nginx/sites-available/temps-reel.melcexpress.com
```

```nginx
server {
    listen 80;
    server_name temps-reel.melcexpress.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;

        # Ces deux lignes sont l'essentiel : elles disent à nginx de laisser
        # la connexion se transformer en liaison permanente (WebSocket) au
        # lieu de la refermer après la réponse, comme il le fait d'habitude.
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Une liaison de messagerie reste ouverte sans rien dire pendant de
        # longues minutes. Sans ces délais allongés, nginx la couperait au bout
        # d'une minute, et le livreur verrait la messagerie « décrocher » sans
        # comprendre pourquoi.
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }
}
```

🖥️ Activer et recharger :

```bash
sudo ln -s /etc/nginx/sites-available/temps-reel.melcexpress.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 14e. Le cadenas HTTPS

⚠️ Indispensable, pas optionnel : le back-office est servi en HTTPS, et un
navigateur **refuse** d'ouvrir une liaison non chiffrée depuis une page
chiffrée. Sans certificat ici, la messagerie resterait muette dans le
navigateur, sans message d'erreur visible.

🖥️

```bash
sudo certbot --nginx -d temps-reel.melcexpress.com
```

### 14f. Reconstruire le back-office avec la clé

Le back-office a besoin de la clé publique **au moment où on le construit** :
elle est inscrite dans les fichiers produits, pas lue à l'exécution.

🖥️ Sur le serveur, dans `/var/www/melc/frontend`, crée un fichier `.env` :

```bash
VITE_REVERB_APP_KEY=la_meme_que_REVERB_APP_KEY
VITE_REVERB_HOST=temps-reel.melcexpress.com
VITE_REVERB_PORT=443
VITE_REVERB_SCHEME=https
```

Puis reconstruis-le :

```bash
cd /var/www/melc/frontend && npm ci && npm run build
```

⚠️ `VITE_REVERB_APP_KEY` doit être **identique** à `REVERB_APP_KEY` du backend.
Deux valeurs différentes et la messagerie reste muette, **sans aucune erreur
visible** : le serveur refuse simplement la connexion.

### 14g. L'application mobile

Dans `mobile/src/config.ts`, la constante `REVERB_CLE` doit porter la même clé,
et `REVERB_PRODUCTION.hote` doit valoir `temps-reel.melcexpress.com`. Ces
valeurs partent dans la version publiée : il faut donc **reconstruire l'APK**
après les avoir changées (voir le guide 3).

### 14h. Vérifier

🖥️ Depuis ton PC :

```bash
curl -I https://temps-reel.melcexpress.com/app/test
```

✅ Une réponse HTTP — n'importe laquelle, même une erreur — prouve que nginx
joint bien Reverb. Ce qu'il ne faut PAS voir, c'est `Connection refused` ou une
attente sans fin : cela signifierait que Reverb ne tourne pas.

Le vrai test se fait à deux :

1. Ouvre le back-office, page **Livraisons**, onglet **Messages**, choisis un
   livreur et écris-lui.
2. Sur le téléphone du livreur, l'onglet **Bureau** doit afficher une pastille
   rouge **sans que personne ne rafraîchisse quoi que ce soit**.

🆘 Si rien n'arrive, dans l'ordre : la clé est-elle la même des deux côtés ?
`sudo systemctl status melc-reverb` dit-il `active (running)` ? Le certificat
est-il bien en place sur `temps-reel` ?

---

## Ce que tu as accompli

- `melcexpress.com` sert ton site vitrine, en HTTPS
- `app.melcexpress.com` sert ton back-office **et** son API sur la même
  adresse — sans une seule ligne de code modifiée
- `api.melcexpress.com` est prêt pour l'app mobile
- Les données vivent dans PostgreSQL, injoignable depuis Internet
- Les certificats se renouvellent seuls
- La base est sauvegardée chaque nuit, et tu as vérifié qu'elle se restaure
- Une mise à jour tient en une commande
- `temps-reel.melcexpress.com` porte la messagerie livreurs ↔ bureau, si tu as
  fait la partie 14

**Étape suivante possible (guide 3) :** brancher l'app mobile Expo sur
`https://api.melcexpress.com` et produire un APK installable.

---

## Fiche de secours — « je suis bloqué »

### `502 Bad Gateway`

Nginx n'arrive pas à joindre PHP.

```bash
sudo systemctl status php8.3-fpm
ls /run/php/
sudo tail -20 /var/log/nginx/melc-app.error.log
```

Le chemin `fastcgi_pass` de tes fichiers Nginx doit correspondre exactement
au fichier `.sock` que montre `ls /run/php/`.

### `404` sur toutes les pages du back-office sauf l'accueil

Il manque `try_files $uri $uri/ /index.html;` dans le bloc `location /`.

### `500` sur l'API

```bash
tail -40 /var/www/melc/backend/storage/logs/laravel.log
```

Les trois causes, par ordre de fréquence :
1. Permissions sur `storage/` → refais la partie 6f
2. Mot de passe de base faux dans `.env` → corrige, **puis `php artisan config:cache`**
3. Migration non passée → `php artisan migrate --force`

### « J'ai modifié `.env` et rien ne change »

C'est le piège de la partie 6g.

```bash
cd /var/www/melc/backend
php artisan config:cache
```

### Certbot échoue

```
Challenge failed for domain app.melcexpress.com
```

Le DNS n'est pas encore propagé, ou le port 80 est fermé.

```bash
dig +short app.melcexpress.com     # depuis ton PC
sudo ufw status                    # sur le serveur : 80 doit être ouvert
```

⚠️ Attends au moins une heure entre deux tentatives : Let's Encrypt limite
à 5 échecs par heure.

### Le site affiche une ancienne version

Le navigateur garde les fichiers en cache (c'est le `expires 1y` de la
partie 8). Force le rechargement avec `Ctrl+Shift+R`.

Si ça persiste, c'est que le build n'a pas été refait :

```bash
cd /var/www/melc/frontend && npm run build
```

### Le disque est plein

```bash
df -h /
sudo du -sh /var/log/* /var/www/melc/backend/storage/logs/* ~/sauvegardes | sort -h | tail
```

Coupables habituels : les journaux Laravel (vérifie que `LOG_LEVEL=warning`
et non `debug`), ou les sauvegardes qui ne sont pas purgées.

### Tout est cassé et je ne comprends rien

Les trois journaux à lire, dans cet ordre :

```bash
sudo tail -30 /var/log/nginx/melc-app.error.log
tail -30 /var/www/melc/backend/storage/logs/laravel.log
sudo journalctl -u php8.3-fpm -n 30
```

Copie le message d'erreur et reviens vers moi avec. Un message d'erreur
exact vaut mieux que dix descriptions.

---

## Mémo des commandes

| Besoin | Commande |
|--------|----------|
| Se connecter | `ssh melc@5.75.162.98` |
| Déployer une mise à jour | `~/deployer.sh` |
| Sauvegarder maintenant | `~/sauvegarder.sh` |
| Voir les erreurs Laravel | `tail -f /var/www/melc/backend/storage/logs/laravel.log` |
| Voir les erreurs Nginx | `sudo tail -f /var/log/nginx/melc-app.error.log` |
| Recharger Nginx | `sudo nginx -t && sudo systemctl reload nginx` |
| Après avoir touché `.env` | `cd /var/www/melc/backend && php artisan config:cache` |
| État des services | `systemctl is-active nginx php8.3-fpm postgresql` |
| Espace disque | `df -h /` |
| Ouvrir la base | `psql "postgresql://melc:MOT_DE_PASSE@127.0.0.1:5432/melc_db"` |
| Certificats HTTPS | `sudo certbot certificates` |

---

## Les quatre règles de ce guide

1. **`nginx -t` avant chaque `reload`.** Toujours. Une configuration
   invalide empêche Nginx de redémarrer, et ton site tombe.
2. **`config:cache` après chaque modification de `.env`.** Sinon Laravel
   continue de lire l'ancienne version, et tu chercheras l'erreur ailleurs.
3. **`APP_DEBUG=false` en production.** Non négociable : en `true`, la
   moindre erreur expose ton mot de passe de base à un visiteur inconnu.
4. **Une sauvegarde non testée n'existe pas.** Tu l'as testée à la
   partie 13e. Refais-le une fois par trimestre.
