# Universe Explorer: an unofficial guide to Marvel on screen

A visual, story-driven knowledge platform for Marvel **films and series**: the MCU, Fox's X-Men and Fantastic Four films, Sony's Spider-Man films, Spider-Verse, the Netflix series, *X-Men '97* and the *Blade* film. It shows characters, stories, timelines, objects, teams, events and how they connect, keeping each continuity separate except where a film shows a crossover.

> **Not affiliated with Marvel, Disney, Sony or 20th Century Studios.** This is a non-commercial fan project. Summaries are original. Artwork labelled “Illustration” is generated and is not an official image. The app uses no Marvel logos or branding.

---

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Quick start](#quick-start)
4. [Commands](#commands)
5. [Environment variables](#environment-variables)
6. [Database: SQLite, migrations, PostgreSQL](#database)
7. [Optional API: TMDB](#optional-apis)
8. [Content model and editorial rules](#content-model-and-editorial-rules)
9. [Updating content](#updating-content)
10. [Import, export and backup](#import-export-and-backup)
11. [Sources, links and images](#sources-links-and-images)
12. [REST API](#rest-api)
13. [Testing](#testing)
14. [Deployment](#deployment)
15. [Project structure](#project-structure)
16. [Known limitations](#known-limitations)

---

## Features

**Pages (all in the sidebar).** Home · Search · Learning Paths · Doomsday Preparation · Movies · TV Series · Watch Flow Chart · Episodes · Story Explorer · Cameos & Post-Credits · Characters · Teams & Factions · Organizations · Species · Relationships (interactive graph) · Universes · Timelines · Locations · Events & Battles · Objects & Infinity Stones · Technology & Science · Powers · Magic · Concepts · Fan Theories · Favorites & Progress · Settings · Content Coverage · Admin. There is also a Compare page, a detail page for every entry, and a 404 page.

**Every detail page** has *Quick view*, *Beginner*, *Deep dive*, *Story breakdown* (for titles that have one), *Connections*, *Sources* and *My notes* tabs, plus Save, “Revise later”, watch status, Share/copy link and Compare.

Highlights:

- **Story breakdowns:** chapter-by-chapter original summaries (what happens, why it matters, what changes, what it leads to). Infinity War has 10 chapters and Endgame 15.
- **Watch flow chart** (`/watch-flow`): every film and series on one chart, one lane per universe and one column per release year. One click or tap highlights a title's whole before/after chain and opens a panel with curated watch-first links (essential, recommended, optional, each with its reason), the titles further along the chain, total runtime, and the previous and next titles in release order and in-universe order. Filters apply instantly: universe, films or series, years, MCU phase, link types and importance, and "only titles with watch-before links". The selection and filters are kept in the URL, so a view can be shared. Phones get a list view with before/after shown on each title. Every film and series page links to it. The logic is in `src/lib/flow.js`.
- **Character journeys:** every recorded appearance, in release order or story order, with what the character does and what changes.
- **Infinity Stones dashboard:** a card per Stone with its possession chain, a side-by-side comparison table, and alternate-branch holdings labelled.
- **Ownership chains:** who held each object, when, where and how, with confidence levels.
- **Timelines:** release order; in-universe order (with approximate dates flagged); a multiverse view with one lane per continuity and the documented crossovers.
- **Relationship map:** a React Flow graph you can refocus, filtered by relation type (family, allies and enemies, teams, objects, variants), universe and depth.
- **Doomsday Preparation:** officially announced cast kept separate from reported cast, each with its source and date; essential and recommended viewing with runtimes; unresolved setups; concepts; fan theories (labelled); a revision list and a quiz.
- **Learning paths:** 13 paths, including complete MCU release order and story order (generated from the data), with progress tracking and runtime totals.
- **Spoiler control:** three levels (none / light / full). Content above your level is blurred until you click to reveal it.
- **Beginner mode:** pages open on the plain-language tab.
- **Search:** ranked by name, alias and summary, with direct answers for relationship questions (“who held the Tesseract”, “Tony Stark’s parents”).
- **Coverage dashboard:** sourcing and verification by type, missing chapters, thin character records, link status, and the research backlog.
- **Admin:** validation report, a pending-update review queue, a source and link manager, an entity editor (edit, verify, create), a connection editor, and TMDB sync.
- **PWA:** installable, with an offline page and cached pages you have already viewed. Responsive layout with a mobile bottom bar.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, Framer Motion, Lucide icons, React Flow (`@xyflow/react`), Zustand (UI state), TanStack Query (server state) |
| Backend | Node.js ≥ 22.13, Express 5, REST JSON API |
| Database | SQLite via Node’s built-in `node:sqlite` (no native build step), with an abstraction layer that also runs on PostgreSQL (`pg`) |
| Tests | Vitest + Supertest |

## Quick start

Requirements: **Node.js 22.13 or newer** (Node 24+ recommended). No other services or credentials are needed.

```bash
npm install
npm run setup     # creates data/marvel.sqlite, applies migrations, loads seed content
npm run dev       # API on http://localhost:3001, web app on http://localhost:5173
```

Open **http://localhost:5173**.

On Windows, if `node`/`npm` are not recognised, add Node to PATH for the session:
`$env:Path = "C:\Program Files\nodejs;" + $env:Path`

The server also creates and seeds the database on first start if it is empty, so `npm run dev` works without `setup`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | API (auto-restarts on change) and the Vite dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run build:pages` | Static GitHub Pages build into `dist/` (no server needed; set `PAGES_BASE=/<repo>/`) |
| `npm run media:export` | Saves runtime images (TMDB posters) to `content/media.json` for the static build |
| `npm start` | Serves the API **and** the built `dist/` on `PORT` (default 3001) |
| `npm run preview` | Build, then start |
| `npm test` | Runs the data-integrity, API and navigation tests |
| `npm run db:migrate` | Applies any new migration files |
| `npm run db:seed` | Reloads seed content; **keeps** favorites, notes and progress |
| `npm run db:reset` | Deletes the database and rebuilds it from the seed (**removes user data**) |
| `npm run db:export` | Writes every table to `data/export-YYYY-MM-DD.json` |
| `npm run db:import -- <file>` | Replaces the database contents with a JSON export |
| `npm run db:backup` | SQLite snapshot to `data/backups/` |
| `npm run sources:check` | Verifies unchecked external links (`--all` re-checks every link; `--slow` for rate-limited sites) |

## Environment variables

Copy `.env.example` to `.env`. **Every variable is optional.** `.env` is read only by the server, and no value is ever sent to the browser.

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:./data/marvel.sqlite` | SQLite file, or `postgres://…` |
| `PORT` | `3001` | API/server port (the Vite proxy uses the same value) |
| `ADMIN_TOKEN` | *(empty)* | If set, `/api/admin/*` requires header `x-admin-token`. **Set this before deploying.** |
| `TMDB_READ_TOKEN` / `TMDB_API_KEY` | *(empty)* | Optional TMDB posters and metadata |

## Database

### SQLite (default)

The app uses Node’s built-in `node:sqlite`, with no native compilation. Foreign keys are enforced and WAL mode is on. The file lives at `data/marvel.sqlite` and is git-ignored.

### Migrations

SQL files in `server/db/migrations/` (e.g. `001_core.sql`) run in filename order. Each is recorded in `schema_migrations` and runs once, inside a transaction. To change the schema, add a new file such as `002_add_x.sql`; never edit an applied migration. The SQL is deliberately portable: TEXT ids, INTEGER booleans, JSON stored as TEXT, `ON CONFLICT DO NOTHING`, and no `AUTOINCREMENT`.

### Moving to PostgreSQL

1. `npm install pg`
2. Set `DATABASE_URL=postgres://user:pass@host:5432/marvel`
3. `npm run db:migrate && npm run db:seed`, or import an export from SQLite with `npm run db:import -- data/export-….json`

The adapter (`server/db/index.js`) exposes one async API (`all`, `get`, `run`, `exec`, `transaction`) and rewrites `?` placeholders to `$1…$n` for PostgreSQL. Two SQLite-only features have fallbacks: `PRAGMA foreign_key_check` in validation is skipped on Postgres (its FKs are enforced on write), and `npm run db:backup` is SQLite-only (use `pg_dump`). The PostgreSQL path is written but has **not been tested against a live server** (see [Known limitations](#known-limitations)).

### Schema overview

A central `entities` table holds every entry: character, movie, series, episode, universe, object, technology, power, magic, species, location, organization, team, event, concept or theory. Each row has a `fact_status`, `confidence`, `verification_status`, `spoiler_level` and `continuity_id`. Per-type detail tables extend it: `characters`, `productions`, `seasons`, `episodes`, `objects`, `technologies`, `powers`, `spells`, `species`, `locations`, `organizations`, `events`, `concepts` and `theories`. Relationship data lives in `connections` (a typed graph edge with label, continuity, source and confidence), `appearances`, `memberships`, `ownership_history`, `story_chapters` with `chapter_entities`, `story_connections` (watch prerequisites), `timeline_entries`, `event_phases` and `cameos`. Editorial data is in `sources`, `entity_sources`, `media_assets`, `content_verification`, `pending_updates` and `research_backlog`. Local user data is in `user_favorites`, `user_notes`, `watch_progress`, `learning_progress`, `recently_viewed`, `revision_flags`, `search_history`, `quiz_attempts` and `user_settings`.

## Optional APIs

### TMDB (optional posters)

Set `TMDB_READ_TOKEN` or `TMDB_API_KEY`, then use **Admin → Integrations → Sync now**. The sync adds poster and backdrop URLs **with attribution** and queues any release-date differences in the review queue instead of changing them. Required notice: *This product uses the TMDB API but is not endorsed or certified by TMDB.* The notice appears in Settings and Admin.

## Content model and editorial rules

The app is built to avoid presenting guesses as facts:

- **Fact status** on every entry and many sub-records: `confirmed`, `announced`, `interpretation`, `theory`, `rumour`, `unresolved` or `unknown`. Each status has its own colored badge.
- **Confidence** (`high`/`medium`/`low`) on connections, appearances, ownership records and chapters. Lower-confidence links are drawn dashed in the graph.
- **Continuity separation.** Characters from different continuities are separate entries (for example `char-peter-parker-raimi` and `char-peter-parker-webb`, linked to the MCU Peter by `variant-of`). The validator flags any cross-continuity edge unless it is a crossover-type relation or has on-screen evidence: the character appears in a production of the other continuity, or the edge cites an on-screen source from one of them.
- **Doomsday cast.** Only names from official announcements are listed as *official*, with the date and event. The character listed for each actor comes from the actor’s previous role and is marked as an inference, because the March 2025 announcement listed only actor names. Trade-press reports are listed separately as *reported*. No character is described as appearing in the film unless it was officially announced.
- **Unreleased titles** are `announced` and show only officially announced details.
- **Fan theories** are entries of type `theory`, labelled `speculation`, `supported`, `unresolved` or `debunked`, with evidence for and against and a last-checked date.
- **Review before publishing.** Entities created in Admin start as `pending` and are hidden from lists, search and the home page until an editor changes their status. Rumors and corrections go to the pending-updates queue and are never applied automatically.
- **No comics-only facts.** Content covers screen adaptations only.
- **Original writing.** Summaries are written for this app. No scripts or long dialogue.

## Updating content

Seed content is plain JavaScript in `server/db/seed/data/`:

| File | Contents |
| --- | --- |
| `continuities.js` | Universes / continuities |
| `productions.js` | Films, series, seasons and episodes (helpers `M(...)` and `S(...)`) |
| `characters.js` | Characters and their appearances (helper `C(...)`, `ap: [[productionId, type, doing, changes?]]`) |
| `domains.js` | Species, locations, organizations and teams, memberships, technology, powers, magic |
| `objects.js` | Objects and ownership chains |
| `events.js` | Events, phases, timeline placement |
| `concepts.js` | Concepts, theories, cameos |
| `stories.js` | Story chapters and watch prerequisites |
| `learning.js` | Learning paths, quizzes, Doomsday cast, sources, research backlog, pending updates |
| `connections.js` | Hand-written relationship edges |

Then run `npm run db:seed`. The seed builder (`server/db/seed/index.js`) checks every reference. A typo in an id stops the seed with a list of broken references, and nothing is written. It also derives many edges automatically (species, variants, memberships, holders, creators, participants and more).

For edits at runtime, use **Admin → Edit content** (entries, verification, connections), **Sources & links**, and the **Review queue**. Runtime edits live in the database. Export them (`db:export`) if you want to keep them across a `db:reset`.

## Import, export and backup

- `npm run db:export` writes all content and user tables to `data/export-YYYY-MM-DD.json`.
- `npm run db:import -- data/export-YYYY-MM-DD.json` replaces **all** content and user data with the file’s contents, in one transaction. Back up first.
- `npm run db:backup` takes a consistent SQLite snapshot (`VACUUM INTO`) in `data/backups/`.

## Sources, links and images

**Sources.** Every entry has at least one source: the on-screen production it comes from (`screen:<id>`), plus generated reference links for productions (Wikipedia article, TMDB search page, Marvel.com page). Announcement sources (SDCC 2024, the March 2025 Doomsday livestream) are stored **without URLs** until someone verifies an exact page. No URL was invented.

**Link verification.** New URLs start as `unchecked`. A URL is shown as a clickable link **only** after `npm run sources:check` (or Admin → Sources → Check) records it as `ok`. The checker sends a HEAD request, falling back to GET, with a generic user agent and a 12-second timeout. Its statuses:

- `ok`: the page loads. Shown as a link.
- `broken`: 404/410. Hidden, and reported as an error in validation.
- `blocked`: the site refused the check, for example with a 403. Hidden.
- `unreachable`: rate-limited (429), server error or timeout. Hidden, and retried on the next run.

**Images.** No images are scraped or hotlinked. With no licensed image, every entry shows a **generated SVG illustration labelled “Illustration”**, which is clearly not a movie still. Licensed images can be added in Admin (attribution is **required**) or via TMDB sync (attributed). Each detail page’s Sources tab lists image attributions.

## REST API

All endpoints are under `/api`. JSON in and out.

| Method & path | Description |
| --- | --- |
| `GET /health`, `GET /meta` | Status, counts, types, continuities, whether TMDB is on |
| `GET /continuities` | Universes with counts |
| `GET /entities?type=&types=&continuity=&q=&kind=&sort=release\|chrono\|name&limit=&offset=` | List (excludes pending entries) |
| `GET /entities/:id` | Full record: entity, aliases, sources, connections, media, verification, type-specific `sections` |
| `GET /search?q=&types=&limit=&answer=0` | Ranked results plus a direct answer for relationship questions |
| `GET /home`, `/stories`, `/episodes`, `/cameos?kind=&resolution=&q=`, `/doomsday` | Page data |
| `GET /timeline?mode=release\|in-universe\|multiverse&continuity=` | Timelines |
| `GET /graph?focus=&depth=1\|2&relations=a,b&continuity=&limit=` | Graph nodes and edges |
| `GET /relations` | Relation types with counts |
| `GET /paths`, `/paths/:id`, `/quizzes?topic=` | Learning paths and quizzes |
| `GET /compare?ids=a,b,c`, `GET /random?type=` | Compare, Surprise me |
| `GET /coverage` | Coverage report |
| `GET /me`, `/me/state/:id`, `/me/settings` | Local user data |
| `PUT/DELETE /me/favorites/:id`, `/me/revision/:id` · `PUT /me/watch/:id` · `POST /me/notes/:id` · `DELETE /me/notes/:noteId` · `POST /me/viewed/:id` · `PUT /me/modules/:id` · `POST /me/quiz/:id` · `POST/DELETE /me/search-history` · `PUT /me/settings` | Update user data |
| `/admin/*` | `validation`, `sources`, `entities` (POST, PUT/DELETE `:id`, `pending`, `:id/verify`, `:id/sources`), `connections`, `chapters`, `ownership`, `media`, `pending` (+ `/:id/approved\|rejected`), `linkcheck`, `tmdb/sync`. Requires `x-admin-token` when `ADMIN_TOKEN` is set. |

## Testing

```bash
npm test
```

The tests use a fresh temporary database. There are 52 tests, covering:

- **Data integrity:** the seed builds with no broken references; no foreign-key violations; every entity has a summary and at least one source; no undocumented cross-continuity edges; no pre-verified or non-https URLs; Infinity War and Endgame have full breakdowns; all six Stones have ownership chains; Doomsday cast entries are official or reported and sourced; unreleased films are not marked confirmed; theories stay labelled; user data survives a reseed.
- **API:** every read route returns 200; 404 handling; continuity filters; search (including aliases) and direct answers; there is no AI endpoint; favorites, notes and quizzes; new entries stay hidden while pending; media requires attribution; `javascript:` URLs are rejected; rumors are queued, not published; the admin token is enforced.
- **Navigation:** at least 27 routed nav pages, valid icons, unique routes.

## Deployment

### GitHub Pages (static, no server)

`.github/workflows/pages.yml` tests and publishes a server-free copy of the site on every push to `main`. In the repository, set **Settings → Pages → Source** to **GitHub Actions**. The site appears at `https://<user>.github.io/<repo>/`.

How it works: `npm run build:pages` builds the content database from the seed, gzips it into `dist/data/content.sqlite.gz`, and builds the frontend with `VITE_STATIC=1`. In that mode `src/lib/api.js` does not call a server. `src/static/backend.js` opens the database in the browser with sql.js (SQLite compiled to WebAssembly) and runs the same route handlers as the server (`server/routes.js`), so search, the graph, timelines and every page work the same. `dist/404.html` is a copy of the app, so deep links such as `/e/mov-endgame` load.

Differences from the server version:

- **Personal data** (favorites, notes, progress, quiz results, settings) is stored in the visitor’s browser (`localStorage`) and is not shared between devices.
- **Admin is not available.** Edit content locally (`npm run dev`), then commit and push to publish.
- **Posters:** the build starts from the seed, so runtime images are included only if they are exported. After `npm run posters:sync`, run `npm run media:export` and commit `content/media.json`.
- GitHub Pages on a **private** repository needs a paid GitHub plan (Pro, Team or Enterprise). On a free plan the repository must be public.

To try the static build locally: `npm run preview:pages`, or set `PAGES_BASE=/<repo>/` first to match the GitHub path.

### Node server

The app is one Node process that serves both the API and the built frontend.

```bash
npm ci
npm run build
ADMIN_TOKEN=change-me PORT=3001 npm start
```

- Put it behind HTTPS (a reverse proxy such as Caddy or nginx, or a platform such as Render, Fly.io or Railway).
- SQLite needs a **persistent disk** for `data/`. On platforms with ephemeral disks, use PostgreSQL (`DATABASE_URL`).
- **Always set `ADMIN_TOKEN` in production.** Without it, the admin API is open to anyone who can reach the server.
- Keep secrets in the platform’s environment settings, never in the repo (`.env` is git-ignored).
- The service worker caches only the app shell, built assets and public API responses, never `/api/admin` or `/api/me`.

## Project structure

```
server/
  index.js            entry: env → migrate → seed if empty → listen (serves dist/ with --static)
  app.js              Express app factory: all routes, admin guard, error handler
  env.js              tiny .env loader
  db/index.js         SQLite/PostgreSQL adapter + migration runner
  db/cli.js           migrate | seed | reset | export | import | backup
  db/migrations/      001_core.sql
  db/seed/            seed builder (reference validation, derived edges) + data/
  repo/entities.js    read queries (lists, detail sections, graph, timelines, paths…)
  repo/user.js        favorites, notes, progress, settings
  repo/admin.js       coverage, validation, editing, review queue
  services/search.js  ranking + relationship-question answering
  services/linkcheck.js  external link verification
  services/tmdb.js    optional TMDB sync
src/
  main.jsx            router (pages are lazy-loaded)
  config/nav.js       single source of truth for navigation and list pages
  components/         layout, cards, illustration, sources, detail sections, quiz…
  pages/              one file per page
public/               manifest, service worker, offline page, icon
tests/                Vitest suites
```

## Known limitations

- **Coverage is partial, not complete.** About 430 entries and 840 connections. Story chapters exist for 12 titles. Episode guides exist only for *WandaVision* and *Loki*. Several Sony, legacy and animated titles are missing. The Coverage page and research backlog list the gaps.
- **Seed content is editorial, not independently verified.** It was written from the films and series and checked for consistency, but entries are marked `editorial` rather than `verified` until an editor checks each one against its sources. Items with known doubts are marked `needs-review` or given lower confidence (for example the on-screen “Earth-828” label, Uru references, how the Netflix series fit MCU continuity, the S.H.I.E.L.D. founding).
- **Upcoming titles change.** Release dates and Doomsday details are as of mid-December 2026. *Spider-Man: Brand New Day* (scheduled 31 July 2026) is still recorded as scheduled and flagged for review. Use the review queue to update it.
- **Marvel.com links are not shown.** marvel.com refuses automated requests (HTTP 403), so the checker cannot verify those 39 links and they stay hidden. Wikipedia and TMDB-search links are verified to load (169 links). A 200 response means the page exists, not that an editor has read it.
- **Announcement sources have no URLs** (SDCC 2024, the March 2025 livestream, trade-press reports) until an exact page is verified. This is on the research backlog.
- **Images** are generated illustrations unless you add licensed images or connect TMDB.
- **Single local profile.** Favorites, notes and progress belong to whoever runs the server. There are no user accounts.
- **PostgreSQL** support is implemented through the adapter but has not been tested against a live PostgreSQL server.
- **In-universe dates** for some recent MCU titles are approximate and labelled as such.
