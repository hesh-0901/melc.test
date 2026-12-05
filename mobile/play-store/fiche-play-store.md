# Fiche Play Store — MELC Express 1.1.0

Tout ce qu'il faut coller dans la Play Console, champ par champ. Les fichiers
images sont dans ce même dossier. Les captures d'écran viennent de ton
téléphone (voir tout en bas).

---

## 1. Fiche Play Store principale

*Croissance → Présence sur le Store → Fiche Play Store principale*

### Nom de l'application (30 caractères max)

```
MELC Express
```

### Description courte (80 caractères max)

```
L'application des livreurs MELC Express : missions, scan, preuves de remise.
```

### Description complète (4000 caractères max)

```
MELC Express est l'application de terrain des livreurs de MELC Express, entreprise de transport et de livraison entre la Chine et Lubumbashi (RDC).

Elle est réservée à l'équipe de l'entreprise : chaque livreur reçoit son compte du bureau. Il n'est pas possible de s'inscrire soi-même.

CE QUE FAIT L'APPLICATION

• Missions du jour — le livreur voit les livraisons qui lui sont confiées, avec le nom du client, l'adresse, les colis à remettre et le montant éventuel à encaisser.

• Carte — chaque adresse est placée sur une carte, et l'ensemble des livraisons de la journée se voit d'un coup d'œil pour décider dans quel ordre y aller. Un bouton passe la main à l'application de navigation du téléphone.

• Scanner — le code-barres de chaque colis se scanne avec l'appareil photo, pour vérifier qu'on remet le bon colis à la bonne personne.

• Preuves de remise — à l'arrivée, le livreur scanne le colis, prend une photo et fait signer le client sur l'écran. Les trois preuves partent au bureau immédiatement : en cas de question plus tard, tout est là.

• Messagerie avec le bureau — une adresse introuvable, un client absent, un retard : le livreur prévient l'agent depuis la mission concernée, et reçoit sa réponse dans l'application.

CE QUE L'APPLICATION NE FAIT PAS

Elle ne suit pas les déplacements. La position du téléphone sert uniquement à afficher le livreur sur la carte, pendant qu'il la regarde ; elle n'est jamais envoyée ni enregistrée. Pas de publicité, pas de suivi.

MELC Express — Avenue du 30 Juin, N° 627, Lubumbashi, Haut-Katanga, République démocratique du Congo.
```

### Images

| Champ | Fichier | Format |
|---|---|---|
| Icône de l'application | `icone-512.png` | 512 × 512, PNG |
| Image de présentation | `banniere-1024x500.png` | 1024 × 500, PNG |
| Captures d'écran téléphone | à prendre sur ton téléphone | 2 minimum, voir §6 |

---

## 2. Paramètres du Store

*Croissance → Présence sur le Store → Paramètres du Store*

| Champ | Valeur |
|---|---|
| Catégorie | Application → **Entreprise** |
| Tags | Logistique, Livraison |
| E-mail (obligatoire) | ton adresse de contact |
| Téléphone | +243 977 761 117 |
| Site web | https://melcexpress.com |
| Politique de confidentialité | https://melcexpress.com/confidentialite |

⚠️ L'adresse de la politique de confidentialité n'existera en ligne qu'après
avoir redéployé le site (`~/deployer.sh` sur le serveur, il reconstruit aussi
le site vitrine). Google vérifie que la page répond.

---

## 3. Contenu de l'application

*Surveillance et gestion → Règles et programmes → Contenu de l'application*

### Politique de confidentialité

```
https://melcexpress.com/confidentialite
```

### Publicités

**Non**, l'application ne contient pas de publicité.

### Accès à l'application

**« Tout ou partie des fonctionnalités sont soumises à restriction »** → ajouter
des instructions.

Les examinateurs de Google doivent pouvoir entrer. Comme l'application parle
maintenant au vrai serveur, il leur faut **un vrai compte livreur**, à créer au
back-office (page Équipe) avant de soumettre :

| Champ | Valeur suggérée |
|---|---|
| Nom | Testeur Google |
| E-mail | `testeur.google@melcexpress.com` |
| Rôle | Livreur |
| Mot de passe | un mot de passe que tu choisis et que tu **ne changes plus** |

Puis, page Livraisons, **assigne-lui une ou deux missions** avec des colis de
test, pour qu'il y ait quelque chose à voir. Un compte avec zéro mission
montre un écran vide et l'examinateur ne peut rien juger.

Instructions à coller :

```
Compte de test (rôle livreur) :
E-mail : testeur.google@melcexpress.com
Mot de passe : <le mot de passe choisi>

L'application est réservée aux livreurs de l'entreprise. Le compte ci-dessus a des missions de démonstration assignées : ouvrir l'onglet Mission pour les voir, toucher une mission pour la carte et les colis. L'onglet Scanner lit les codes-barres des colis. L'onglet Bureau est la messagerie avec l'entreprise.
```

### Classification du contenu

