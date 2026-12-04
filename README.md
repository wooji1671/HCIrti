# HCIrti — What's your HCI researcher type?

A story-driven, choose-your-path quiz for **CHI 2027**. Players walk through a day
in the life of an HCI researcher, make ten choices, and receive one of sixteen
**HCIrti** types (e.g. `TSVX · Tech Integrator`) plus their complementary type,
to help them understand themselves and the people they meet at the conference.

Design & storyline: [Figma — HCIrti 디자인](https://www.figma.com/design/TASJFCTDYKl0CK7vQjTTmH/HCIrti-%EB%94%94%EC%9E%90%EC%9D%B8).
See [docs/FIGMA_MAP.md](docs/FIGMA_MAP.md) for which Figma node backs which screen.

## Stack

| Layer      | Choice                                                | Why                                                                        |
| ---------- | ----------------------------------------------------- | -------------------------------------------------------------------------- |
| App        | Next.js 16 (App Router) + React 19 + TypeScript       | Mobile web + installable PWA: attendees open a QR code, no app store needed |
| Styling    | Tailwind CSS 4, pixel-art tokens in `globals.css`     | Matches the Figma pixel-art / pastel design                                |
| State      | zustand (persisted to `localStorage`)                 | Progress survives refreshes even without a server                          |
| Server     | Supabase (Postgres + anonymous auth + RLS)            | Saves progress & results per player; aggregate "CHI 2027 stats"            |
| Tests      | Vitest + Testing Library                              | Scoring engine and storyline integrity are unit-tested                     |
| Deploy     | Vercel (recommended) + Supabase cloud                 | Zero-ops hosting for a conference-week audience                            |

The game is **fully playable without a server**: when the Supabase env vars are
empty everything stays in the browser. Adding the env vars turns on saving and stats.

## Getting started

```bash
pnpm install
cp .env.example .env.local   # optional: fill in Supabase keys
pnpm dev                     # http://localhost:3000
```

Other scripts:

```bash
pnpm test          # unit tests (vitest)
pnpm typecheck     # tsc --noEmit
pnpm lint          # eslint
pnpm format        # prettier
pnpm build         # production build
```

## Server setup (Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the migrations in order (SQL Editor → paste each file → Run):
   `20261125000000_init.sql`, `20261127000000_accounts.sql`,
   `20261127000100_accounts_search_path.sql`, `20261128000000_results.sql`
   (every file under `supabase/migrations/`, in order).
3. Put the Project URL and the publishable key (`sb_publishable_…`) into
   `.env.local` / Vercel env vars. Never use the `sb_secret_…` key in the app.

### Accounts (frame 0)

There is no e-mail sign-up. **Name + password is the player's account**: the
same pair resumes the same progress from any device, a different password under
the same name is a different player. `login(name, password)` (a security-definer
RPC) finds or creates the row in `accounts`, with the password hashed by
pgcrypto/bcrypt, and returns a bearer `token`; `save_progress(token, …)` writes
the current screen and answers. Clients never read or write the table directly
(row level security, no policies).

## Deployment (Vercel)

The repo is connected to Vercel (project `hcirti`).

- Production: `main` → the project's production domain (Vercel → Settings → Domains)
- Preview: every push to any other branch gets its own URL
  (`hcirti-git-<branch>-….vercel.app`), listed under **Deployments** in the
  Vercel dashboard and on the commit's checks on GitHub.
- Environment variables (Config): `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Vercel scopes variables per
  environment (Settings → Environments → Production / Preview / Development),
  so set them in **each** environment; a build without them runs the game in
  offline mode (progress stays on the device). Variables apply to builds
  started after they were saved. `NEXT_PUBLIC_SITE_URL` is optional on
  Vercel: it defaults to the deployment URL.

## Project layout

```
src/
  app/                 routes: / (start, account) → /play (frames 0 … 12-2, loading) → /result → /card …
  components/          Stage (402×874 frame scaled to the phone), Scene (wide background + sprites), pixel-ui
  content/             story.ts (SCENARIO), layout.ts (Figma geometry), axes.ts, types.ts
  lib/sync.ts          login() / saveProgress() RPC calls (no-op without env)
  lib/supabase/        browser client, RPC row types
  store/game.ts        zustand store (persisted)
supabase/migrations/   SQL schema (init + accounts)
public/scenes, sprites, ui   art from Figma (scripts/assets/build-scenes.py)
public/explain/        the four pictures of the result explanation, from Figma (scripts/assets/build-explain.py)
public/icons/          the app's logo (app-logo.png) and the home-screen icons made from it; the tab and iOS icons
                       are src/app/favicon.ico, icon.png and apple-icon.png (scripts/assets/build-icons.py)
public/data/chi-submissions.json   titles, kinds, authors and DOIs of one CHI programme: searched for "my CHI’27 submission"
                       on /card, and where a card's title gets its link to the ACM Digital Library
                       (scripts/data/build-submissions.mjs; see "Programme data" below)
docs/                  ARCHITECTURE.md, FIGMA_MAP.md
```

## Programme data

The card settings look the player's submission up in the CHI conference
programme while its title is typed, and on the back of a card a title that is
in the programme is a link to the submission in the ACM Digital Library. The
list both use,
`public/data/chi-submissions.json`, is made from the programme feed of the CHI
Digital Experience Competition (<https://chidigitalexperience.org/data/>):

```bash
node scripts/data/build-submissions.mjs            # CHI 2026, the demo until the 2027 programme is out
node scripts/data/build-submissions.mjs chi2027    # from April 2027
```

Programme data © ACM CHI 2027, licensed under CC BY-NC-SA 4.0
(<https://creativecommons.org/licenses/by-nc-sa/4.0/>). The file in `public/data/`
is a derivative of that data and is under the same licence, which is separate
from this repository's code. The game shows the credit under the search's
suggestions.

## Roadmap

Frames are built in order from the Figma Flow page. Done: 0 … 15-Result and 16-card setting (all 11 questions, loading, result, card form).
Next: the shareable card image itself (frame "명함 이미지"); see `docs/HANDOVER.md`.

Scoring follows the Figma Flow page → "채점 로직" section: 1 vote per pole per
choice, with 2-2, 4-2 and 6-2 counting double so every axis has 5 votes and
ties are impossible (`src/lib/scoring.ts`, exhaustively tested).
