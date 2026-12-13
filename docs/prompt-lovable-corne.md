# Prompts Lovable pour l'app Corne

## La limite de caractères

La documentation de Lovable n'indique pas de limite pour un message dans le chat. Elle en fixe une pour la **connaissance du projet** (Knowledge) : 10 000 caractères au plus. Elle conseille aussi de faire une seule demande par message et de vérifier l'aperçu avant de continuer. D'où ce découpage :

1. **Une connaissance du projet** (3414 caractères), à coller une seule fois dans les réglages. Lovable la relit à chaque demande : vous n'avez pas à répéter le contexte, les règles de design et le périmètre du MVP.
2. **7 prompts courts** (moins de 1 000 caractères chacun), à envoyer l'un après l'autre en vérifiant l'aperçu entre chaque.

Les 6 premiers prompts construisent l'interface avec des données d'exemple. Le 7e branche les vrais comptes et la base de données. Il consomme plus de crédits, mieux vaut donc l'envoyer une fois l'interface validée.

## Étape 1 : la connaissance du projet

Dans Lovable : **Project settings > Knowledge**, collez ce texte.

```
# Corne : connaissance du projet

## Produit
Corne (nom provisoire, en référence au coin de page qu'on corne) est une app de suivi de lecture, sur mobile d'abord. Promesse du MVP : ajouter un livre en quelques secondes, suivre sa lecture, la noter, et garder ses données. Projet scolaire. Interface entièrement en français.

## Utilisateur
Lecteur ou lectrice régulière qui quitte Goodreads ou StoryGraph et veut une app sobre, sans publicité, qui respecte ses données.

## Règles fonctionnelles du MVP
- Compte obligatoire : email et mot de passe, Google, Apple. Cache hors-ligne : étagères, notes et progression restent consultables sans réseau et se synchronisent au retour.
- Modèle de données : séparer l'œuvre (titre, auteur, série, tome) de l'édition (ISBN, nombre de pages, couverture). Chaque lecture d'un livre est un enregistrement séparé (relectures). Chaque mise à jour de progression crée une session (date, début, fin, durée optionnelle).
- Statuts de lecture : À commencer, En cours, En pause, Abandonné, Terminé.
- Listes séparées des statuts : Intéressé, PAL (pile à lire), Wishlist (intention d'achat). Un livre scanné arrive dans Intéressé par défaut.
- Note de 0 à 5 par quarts d'étoile (stockée en entier de 0 à 20). Avis texte avec un passage spoiler masqué.
- Un livre abandonné ne compte pas dans l'objectif annuel.
- Export CSV/JSON et suppression du compte disponibles.
- Hors MVP, ne pas construire : social, recommandations, recherche par ambiance, Book Wrapped, multi-format audio/manga, prêts, budget, IA, publicité, paiement.

## Design (personnalisable)
- Toutes les couleurs sont des variables CSS sémantiques dans src/index.css, en mode clair et sombre : --background, --surface, --card, --foreground, --muted-foreground, --border, --primary, --primary-foreground, --accent-soft, --rating (or), --danger, --paused. Aucune couleur en dur dans les composants : toujours passer par les classes Tailwind reliées à ces variables.
- Palette de départ : fond #EEF1EE, texte #17201C, primaire vert reliure #1F6B4E, or #C58B16, danger #B4541F.
- Polices définies une seule fois (variables --font-display, --font-body, --font-mono) : Bricolage Grotesque pour les titres, Atkinson Hyperlegible pour le texte, IBM Plex Mono pour les chiffres.
- Rayons et espacements en variables (--radius-sm, --radius, --radius-lg).
- Icônes lucide-react, toutes importées depuis un seul fichier src/lib/icons.ts qui associe un nom métier (home, library, add, stats, profile, scan, search, timer, star, edit, export, offline, settings) à une icône. Les composants n'importent jamais lucide-react directement.
- Composants réutilisables dans src/components/corne/ : BookCover, BookCard, StatusBadge, ListBadge, StarRating (quarts d'étoile), ProgressBar, OfflineBanner, BottomTabBar, EmptyState.
- Mise en page mobile (largeur max 430 px centrée sur ordinateur), barre d'onglets en bas : Accueil, Bibliothèque, Ajouter (bouton central), Stats, Profil.
- Style sobre et lisible : pas d'emoji comme icônes, pas de dégradé violet, ombres légères réservées aux éléments flottants. Accessibilité : contraste AA, focus visible, cibles tactiles de 44 px.

## Règles de travail
- Une demande à la fois ; ne pas modifier ce qui n'est pas demandé.
- Données d'exemple réalistes (Dune, Circé, L'Anomalie, Le Comte de Monte-Cristo, Klara et le Soleil, Les Misérables, Le Nom du vent) tant que la base n'est pas branchée.
```

