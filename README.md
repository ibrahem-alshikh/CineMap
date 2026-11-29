
# <img src="./public/favicon.svg" width="25" alt="favicon">  CineMap

Discover movies and TV shows through an **interactive graph**. Search one title and a map of similar movies *and* series grows around it. Double-click any node to expand it further.

**Course:** CPIT-405 Web Applications · [**Live demo:**](https://ibrahem-alshikh.github.io/CineMap/)

## Features

- **Interactive map** (react-force-graph-2d): rounded poster cards, zoom, pan, drag, click for details, double-click to expand; non-selected cards fade to 50%
- **Affinity Engine**: five similarity lenses (Smart mix, Story, Genre, Cast, Crew) that score titles from independent evidence (keywords, recommendations, genres, shared people) with a triangulation bonus, franchise damping and movie/TV balance; every card explains *why* it is connected
- **Genre Compass** layout: titles drift to their genre zone (Drama & Romance, Action & Adventure, Comedy & Family, Dark & Thrilling); hybrids land in between
- **Actor pages** (`/person/:id`): biography, awards & nominations (Wikidata), known-for, genre fingerprint, filmography filters. Search an actor on the map and every credit appears on the Genre Compass
- **Rich details page**: videos, photo gallery with lightbox, posters, audience score + user reviews, key crew, recommendations
- Home: trending, upcoming releases (ticket cards), browse by category, and a "Spin the reel" random picker
- **Cross-media links**: a movie connects to similar TV shows (and the reverse) through shared genres
- **User controls**: results per expand (5–20), max nodes (50–100), type filter (All / Movies / TV)
- **Authentication**: email + password and Google sign-in (Firebase), persistent session
- **Protected routes**: `/watchlist` and `/profile`, with redirect back after login
- **Watchlist** saved per user in Firestore, live updates, tabs, sorting, undo on remove
- Home page with trending movies and shows, details pages with cast and trailer
- Arabic / English with automatic RTL, dark / light theme, responsive (bottom sheet on mobile)
- Loading skeletons, error states with retry, empty states, toast notifications, offline banner

## Tech stack

| Layer | Tech |
|---|---|
| Build | Vite 5 |
| UI | React 18, React Router 6, Tailwind CSS 3 |
| Graph | react-force-graph-2d |
| Data | TMDB API (axios) |
| Auth + DB | Firebase Auth, Firestore |
| i18n | react-i18next |

## Pages

| Route | What |
|---|---|
| `/` | Home: search, trending, upcoming, categories, *Spin the reel* |
| `/explore` | Search results + filters (genres, rating, years, sort) and browse mode |
| `/map` | The interactive map (Genre Compass, lenses) |
| `/movie/:id` `/tv/:id` | Details: videos, photos, reviews |
| `/person/:id` | Actor/director page |
| `/watchlist` `/profile` | Private pages (login required) |

Indecent titles are hidden everywhere: edit the word list in `src/utils/safety.js`.

## Installation

```bash
git clone https://github.com/ibrahem-alshikh/CineMap.git
cd cinemap
npm install
cp .env.example .env     # then fill in your keys
npm run dev
```

### Keys you need

1. **TMDB** – https://www.themoviedb.org/settings/api → copy the *API Key (v3)* into `VITE_TMDB_API_KEY`
2. **Firebase** – console.firebase.google.com
   - Authentication → enable **Email/Password** and **Google**
   - Firestore Database → create database
   - Project settings → Your apps → add a Web app → copy the six config values into the `VITE_FIREBASE_*` variables
   - Authentication → Settings → **Authorized domains**: add your Vercel domain after deploying
3. **Firestore rules**: paste the contents of `firestore.rules` in Firestore → Rules → Publish

## Deployment

### Option A: GitHub Pages (automatic)
1. Push the code to GitHub (branch `main`).
2. **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions → New repository secret**: add `VITE_TMDB_API_KEY` and the six `VITE_FIREBASE_*` values (same names as in `.env.example`).
4. In Firebase: **Authentication → Settings → Authorized domains** → add `<your-username>.github.io`.
5. The workflow in `.github/workflows/deploy.yml` builds and publishes on every push. Live URL: `https://<your-username>.github.io/CineMap/`.

### Option B: Vercel
Import the repo on vercel.com, add the same variables under *Environment Variables*, deploy. Add the Vercel domain to Firebase *Authorized domains*.

## Project structure

```
src/
├── api/tmdb.js              all TMDB calls (axios)
├── firebase/config.js
├── context/                 Auth, Watchlist, Graph, Theme, Language
├── hooks/                   useDebounce, useExpandNode (expansion logic)
├── utils/graph.js           builds and picks graph candidates
├── components/              layout, graph, movie, search, ui
├── pages/                   Home, Explore, details, auth, profile, watchlist
└── locales/                 en.json, ar.json
```

## How the map works

1. Search → first matching movie/show becomes the gold root node
2. Three TMDB calls run in parallel: `similar`, `recommendations`, and `discover` on the other media type with the same genres
3. Results are merged, de-duplicated and balanced between movies and shows, then limited by the user's setting
4. Every expansion result is cached per node, so re-expanding or resetting costs no extra API calls

## Team
Supervised by >> **Dr. Reda bin Mohammed Khalifa**
| Member | GitHub | Role |
|---|---|---|
| Ibrahem Alshikh | [@ibrahem-alshikh](https://github.com/ibrahem-alshikh) | Project Lead, Interactive Graph & Affinity Engine |
| Faisal Aljuaid | [@FaisalAljuaid](https://github.com/FaisalAljuaid) | UI/UX Design, Pages, Localization (i18n) & Responsive Layout |
| Ahmed  Alsefari | [@Ahmed-Alsefari](https://github.com/Ahmed-Alsefari) | Backend Integration (TMDB API, Firebase Auth & Firestore) |


See `CODE_GUIDE_AR.md` for a short explanation of every folder and file.
