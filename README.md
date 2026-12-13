# Corne

<p align="center">
  <a href="https://corne-demo.vercel.app/"><img src="docs/media/apercu.gif" alt="Démo de Corne : accueil, fiche livre, mise à jour de la lecture, bibliothèque, statistiques et recherche" width="330"></a>
</p>

<p align="center">
  <strong><a href="https://corne-demo.vercel.app/">Essayer la démo en ligne →</a></strong><br>
  <sub>Bibliothèque fictive, sans compte, rien n'est enregistré.</sub>
</p>

**Corne** est une application de suivi de lectures, pensée d'abord pour le mobile. On y ajoute un livre en quelques secondes, on suit sa lecture séance par séance, on le note, on écrit son avis, et on garde la main sur ses données. Le nom vient du coin de page qu'on corne pour marquer où on s'est arrêté.

C'est un projet d'école : une alternative sobre et sans publicité à Goodreads ou StoryGraph.

![Accueil, bibliothèque, statistiques et fiche livre](docs/media/captures.png)

## Ce que fait l'application

- **Ajouter un livre** : recherche par titre, auteur ou ISBN (Google Books puis Open Library), scan du code-barres avec la caméra, ou saisie à la main. L'œuvre est séparée de ses éditions (papier, numérique, audio).
- **Suivre sa lecture** : statuts (à lire, en cours, en pause, abandonné, lu), mise à jour par page ou par pourcentage, chronomètre de lecture, historique des séances, relectures.
- **Noter et donner son avis** : note sur 5 au quart d'étoile, coup de cœur, avis avec passage spoiler masqué.
- **Organiser sa bibliothèque** : pile à lire, wishlist, liste « intéressé », séries avec numéro de tome, tri et recherche.
- **Statistiques** : livres lus et pages de l'année, note moyenne, temps de lecture, livres par mois, formats, objectif annuel avec sa jauge.
- **Garder ses données** : import de la bibliothèque Goodreads (export CSV), export complet en CSV ou en JSON.
- **Hors-ligne** : les pages déjà ouvertes s'affichent sans réseau, et les séances et les notes saisies hors-ligne sont envoyées au retour du réseau. L'app s'installe sur l'écran d'accueil de l'iPhone (PWA).

## Technologies

| Domaine | Outils |
| --- | --- |
| Application | [Expo](https://expo.dev) 58, React Native 0.88, React 19, TypeScript, Expo Router (navigation par fichiers) |
| Web | React Native Web, export statique, service worker et manifeste pour l'installation |
| Données | [Supabase](https://supabase.com) : PostgreSQL, authentification par e-mail, sécurité au niveau des lignes (chaque compte ne voit que ses données) |
| Livres | API Google Books et Open Library, `expo-camera` pour le scan ISBN |
| Interface | Système de design maison (`src/theme/tokens.ts`), polices DM Serif Display, Archivo Black et Courier Prime, couvertures générées en SVG |
| Hors-ligne | AsyncStorage (localStorage sur le web) pour le cache et la file d'attente des écritures |
| Déploiement | Vercel |

## Installation en local

Il faut [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
git clone https://github.com/aramamonjisoa-art/corne-app.git
cd corne-app
npm install
```

### Lancer la démo (sans configuration)

```bash
EXPO_PUBLIC_DEMO=1 npx expo start --web --clear
```

La démo remplace Supabase et les API de livres par une bibliothèque fictive en mémoire (`src/demo/`). Sous Windows (PowerShell) : `$env:EXPO_PUBLIC_DEMO=1; npx expo start --web --clear`.

### Lancer l'application complète

1. Crée un projet gratuit sur [supabase.com](https://supabase.com), puis applique le schéma de `supabase/migrations/` (dans l'éditeur SQL de Supabase, ou avec `supabase db push`).
2. Copie `.env.example` en `.env` et renseigne l'URL du projet et sa clé publique (*publishable key*). Ne mets jamais la clé secrète *service_role* dans ce fichier.
3. Optionnel : ajoute une clé Google Books gratuite (`EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY`) pour éviter le quota anonyme partagé.
4. Lance le serveur : `npx expo start`. Appuie sur `w` pour la version web, ou scanne le QR code avec l'app **Expo Go** sur ton téléphone (même Wi-Fi).

### Commandes utiles

| Commande | Effet |
| --- | --- |
| `npx expo start` | Serveur de développement (web, iOS, Android) |
| `npx tsc --noEmit` | Vérification des types |
| `npx expo export --platform web` | Build web de l'application dans `dist/` |
| `npm run build:demo` | Build web de la démo, avec vérification qu'aucune adresse ni clé Supabase n'y figure |

## Déploiement

`vercel.json` construit le site avec `scripts/build-web.sh` : l'application si `EXPO_PUBLIC_DEMO` n'est pas défini, la démo si `EXPO_PUBLIC_DEMO=1`. Pour l'application, ajoute `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dans les variables d'environnement du projet Vercel.

## Structure du projet

| Chemin | Contenu |
| --- | --- |
| `src/app/` | Écrans et navigation (Expo Router : un fichier par écran) |
| `src/app/(tabs)/` | Les 4 onglets : accueil, bibliothèque, statistiques, réglages |
| `src/app/ajout/` | Ajout d'un livre : recherche, scan ISBN, saisie manuelle |
| `src/app/livre/`, `progression/`, `termine/`, `avis/` | Fiche livre, mise à jour et chrono, livre terminé et note, avis |
| `src/components/` | Composants partagés : cadre d'écran, barre d'onglets, couvertures, étoiles, cartes |
| `src/lib/books.ts` | Toutes les lectures et écritures Supabase utilisées par les écrans |
| `src/lib/lookup.ts` | Recherche Google Books / Open Library et ISBN |
| `src/lib/offline.ts` | Cache hors-ligne, file d'attente des écritures, état de synchronisation |
| `src/lib/goodreads.ts` | Import du CSV Goodreads |
| `src/demo/` | Démo : données fictives et remplaçants en mémoire de Supabase et des API |
| `src/theme/tokens.ts` | Couleurs, polices, espacements et formes. Les écrans n'en codent aucune en dur |
| `supabase/migrations/` | Schéma de la base, avec ses règles de sécurité |

**Modèle de données.** Une **œuvre** a des **éditions**. Chaque lecture d'une édition est une **lecture** (une relecture en crée une nouvelle), avec son statut, sa note (de 0 à 20, soit des quarts d'étoile) et son avis. Une lecture se compose de **séances**. Les **listes** (intéressé, pile à lire, wishlist) sont indépendantes des statuts, les **séries** regroupent les œuvres, et les **objectifs** stockent la cible annuelle.

## Pistes pour la suite

Statistiques avancées, fonctions sociales, recommandations et recherche par humeur, bilan de l'année.

## Documentation de conception

| Fichier | Contenu |
| --- | --- |
| [docs/prompt-figma-corne.md](docs/prompt-figma-corne.md) | Prompts de la maquette Figma |
| [docs/prompt-lovable-corne.md](docs/prompt-lovable-corne.md) | Connaissance du projet et prompts Lovable |
| [docs/prompt-tally-questionnaire.md](docs/prompt-tally-questionnaire.md) | Questionnaire des besoins lecteurs (Tally) |