Questionnaire IARC, catégorie **Utilitaire, productivité, communication ou autre**.
Répondre **Non** à tout (violence, sexualité, langage, substances, jeux
d'argent, interactions entre utilisateurs non modérées, partage de position
avec d'autres utilisateurs, achats). Résultat attendu : **Tous publics / PEGI 3**.

### Public cible et contenu

- Tranche d'âge : **18 ans et plus** uniquement.
- « L'application peut-elle attirer involontairement des enfants ? » → **Non**.

### Applications d'actualité

**Non**.

### Application de recherche des contacts et de suivi COVID-19

**Non**.

### Sécurité des données

C'est le formulaire le plus long. Réponses, dans l'ordre :

**Vue d'ensemble**
- L'application collecte-t-elle ou partage-t-elle des données utilisateur ? → **Oui**
- Toutes les données sont-elles chiffrées en transit ? → **Oui** (HTTPS)
- Proposez-vous un moyen de demander la suppression des données ? → **Oui**
  (lien : https://melcexpress.com/confidentialite — la page explique comment nous joindre)

**Types de données** — cocher uniquement :

| Catégorie | Donnée | Collectée | Partagée | Obligatoire | Finalité |
|---|---|---|---|---|---|
| Informations personnelles | Nom | Oui | Non | Oui | Fonctionnalités de l'application, gestion du compte |
| Informations personnelles | Adresse e-mail | Oui | Non | Oui | Fonctionnalités de l'application, gestion du compte |
| Informations personnelles | Adresse | Oui | Non | Oui | Fonctionnalités de l'application (adresses de livraison des clients) |
| Photos et vidéos | Photos | Oui | Non | Oui | Fonctionnalités de l'application (photo de la marchandise remise) |
| Messages | Autres messages intégrés à l'application | Oui | Non | Non | Fonctionnalités de l'application |
| Identifiants de l'application et de l'appareil | — | **Non** | | | |

Pour chaque ligne cochée : « Traitement éphémère ? » → **Non** ; « Les
utilisateurs peuvent-ils choisir ? » → **Requis** (sauf Messages : facultatif).

**Position** → **NE PAS COCHER.** L'application utilise la position sur
l'appareil mais ne la collecte pas (rien n'est envoyé au serveur). C'est
exactement la distinction que fait Google : « collecter » veut dire
« transmettre hors de l'appareil ». Voir la section « localisation » du
guide 3 (`docs/03-publier-app-mobile.md`).

**Signature** — la signature tracée par le client est stockée sous forme de
tracé, rattachée au colis. Elle relève de « Autres informations personnelles »
si le formulaire insiste ; sinon elle est couverte par « Photos ».

### Autorisations sensibles

La Play Console peut demander de justifier `ACCESS_FINE_LOCATION` :

```
La position est utilisée uniquement en premier plan, pour afficher le livreur sur la carte à côté de l'adresse de livraison. Elle n'est pas transmise au serveur ni conservée. Aucune localisation en arrière-plan.
```

---

## 4. Notes de version (piste de test)

```
Version 1.1.0
• Missions du jour assignées par le bureau
• Remise en trois étapes : scan du colis, photo, signature du client
• Messagerie avec le bureau, par mission ou générale
• Carte des livraisons et itinéraire vers l'adresse
• Scanner de codes-barres
```

---

## 5. Ordre des opérations

1. Sur le serveur : `~/deployer.sh` → la page de confidentialité est en ligne.
   Vérifier dans un navigateur : https://melcexpress.com/confidentialite
2. Au back-office : créer le compte `Testeur Google` (livreur) et lui assigner
   une ou deux missions de test.
3. Play Console → Contenu de l'application : remplir les sections du §3.
4. Play Console → Fiche principale et Paramètres du Store : §1 et §2, avec
   les deux images et les captures.
5. Play Console → Tests → Test interne → Créer une version : déposer le
   `.aab` produit par `eas build`, coller les notes du §4, déployer.
6. Onglet Testeurs : vérifier que ton Gmail et ceux de tes collègues sont dans
   la liste ; copier le lien d'inscription et l'envoyer.
7. Compte personnel : ouvrir aussi la piste **Test fermé** avec la même
   version et 12 testeurs, pour lancer les 14 jours exigés avant la production.

---

## 6. Les captures d'écran

Google en veut **au moins 2** (jusqu'à 8), prises sur un téléphone, format
portrait, entre 320 et 3840 px de côté. Avec l'app 1.1.0 installée et
connectée sur le compte Testeur Google :

1. Onglet **Mission** — la liste des missions du jour.
2. Le **détail d'une mission** avec l'aperçu de carte.
3. La **carte** plein écran (« Où livrer »).
4. L'écran de **remise** avec la frise des trois étapes.
5. L'onglet **Bureau** avec quelques messages.

Bouton volume bas + bouton marche, en même temps. Sans retouche : Google
accepte les captures brutes, et préfère qu'on ne les maquille pas.