## Étape 2 : les prompts, dans l'ordre

### Prompt 1 : le design system et la structure (966 caractères)

```
Crée la base de l'app Corne décrite dans la connaissance du projet, sans écrans métier pour l'instant.

1. Mets en place le design system : variables de couleurs claires et sombres dans src/index.css, reliées à Tailwind ; polices Bricolage Grotesque, Atkinson Hyperlegible et IBM Plex Mono chargées depuis Google Fonts et exposées en variables ; rayons en variables.
2. Crée src/lib/icons.ts avec la table des icônes métier.
3. Crée les composants réutilisables de src/components/corne/ (BookCover, BookCard, StatusBadge, ListBadge, StarRating par quarts d'étoile, ProgressBar, OfflineBanner, BottomTabBar, EmptyState).
4. Crée une page /design qui affiche toutes les couleurs, les styles de texte, les icônes et chaque composant dans ses variantes, avec un bouton pour passer en mode sombre.
5. Mets en place la mise en page mobile avec la barre d'onglets et 5 pages vides (Accueil, Bibliothèque, Ajouter, Stats, Profil).

N'utilise aucune couleur ni police en dur.
```

### Prompt 2 : données d'exemple et Accueil (641 caractères)

```
Ajoute un fichier src/data/mock.ts avec des données d'exemple : 8 livres (œuvre + édition), leurs statuts, leurs listes, quelques sessions de lecture, des notes et un avis avec spoiler, comme décrit dans la connaissance du projet.

Puis construis l'Accueil :
- « Bonsoir Mirindra » et la date du jour ;
- section « En cours » avec des BookCard (Dune p. 412/740, Circé 63 %), chacune avec un bouton « Mettre à jour » ;
- objectif annuel en anneau : 34 livres sur 40, avec « 1 livre d'avance » ;
- les 3 dernières sessions (date, livre, pages lues) ;
- OfflineBanner affiché quand le navigateur est hors-ligne.

Ne touche pas aux autres pages.
```

### Prompt 3 : Bibliothèque (653 caractères)

```
Construis la page Bibliothèque avec les données d'exemple :
- barre de recherche qui filtre par titre ou auteur ;
- puces de filtre par statut (En cours, À commencer, En pause, Terminé, Abandonné) et par liste (Intéressé, PAL, Wishlist), avec le nombre de livres sur chaque puce ;
- grille de couvertures sur 3 colonnes, avec sous chaque livre la note en étoiles ou le badge de statut ;
- une section « Séries » qui regroupe les tomes avec leur numéro (Dune 1/6, Le Problème à trois corps 1/3) ;
- un EmptyState quand aucun livre ne correspond au filtre.

Un clic sur un livre ouvre /livre/:id (page vide pour l'instant). Ne touche pas aux autres pages.
```

### Prompt 4 : fiche livre et mise à jour de la progression (720 caractères)

```
Construis la fiche livre /livre/:id :
- couverture, titre, auteur, « série · tome », StatusBadge, sélecteur de statut et de liste ;
- progression (page ou pourcentage) avec ProgressBar et historique des sessions ;
- bouton « Mettre à jour » qui ouvre une feuille du bas : champ page atteinte ou pourcentage, chrono optionnel (démarrer, arrêter, durée), bouton « Enregistrer » qui ajoute une session et met à jour la progression ;
- StarRating cliquable par quarts d'étoile ;
- avis texte et champ « passage spoiler », affiché flouté jusqu'au clic ;
- bouton « Relire ce livre » qui crée une nouvelle lecture et garde l'ancienne dans l'historique.

Tout reste en état local pour l'instant. Ne touche pas aux autres pages.
```

