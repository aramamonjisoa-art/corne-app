# Prompts Figma pour la maquette de Corne

Figma Make limite chaque message à 2 000 caractères. Le prompt est donc découpé en **5 messages à envoyer l'un après l'autre, dans la même conversation Figma Make**, en attendant la fin de chaque génération avant d'envoyer le suivant. Chaque message fait moins de 2 000 caractères.

Le premier crée le design system (variables, styles, composants) ; les suivants construisent les écrans du MVP en le réutilisant. C'est ce qui vous permettra de tout personnaliser ensuite depuis un seul endroit.

## Prompt 1 sur 5 : le design system (1727 caractères)

```
Crée la base d'une maquette mobile (iPhone 15, 393×852) pour « Corne », une app de suivi de lecture. Interface en français. Pour l'instant, crée seulement le design system sur une page « Composants », pour que je puisse tout personnaliser ensuite.

Couleurs : aucune couleur en dur. Collection de variables « Couleurs » avec deux modes, Clair et Sombre, nommées par rôle : fond, surface, carte, texte, texte-secondaire, bordure, accent, sur-accent, accent-doux, or, alerte, pause. Départ : fond #EEF1EE, texte #17201C, accent #1F6B4E, or #C58B16, alerte #B4541F.

Texte : styles nommés Titre XL, Titre L, Titre M, Corps, Corps petit, Légende, Chiffres. Polices : Bricolage Grotesque (titres), Atkinson Hyperlegible (texte), IBM Plex Mono (chiffres).

Variables Espacement (4, 8, 12, 16, 24, 32) et Rayon (8, 12, 18, 999).

Composants en Auto Layout, avec variantes et propriétés :
- Bouton : Principal, Secondaire, Contour, Danger ; tailles M et S ; texte et icône modifiables (instance swap).
- Icônes 24×24, trait 1,8 px, un composant chacune : accueil, bibliothèque, ajouter, stats, profil, scan, recherche, chrono, étoile, crayon, export, hors-ligne, réglages.
- Barre d'onglets : Accueil, Bibliothèque, Stats, Profil + bouton central Ajouter ; états actif/inactif.
- Champ de saisie (vide, rempli, erreur), Couverture de livre, Carte livre en cours (couverture, titre, auteur, progression, bouton « Mettre à jour »), Puce de filtre, Badge de statut (À commencer, En cours, En pause, Abandonné, Terminé), Badge de liste (Intéressé, PAL, Wishlist), Note en étoiles par quarts d'étoile, Barre de progression, Bandeau hors-ligne, Interrupteur.

Nomme proprement tous les calques. Style sobre, pas d'emoji ni de dégradé violet.
```

## Prompt 2 sur 5 : connexion, inscription, premier lancement (836 caractères)

```
En utilisant uniquement les variables, styles de texte et composants existants, et l'Auto Layout partout, crée ces écrans de Corne en mode Clair :

1. Connexion : logo Corne, champs email et mot de passe, bouton « Se connecter », boutons « Continuer avec Google » et « Continuer avec Apple », liens « Mot de passe oublié » et « Créer un compte ».

2. Inscription : pseudo, email, mot de passe, case « J'accepte les conditions », bouton « Créer mon compte ».

3. Premier lancement, en 3 écrans courts avec indicateur d'étape et bouton « Passer » :
- Ajouter un premier livre (recherche ou scan) ;
- Importer sa bibliothèque Goodreads (fichier CSV) ;
- Fixer un objectif annuel (sélecteur de nombre, 24 par défaut).

Relie-les en prototype : Connexion → Premier lancement → Accueil (écran vide pour l'instant), et Connexion ↔ Inscription.
```

## Prompt 3 sur 5 : accueil et bibliothèque (934 caractères)

