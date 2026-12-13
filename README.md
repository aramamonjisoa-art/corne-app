# Corne

**Corne** (working title, after the French word for dog-earing a page) is a reading-tracker app, designed mobile-first. It is a school project.

**Live demo:** [corne-demo.vercel.app](https://corne-demo.vercel.app/), a clickable version with a made-up library (no account needed, nothing is saved).

## Promise

Add a book in seconds, track your reading, rate it, and keep your data. A clean, ad-free alternative to Goodreads or StoryGraph that respects your data.

## Scope

### MVP
- Account (email and password, Google, Apple) with offline cache and sync
- Add books (search, ISBN scan), with works kept separate from editions
- Reading statuses: To start, Reading, Paused, Abandoned, Finished
- Lists: Interested, TBR (to be read), Wishlist
- Progress tracking through reading sessions, and re-reads
- Ratings from 0 to 5 in quarter-star steps, reviews with hidden spoiler passages
- Yearly reading goal
- CSV / JSON export and account deletion

### Later
- Advanced statistics
- Social features
- Recommendations and mood-based search
- Yearly reading recap

## Getting started

The app is built with [Expo](https://expo.dev) (React Native) and Expo Router. V1 is published as a web app installed on an iPhone; the same code can later become a native iOS app through EAS Build.

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your Supabase project (or skip this and run the demo: `EXPO_PUBLIC_DEMO=1 npx expo start --web --clear`).
3. Start the dev server: `npx expo start`
4. On the iPhone, install **Expo Go** from the App Store, then scan the QR code with the Camera app (phone and PC on the same Wi-Fi). Press `w` in the terminal to open the web version.

Useful commands: `npx tsc --noEmit` (type check), `npx expo export --platform web` (web build in `dist/`).

### Google Books API key (optional, recommended)

Book search and ISBN lookup use Google Books first, then Open Library. Without a key, Google's shared anonymous quota is often exhausted, so searches fall back to Open Library (fewer French books). To use your own free quota:

1. Open [Google Cloud Console](https://console.cloud.google.com/), create a project (e.g. "corne").
2. In **APIs & Services → Library**, enable **Books API**.
3. In **APIs & Services → Credentials**, click **Create credentials → API key**. Restrict it to the Books API.
4. In `.env`, uncomment `EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY=` and paste the key, then restart `npx expo start`.

### Testing on the iPhone

- **Expo Go** (native): everything works, including the ISBN scan with the camera.
- **Web app in Safari**: the camera only works over HTTPS, so the scan needs the deployed web app (or typing the ISBN). The local `http://` dev server is fine for everything else.
- **Password reset e-mail**: in Supabase, **Authentication → URL Configuration**, set the Site URL to the web app address so the link comes back to `/mot-de-passe`.

### Offline

- Every page you open online is kept on the device and shown again without network.
- Reading sessions and changes to a book (status, rating, review, favourite) made offline wait in a queue on the device and are sent as soon as the network is back (Settings shows what is waiting). Adding a book still needs the network, since it looks the book up.
- The installed web app (Safari → Share → Add to Home Screen) keeps the app itself through a service worker (`public/sw.js`), so it opens without network. `public/index.html` and `public/manifest.json` hold the home screen name and icon.

### Web app on Vercel

`vercel.json` builds the web app (`scripts/build-web.sh`, i.e. `npx expo export --platform web` → `dist/`), sends every page to `index.html` and keeps `sw.js` uncached so updates reach installed apps. Each push to `main` deploys to production. Add the Supabase variables (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) and, optionally, `EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY` in the Vercel project settings (Environment Variables), then redeploy.

### Portfolio demo (fake data)

A clickable demo of the same screens, with a made-up library and no backend: no Supabase, no Google Books, no real account. Any e-mail and password signs in, and changes last until the page is reloaded.

- Build it: `npm run build:demo` (output in `dist/`). `EXPO_PUBLIC_DEMO=1` makes `metro.config.js` swap `src/lib/{supabase,auth,books,lookup,goodreads}` for the in-memory versions in `src/demo/`, and `scripts/check-demo.js` stops the build if the Supabase address, key or a Google Books call ended up in the bundle.
- Run it locally: `EXPO_PUBLIC_DEMO=1 npx expo start --web --clear`.
- The fictional books, reviews and reading history are in `src/demo/data.ts`; dates are computed from today so the demo always looks current.
- Deploy it as a second Vercel project on this repository with the environment variable `EXPO_PUBLIC_DEMO=1`. `scripts/build-web.sh` (the Vercel build command) builds the demo when that variable is set, and the real app otherwise.

### Project structure

| Path | Contents |
| --- | --- |
| `src/app/` | Screens and navigation (Expo Router: one file per screen) |
| `src/app/(tabs)/` | The 4 tabs (home, library, stats, settings); the middle "+" opens `src/app/ajout/` |
| `src/app/ajout/` | Add a book: search, ISBN scan, typed by hand |
| `src/app/livre/`, `progression/`, `termine/`, `avis/` | Book page, progress + stopwatch, "finished" + rating, review |
| `src/app/connexion.tsx`, `mot-de-passe.tsx` | Sign in (e-mail + password), new password |
| `src/components/` | Shared components: screen frame, tab bar, covers, quarter stars, band, goal ring, pills and cards |
| `src/lib/books.ts` | Every Supabase read and write used by the screens |
| `src/lib/lookup.ts` | Google Books / Open Library search and ISBN lookup |
| `src/lib/offline.ts` | Device cache for reads, queue for offline writes, sync state |
| `src/lib/goodreads.ts` | Goodreads CSV import |
| `src/demo/` | Portfolio demo: fake data and in-memory stand-ins for the Supabase and book lookup modules |
| `src/theme/tokens.ts` | Design tokens: colours, fonts, spacing, shapes. Screens never hard-code these values |

### Backend (Supabase)

Data lives in a Supabase project (Postgres, with row level security so each account only sees its own rows).

- `supabase/migrations/`: the database schema, applied in order
- `src/lib/supabase.ts`: the app's Supabase client
- `src/lib/database.types.ts`: TypeScript types generated from the schema; regenerate after each migration
- `.env` (from `.env.example`, not committed): project URL and publishable key (safe to ship in the app; never add the secret key)

Data model: a **work** has **editions**; each read of an edition is a **reading** (re-reads are separate readings) holding the status, rating (0 to 20, i.e. quarter stars) and review; a reading is made of **reading sessions**. **Lists** (Interested, TBR, Wishlist, created automatically for each account) stay separate from statuses. **Series** group works, and **reading goals** store the yearly target.

## Documentation

| File | Contents |
| --- | --- |
| [docs/prompt-figma-corne.md](docs/prompt-figma-corne.md) | Prompt for the Figma mockup |
| [docs/prompt-lovable-corne.md](docs/prompt-lovable-corne.md) | Lovable project knowledge and prompts |
| [docs/prompt-tally-questionnaire.md](docs/prompt-tally-questionnaire.md) | User survey (Tally) |

Note: the documents in `docs/` are currently written in French.
