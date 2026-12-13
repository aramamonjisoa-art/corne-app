# Prompt Tally : questionnaire des besoins lecteurs (Corne)

## Ce que Tally permet vraiment (vérifié le 4 novembre 2026)

- **Génération par IA** : « Create with AI » est gratuit sur tous les plans, y compris le plan gratuit. Tally n'indique **aucune limite de longueur** pour le prompt, conseille d'être détaillé, et accepte un fichier joint (.txt, .md, .csv, .json…). L'IA génère les questions, les types de champs et la logique conditionnelle, et rédige le formulaire **dans la langue du prompt**. D'où un prompt écrit en anglais ci-dessous. ([source](https://tally.so/help/free-ai-form-builder))
- **Traduction** : « Ask AI » (⌘+J) modifie un formulaire existant et sait le traduire. ([même source](https://tally.so/help/free-ai-form-builder))
- **Multilingue dans un seul formulaire** : **pas encore possible nativement**. Le réglage « Language » ne traduit que les textes système (erreurs, page de remerciement), jamais vos questions ([source](https://tally.so/help/supported-languages)). La fonction « Multi-language forms » est affichée « In progress » sur la [feuille de route Tally](https://tally.so/roadmap).
- **Contournement officiel** : Tally + Weglot ([tutoriel](https://tally.so/help/how-to-create-multilingual-tally-forms-with-weglot)). Il demande Tally Pro (domaine personnalisé et injection de code) plus un compte Weglot, et le tutoriel ne garantit pas que les réponses aux choix soient stockées dans une seule langue. Trop de coût et d'incertitude pour ce projet.

## La solution retenue : deux formulaires jumeaux

1. Vous générez le formulaire anglais avec le prompt 1.
2. Vous le **dupliquez**, puis vous demandez à Ask AI de traduire le double avec le prompt 2. La duplication garde exactement la même structure : même ordre des questions et des options, même logique, mêmes champs cachés.
3. Chaque version pointe vers l'autre par un lien en page d'accueil.

**Pourquoi les données restent identiques** : les deux formulaires ont les mêmes colonnes, dans le même ordre. Les échelles et notes sont des nombres, donc identiques quelle que soit la langue. Seuls les libellés des choix diffèrent ; un champ caché `lang` marque chaque réponse, et le glossaire du prompt 2 fixe la traduction de chaque terme. À la fin, il suffit d'empiler les deux exports CSV et de remplacer les libellés français par les anglais (je peux le faire pour vous à partir des deux CSV).

Quand Tally sortira son multilingue natif, vous pourrez fusionner en un seul formulaire.

## Mise en place pas à pas

1. Tally > **New form** > **Create with AI**, collez le prompt 1 (ou joignez ce fichier .md en indiquant « use prompt 1 »). Relisez l'aperçu.
2. Vérifiez le champ caché `lang` (valeur par défaut `en`) et `source`. Si l'IA ne les a pas créés, ajoutez-les : bloc **Hidden fields**.
3. Publiez, puis **Duplicate** le formulaire. Dans le double, ouvrez **Ask AI** et collez le prompt 2.
4. Dans **Settings > Language**, réglez le double sur Français (textes système).
5. Remplacez `[FR_LINK]` dans la version anglaise et `[EN_LINK]` dans la version française par les vrais liens.
6. Partagez avec `?source=` pour savoir d'où viennent les réponses, par exemple `tally.so/r/xxxx?source=reddit`.
7. Testez les deux versions une fois chacune, puis supprimez ces deux réponses de test.
8. Optionnel : **Integrations > Google Sheets** sur les deux formulaires.

## Prompt 1 : formulaire anglais (à coller dans « Create with AI »)

```
Create a user research survey in English for "Corne", a reading tracker app in development (working name, student project). Goal: understand what readers need and want before we build. Tone: warm, casual, reader-to-reader, no marketing jargon. Target: 8 to 10 minutes. Use one page per section with a progress bar. Make every question optional unless marked REQUIRED, and add an "Other" option with free text to every choice question that has more than 3 options.

WELCOME PAGE
Title: "Help us build the reading app you actually want"
Text: "We're designing Corne, a reading tracker: log your books, rate them, see your stats, and find your next read. No ads, and your data stays yours. This survey takes about 8 minutes. Answers are anonymous unless you choose to leave your email at the end."
Line: "Vous préférez le français ? Répondre en français : [FR_LINK]"

HIDDEN FIELDS
- lang (default value: en)
- source (filled from the URL, e.g. ?source=reddit)

SECTION 1 – YOU AS A READER
1. How many books did you read in the last 12 months? (single choice, REQUIRED): 0 / 1–5 / 6–12 / 13–30 / 31–60 / More than 60
2. Which formats do you read? (multiple choice): Paper / Ebook / Audiobook / Manga or comics / Web novels or fanfiction
3. Which genres do you read most? (multiple choice, max 5): Literary fiction / Romance / Fantasy / Science fiction / Thriller or crime / Horror / Young adult / Classics / Non-fiction / Self-help / Manga or comics / Poetry
4. In which languages do you read? (multiple choice): English / French / Spanish / Other
5. Where do your books come from? (multiple choice): Bookshop / Online store / Library / Second-hand / Subscription (Kindle Unlimited, Kobo Plus, Audible…) / Borrowed from friends / Gifts

SECTION 2 – HOW YOU TRACK TODAY
6. How do you track your reading today? (multiple choice, REQUIRED): Goodreads / StoryGraph / Hardcover / Fable / Bookly / Bookmory / Spreadsheet or Notion / Paper journal / I don't track
7. Logic: show only if Q6 is not "I don't track". "How satisfied are you with your current tool?" (linear scale 0–10, 0 = not at all, 10 = completely)
8. Logic: show only if Q6 is not "I don't track". "What frustrates you most about it?" (multiple choice, max 3): Outdated or cluttered design / Slow or buggy / Ratings not precise enough / Weak stats / Bad recommendations / Hard to log progress / Missing books or wrong editions / Poor series handling / No offline mode / Ads or paywalls / Privacy concerns / Too much social pressure
9. Logic: show only if Q6 is "I don't track". "Why don't you track your reading?" (multiple choice): Too much effort / Never found a good app / I don't see the point / Privacy concerns
10. How would you prefer to log your progress? (single choice): One tap ("I read today") / Enter the page I'm on / Start a reading timer / Automatic sync from my e-reader / I only log when I finish a book

SECTION 3 – RATINGS AND REVIEWS
11. Which rating precision do you want? (single choice): Whole stars (1–5) / Half stars (4.5) / Quarter stars (4.25) / A score out of 10 / A score out of 100 / I don't rate books
12. Would you like to rate separate criteria (plot, characters, writing, pacing, emotions) on top of an overall rating? (single choice): Yes, always / Yes, sometimes / No, one rating is enough
13. How often do you write reviews? (single choice): Never / Sometimes / For most books / For every book
14. When you stop a book before the end (DNF), what should happen? (multiple choice): Keep the pages I read in my stats / Don't count it against my yearly goal / Let me note why I stopped / Let me pause it instead of abandoning it

SECTION 4 – STATS, GOALS AND CHALLENGES
15. How interested are you in these features? (matrix, rows = features, columns = "Not for me" / "Nice to have" / "Must have"):
- Pages and books read per month and year
- Estimated reading time
- Reading speed
- Yearly reading goal
- Custom challenges (e.g. 3 fantasy books this summer)
- Reading streaks
- Year-end recap to share ("Book Wrapped")
- Series tracking (next volume, reading order)
- Rereads tracked separately
16. Reading streaks… (single choice): Motivate me / Stress me out / I'd want them only if missing a day doesn't reset everything / I don't care

SECTION 5 – LISTS AND LIBRARY
17. Which lists would you use? (multiple choice): Books I'm curious about / To-read pile (TBR) / Wishlist of books to buy / Owned books / Books I lent or borrowed / Favourites
18. Should your wishlist (books to buy) be separate from your TBR? (single choice): Yes / No / Not sure
19. Would you track your book spending? (single choice): Yes / Maybe / No

SECTION 6 – SOCIAL AND DISCOVERY
20. By default, your reading profile should be… (single choice, REQUIRED): Private / Visible to people I approve / Public
21. Which social features would you use? (multiple choice): Follow friends / Feed of friends' reviews / Comments and discussions / Book clubs / Buddy reads / Sharing to Instagram or TikTok / None
22. How do you find your next book? (multiple choice, max 3): Friends / BookTok or Bookstagram / YouTube / Bookshop staff / App recommendations / Prizes and press / Library
23. Would you like to search books by mood (e.g. "cozy, slow-paced, hopeful")? (linear scale 1–5, 1 = not interested, 5 = very interested)
24. How would you feel about AI-powered recommendations? (single choice): Yes, if it explains why / Yes, without explanation / Only if I can turn it off / No AI please

SECTION 7 – DEVICES, PRIVACY AND PRICE
25. Where would you use the app? (multiple choice, REQUIRED): iPhone / Android phone / Tablet / Computer (web)
26. Rank these from most to least important (ranking): Works offline / Export my data anytime / Free dark mode / No ads / Fast book adding (barcode scan) / Import from Goodreads
27. Corne will be free with an optional Premium plan (advanced stats, extra features). Would you pay for Premium? (single choice): Yes / Maybe / No
28. Logic: show only if Q27 is "Yes" or "Maybe". "What price feels fair per year?" (single choice): Under €10 / €10–20 / €20–30 / More than €30
29. Logic: show only if Q27 is "Yes" or "Maybe". "Which features would you pay for?" (multiple choice): Advanced stats / Sync across devices / Profile customization / Unlimited custom challenges / AI recommendations / Support the project

SECTION 8 – YOUR IDEAL APP
30. If you could add one feature to your reading app, what would it be? (long text)
31. Anything else you want to tell us? (long text)

SECTION 9 – ABOUT YOU
32. Age (single choice): Under 18 / 18–24 / 25–34 / 35–44 / 45–54 / 55+ / Prefer not to say
33. Country (short text)
34. Want to test Corne before launch? Leave your email (email field, optional). Note under it: "Only used to invite you to the beta. Never shared."

THANK YOU PAGE
"Thanks! Your answers will directly shape Corne. Feel free to share this survey with your reading friends."
```

## Prompt 2 : traduction en français (à coller dans « Ask AI », sur le double)

```
Traduis tout ce formulaire en français. Vouvoie le répondant, avec un ton chaleureux et simple. Règles strictes :
1. Ne change PAS la structure : même nombre de questions, même ordre des questions et des options, mêmes types de champs, même logique conditionnelle, mêmes limites de choix.
2. Ne renomme pas les champs cachés « lang » et « source ». Mets la valeur par défaut de « lang » à « fr ».
3. Ne traduis pas les noms d'applications (Goodreads, StoryGraph, Hardcover, Fable, Bookly, Bookmory, Notion, Kindle Unlimited, Kobo Plus, Audible, BookTok, Bookstagram, Instagram, TikTok, YouTube), ni « Corne ».
4. Sur la page d'accueil, remplace la ligne sur le français par : « Prefer English? Answer in English: [EN_LINK] ».
5. Utilise exactement ce glossaire :
- TBR / to-read pile → PAL (pile à lire)
- DNF → abandon (livre abandonné)
- Wishlist → liste d'envies (livres à acheter)
- Books I'm curious about → Livres qui m'intriguent
- Reading streak → série de jours de lecture
- Book Wrapped → Book Wrapped (récap de fin d'année)
- Buddy read → lecture commune
- Book club → club de lecture
- Rereads → relectures
- Quarter stars (4.25) → Quarts d'étoile (4,25)
- Half stars (4.5) → Demi-étoiles (4,5)
- Not for me / Nice to have / Must have → Pas pour moi / Ce serait un plus / Indispensable
- Prefer not to say → Je préfère ne pas répondre
- Other → Autre
6. Garde les montants en euros et écris-les à la française (moins de 10 €, 10–20 €…).
```

## Après la collecte

Exportez les deux formulaires en CSV (Results > Download). Les colonnes sont dans le même ordre. La colonne `lang` indique la version. Pour une analyse unique, empilez les deux fichiers sous les en-têtes anglais, puis remplacez chaque libellé français par l'option anglaise de même position. Envoyez-moi les deux CSV et je ferai la fusion.