```
Avec les composants et variables existants, en Auto Layout, crée ces écrans de Corne en mode Clair, avec la barre d'onglets en bas :

1. Accueil : « Bonsoir Mirindra », section « En cours » avec 2 cartes livre (Dune, p. 412/740 ; Circé, 63 %), objectif annuel en anneau « 34 livres sur 40 », liste des 3 dernières sessions (date, livre, pages lues). Un bandeau hors-ligne optionnel en haut.

2. Bibliothèque : titre, barre de recherche, puces de filtre par statut (En cours, À commencer, En pause, Terminé, Abandonné) et par liste (Intéressé, PAL, Wishlist), grille de couvertures sur 3 colonnes avec titre et note ou badge. Une section « Séries » qui regroupe les tomes avec leur numéro (Dune 1/6, Le Problème à trois corps 1/3).

Données d'exemple : Dune, Circé, L'Anomalie, Le Comte de Monte-Cristo, Klara et le Soleil, Les Misérables (abandonné), Le Nom du vent (Wishlist).

Relie les onglets Accueil et Bibliothèque en prototype.
```

## Prompt 4 sur 5 : ajout d'un livre et fiche livre (1147 caractères)

```
Avec les composants et variables existants, en Auto Layout, crée ces écrans de Corne en mode Clair :

1. Ajouter un livre : barre de recherche avec 3 résultats (couverture, titre, auteur, bouton +), bouton « Scanner un code-barres », lien « Ajouter manuellement ».
2. Scan : vue caméra avec viseur et texte « Visez le code-barres au dos du livre ».
3. Résultat du scan : couverture, titre, auteur, ISBN, choix de la destination (Intéressé par défaut, PAL, Wishlist, En cours), bouton « Ajouter ».
4. Ajout manuel : titre, auteur, nombre de pages, série et tome, bouton « Ajouter ».
5. Fiche livre (Dune) : couverture, auteur, « Dune · tome 1 », badge de statut, barre de progression p. 412/740, historique des sessions, note en étoiles par quarts (4,25), avis avec un passage spoiler flouté, boutons « Mettre à jour » et « Relire ce livre ».
6. Mise à jour de la progression (feuille du bas) : champ page atteinte ou pourcentage, chrono optionnel avec bouton démarrer, bouton « Enregistrer ».

Prototype : bouton Ajouter de la barre → Ajouter un livre ; Scanner → Scan → Résultat ; carte livre → Fiche ; « Mettre à jour » → feuille de progression.
```

## Prompt 5 sur 5 : stats, profil, mode sombre (932 caractères)

```
Avec les composants et variables existants, en Auto Layout, crée les derniers écrans de Corne en mode Clair, avec la barre d'onglets :

1. Statistiques : sélecteur d'année 2026, 3 chiffres clés (34 livres, 11 090 pages, 290 h estimées), histogramme des pages lues par mois de janvier à octobre, progression de l'objectif annuel (34/40, « 1 livre d'avance »).

2. Profil et réglages : photo et pseudo modifiables, interrupteur Thème sombre, objectif annuel, « Importer depuis Goodreads (CSV) », « Exporter mes données (CSV / JSON) », « Se déconnecter », et « Supprimer mon compte » en bouton Danger.

3. Confirmation de suppression du compte : texte explicatif, bouton Danger « Supprimer définitivement », bouton « Annuler ».

Relie tous les onglets entre eux en prototype.

Enfin, duplique tous les écrans de la maquette dans un second cadre en mode Sombre de la collection Couleurs, et vérifie qu'il ne reste aucune couleur en dur.
```

## Comment personnaliser ensuite

| Ce que vous voulez changer | Où le faire |
|---|---|
| Palette de couleurs | Panneau **Variables** > collection « Couleurs ». Changer une valeur met à jour tous les écrans, en clair comme en sombre. |
| Polices | Panneau **Styles** > styles de texte. Changez la police d'un style : tous les textes qui l'utilisent suivent. |
| Déplacer un bouton | Glissez-le dans son cadre Auto Layout ; les autres éléments se réorganisent. |
| Changer une icône | Sélectionnez l'icône > **Instance swap** dans le panneau de droite, ou modifiez le composant d'origine sur la page « Composants ». |
| Changer tous les boutons d'un coup | Modifiez le composant Bouton : toutes ses instances suivent. |

## Si un écran ne suit pas le design system

Envoyez en relance : « Remplace toutes les couleurs et polices en dur de cet écran par les variables et styles existants, et utilise les composants de la page Composants. »
