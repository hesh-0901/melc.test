# Guide 4 — Lancer les tests du logiciel

Ce guide explique à quoi servent les tests, comment les lancer, et comment
recréer la base de données qu'ils utilisent si elle venait à disparaître.

C'est le guide le plus court des quatre. Tu n'en auras besoin que sur ta
machine de travail, jamais sur le serveur.

---

## Sommaire

- [Comment lire ce guide](#comment-lire-ce-guide)
- [Partie 0 — À quoi servent les tests](#partie-0--à-quoi-servent-les-tests)
- [Partie 1 — Lancer les tests](#partie-1--lancer-les-tests)
- [Partie 2 — Recréer la base de test](#partie-2--recréer-la-base-de-test)
- [Partie 3 — Pourquoi PostgreSQL et pas SQLite](#partie-3--pourquoi-postgresql-et-pas-sqlite)
- [Fiche de secours](#fiche-de-secours--je-suis-bloqué)

---

## Comment lire ce guide

Les mêmes conventions que les guides 1 à 3 :

| Symbole | Signification |
|---------|---------------|
| 💡 | **Pourquoi** on fait ça — lis toujours cette partie en premier |
| 🖥️ | Une commande **à taper** dans ton terminal |
| ✅ | Ce que tu **dois voir** si tout va bien |
| ⚠️ | Un point où une erreur coûte cher — ralentis |
| 🆘 | Que faire si ça ne marche pas |

---

## Partie 0 — À quoi servent les tests

💡 Un test est un petit programme qui se fait passer pour un utilisateur et
vérifie que le logiciel réagit correctement. Il ouvre une session, appelle le
serveur comme le ferait l'application mobile ou le back-office, et compare la
réponse à ce qu'on attend.

Prends un exemple réel du module Livraison. Le serveur doit **refuser** de
clôturer une livraison tant que les trois preuves ne sont pas réunies : les
colis scannés, la photo, la signature. L'écran mobile impose déjà cet ordre,
mais un écran n'est qu'une suggestion — on peut appeler le serveur directement
et sauter les étapes. Le test `test_refuse_de_cloturer_sans_aucune_preuve` fait
exactement ça : il tente la clôture sans rien fournir, et exige que le serveur
réponde par un refus.

Sans ce test, la preuve de livraison ne prouverait rien le jour où un client
conteste avoir reçu sa marchandise, et personne ne s'en apercevrait avant.

⚠️ Un test qui passe ne garantit pas que le logiciel est parfait — seulement
que les cas prévus fonctionnent encore. C'est justement pour ça qu'il faut les
relancer **après chaque modification** : ils ne trouvent pas les nouveaux
problèmes, ils empêchent les anciens de revenir.

---

## Partie 1 — Lancer les tests

🖥️ Depuis le dossier `backend` :

```bash
php artisan test
```

✅ Tu dois voir toutes les lignes en vert, et un résumé du genre :

```
Tests:    46 passed (225 assertions)
```

Pour ne lancer qu'une famille de tests, ajoute un filtre :

```bash
php artisan test --filter=LivraisonTest
```

Les familles existantes aujourd'hui :

| Fichier | Ce qu'il vérifie |
|---------|------------------|
| `MissionTest` | La création des missions : mêmes client et adresse, colis payé ou encaissement prévu, colis pas déjà parti ailleurs, et qui a le droit de voir quoi |
| `LivraisonTest` | La remise chez le client (scan, photo, signature, clôture, encaissement) et la certification par le bureau |

⚠️ Si un test échoue, **ne le supprime pas et ne le modifie pas pour le faire
passer**. Un test rouge signale presque toujours un vrai problème dans le code
qu'on vient de changer. Le supprimer revient à débrancher un détecteur de fumée
parce qu'il sonne.

---

## Partie 2 — Recréer la base de test

💡 Les tests ne touchent **jamais** à ta base de développement `melc_db`. Ils
travaillent sur une base séparée, `melc_db_test`, qu'ils vident et reconstruisent
entièrement à chaque test. C'est ce qui leur permet de partir toujours d'un état
propre — et ce qui fait qu'aucune donnée de cette base ne mérite d'être gardée.

Cette base a été créée une fois pour toutes. Tu n'as rien à faire tant qu'elle
existe. Mais si tu changes de machine, ou si tu vois l'erreur
`database "melc_db_test" does not exist`, recrée-la :

🖥️

```bash
psql -d postgres -c 'CREATE DATABASE melc_db_test OWNER melc;'
```

✅ La réponse attendue est simplement :

```
CREATE DATABASE
```

Il n'y a rien d'autre à faire : les tables sont créées automatiquement au
premier test.

⚠️ Les réglages de connexion des tests sont écrits dans `backend/phpunit.xml`,
pas dans le fichier `.env`. C'est volontaire : ainsi, lancer les tests ne peut
pas viser par accident ta base de développement, même si tu modifies `.env`.

---

## Partie 3 — Pourquoi PostgreSQL et pas SQLite

💡 Par défaut, Laravel propose de faire tourner les tests sur SQLite, une petite
base tenue en mémoire vive. C'est plus rapide et ça ne demande aucune
installation. Le projet a fait un autre choix, et il vaut la peine de savoir
pourquoi.

Le logiciel utilise du vocabulaire propre à PostgreSQL. La recherche de colis,
par exemple, s'appuie sur `ilike`, un opérateur qui cherche sans distinguer
majuscules et minuscules — et que SQLite ne connaît pas. Un test de la recherche
échouerait donc sur SQLite pour une raison qui n'a rien à voir avec le code
testé, et on passerait la journée à chercher un bug qui n'existe pas.

Plus grave dans l'autre sens : une base de test d'un moteur différent de la
production laisse passer les écarts de comportement les plus coûteux — la façon
de trier les résultats, d'arrondir les montants, de faire respecter les
contraintes. Exactement ceux qu'on voudrait attraper avant la mise en ligne, pas
après.

En résumé : les tests sont un peu plus lents, mais **ce qui passe au test passe
en vrai**.

---

## Fiche de secours — je suis bloqué

| Le message | Ce qui se passe | Quoi faire |
|------------|-----------------|------------|
| `could not find driver` | PHP n'a pas le pilote de la base | Vérifie avec `php -m \| grep pdo` que `pdo_pgsql` apparaît. Sinon : `sudo apt install php8.3-pgsql` |
| `database "melc_db_test" does not exist` | La base de test a disparu | [Partie 2](#partie-2--recréer-la-base-de-test) |
| `connection refused` sur le port 5432 | PostgreSQL n'est pas démarré | `sudo systemctl start postgresql` |
| `password authentication failed for user "melc"` | Le mot de passe de `phpunit.xml` ne correspond plus | Compare-le avec `DB_PASSWORD` dans `backend/.env` |
| Un test passe du vert au rouge | Une modification récente a cassé quelque chose | Lis le message d'échec : il nomme le fichier et la ligne. Ne modifie pas le test pour le faire taire |

---

Guides précédents : [1 — mise en service du serveur](01-mise-en-service-du-serveur.md) ·
[2 — mise en ligne](02-mise-en-ligne.md) ·
[3 — publier l'app mobile](03-publier-app-mobile.md)