### Prompt 5 : ajout d'un livre (recherche, scan, saisie manuelle) (696 caractères)

```
Construis la page Ajouter :
- recherche de livres via l'API Open Library (titre, auteur ou ISBN), avec couverture, titre, auteur et bouton d'ajout ;
- bouton « Scanner un code-barres » qui ouvre la caméra et lit un ISBN-13 (utilise une bibliothèque de lecture de code-barres comme @zxing/browser), puis cherche le livre ;
- écran de résultat : couverture, titre, auteur, ISBN, choix de la destination (Intéressé par défaut, PAL, Wishlist, En cours), bouton « Ajouter » ;
- lien « Ajouter manuellement » vers un formulaire : titre, auteur, nombre de pages, série et tome.

Si la caméra est refusée, affiche un message clair et propose la saisie de l'ISBN à la main. Ne touche pas aux autres pages.
```

### Prompt 6 : Stats et Profil (696 caractères)

```
Construis les deux dernières pages :

Stats :
- sélecteur d'année ;
- 3 chiffres clés : livres terminés, pages lues, temps de lecture estimé ;
- histogramme des pages lues par mois (Recharts, couleurs prises dans les variables du thème) ;
- progression de l'objectif annuel. Les livres abandonnés n'y comptent pas, mais leurs pages comptent dans les pages lues.

Profil :
- photo et pseudo modifiables ;
- interrupteur Thème sombre (clair, sombre, système) ;
- objectif annuel modifiable ;
- « Importer depuis Goodreads (CSV) » qui lit le fichier exporté par Goodreads ;
- « Exporter mes données » en CSV et JSON ;
- « Se déconnecter » ;
- « Supprimer mon compte » avec une boîte de confirmation.
```

### Prompt 7 (quand l'interface vous plaît) : comptes et base de données (802 caractères)

```
Active Lovable Cloud et branche l'authentification et la base de données :
- pages Connexion et Inscription (email et mot de passe, Google) ; toutes les autres pages exigent d'être connecté ;
- tables séparées pour les œuvres, les éditions, les lectures (une par lecture, relectures comprises), les sessions, les notes et avis, et les listes de l'utilisateur, conformément à la connaissance du projet ;
- règles d'accès : chaque utilisateur ne voit et ne modifie que ses propres données ;
- remplace les données d'exemple par la base, en gardant mock.ts pour un compte de démonstration ;
- garde une copie locale des données de l'utilisateur pour la consultation hors-ligne, et synchronise les modifications faites hors-ligne au retour du réseau.

Montre-moi d'abord ton plan avant de modifier le code.
```

## Personnaliser ensuite

Grâce aux règles de la connaissance du projet, chaque réglage se trouve à un seul endroit.

| Ce que vous voulez changer | Comment faire |
|---|---|
| Palette de couleurs | Demandez par exemple « Change la couleur primaire en bleu nuit #1E3A5F », ou modifiez les variables dans `src/index.css`. Toute l'app suit, en clair comme en sombre. |
| Polices | « Remplace Bricolage Grotesque par Fraunces pour les titres. » Une seule variable change. |
| Icônes | « Dans icons.ts, remplace l'icône de la bibliothèque par BookOpen. » La liste des icônes disponibles est sur lucide.dev. |
| Déplacer ou modifier un bouton | Utilisez **Visual edits** dans l'aperçu : cliquez sur l'élément et décrivez le changement, ou changez le texte directement. |
| Tout voir d'un coup | Ouvrez la page `/design` de votre app : elle montre couleurs, polices, icônes et composants. |

## Si quelque chose ne marche pas

Après deux tentatives sans succès, passez en **Plan mode** et demandez : « Trouve la cause du problème avant de changer le code. »

Sources : [Lovable, Knowledge](https://docs.lovable.dev/features/knowledge) · [Lovable, Best practices](https://docs.lovable.dev/tips-tricks/best-practice)
