# VCF Cleaner

Application Next.js pour nettoyer, comparer et fusionner des fichiers de contacts VCF. Tout le traitement est effectué dans le navigateur : les fichiers ne sont envoyés à aucun serveur.

## Fonctionnalités
- Nettoyage des doublons dans un fichier VCF.
- Comparaison de deux fichiers : conserve les contacts du deuxième fichier absents du premier.
- Fusion de plusieurs fichiers avec suppression des doublons.
- Prévisualisation, statistiques et export VCF.
- Détection basée sur les numéros de téléphone normalisés.
- Les contacts sans numéro sont conservés (ils ne sont pas dédupliqués automatiquement).

## Lancement
Prérequis : Node.js 18.18+.

```bash
npm install
npm run dev
```

Ouvrir http://localhost:3000.

## Déploiement
Importer le dépôt sur Vercel ou déployer sur un serveur compatible Next.js :
```bash
npm install
npm run build
npm start
```

## Règles de déduplication
Les numéros sont comparés après suppression des espaces, parenthèses, tirets et autres séparateurs. Le préfixe `00` est converti en `+`. Le code ne devine pas le pays pour les numéros locaux : `699000000` et `+237699000000` ne seront donc pas considérés comme identiques.
