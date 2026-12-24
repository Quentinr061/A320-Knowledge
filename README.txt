# A320 Knowledge — version de démarrage

## Contenu
- `index.html` : application web responsive.
- `questions.json` : banque initiale de démonstration (une question non issue du FCOM).
- `manifest.webmanifest` et `sw.js` : installation PWA et cache hors connexion.

## Utilisation immédiate sur ordinateur
Ouvrir `index.html` dans un navigateur. Les fonctions de quiz et le stockage local fonctionnent.
Le mode hors connexion/PWA complet nécessite un hébergement HTTPS.

## Installation gratuite sur iPhone
1. Créer un compte GitHub gratuit si tu n'en as pas.
2. Créer un dépôt public nommé `a320-knowledge` (ou un dépôt privé si tu préfères; vérifier les conditions GitHub Pages de ton compte).
3. Ajouter les quatre fichiers du dossier à la racine du dépôt.
4. Dans Settings > Pages, choisir Deploy from a branch, sélectionner `main` et `/root`, puis Save.
5. GitHub fournit une adresse HTTPS. L'ouvrir dans Safari sur l'iPhone.
6. Appuyer sur Partager > Sur l'écran d'accueil > Ajouter.

## Données et sauvegardes
Les questions et statistiques sont stockées dans le navigateur de chaque appareil (localStorage). Il n'y a pas de synchronisation automatique entre iPhone et ordinateur. Utiliser Banque > Exporter ma banque, puis importer ce JSON sur l'autre appareil. Les statistiques ne sont pas encore exportées.

## Format d'une question
Voir `questions.json`. `correct` est l'index de la bonne réponse, en commençant à zéro.
Champs conseillés : `id`, `ata`, `system`, `question`, `answers`, `correct`, `explanation`, `reference`.

## Important
La question fournie est une démonstration uniquement. Il faut alimenter et vérifier la banque à partir de la version du FCOM applicable à ton avion/opérateur. Cette application est un support personnel de révision et ne remplace pas la documentation opérationnelle approuvée.
