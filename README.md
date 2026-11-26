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
   `20261127000100_accounts_search_path.sql` (every file under `supabase/migrations/`).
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

- Production: `main` → https://hcirti.vercel.app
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
  app/                 routes: / (frame 0, account) → /play (frames 1 … 2-2)
  components/          Stage (402×874 frame scaled to the phone), SceneBackground, pixel-ui
  content/             story.ts (SCENARIO), layout.ts (Figma geometry), axes.ts, types.ts
  lib/sync.ts          login() / saveProgress() RPC calls (no-op without env)
  lib/supabase/        browser client, RPC row types
  store/game.ts        zustand store (persisted)
supabase/migrations/   SQL schema (init + accounts)
public/scenes, ui      art exported from Figma for the built frames
docs/                  ARCHITECTURE.md, FIGMA_MAP.md
```

## Roadmap

Frames are built in order from the Figma Flow page. Done: 0, 1, 2-1, 2-2.
Next: 3-0 … 13-Result, loading, shareable card.

Frame 1 → 2-1 plays a walk-off exit (`exit: "walk-right"` in `story.ts`). The
sprite and the character-less background are placeholders cut from the frame
art; replace them with a real walk cycle (2–4 frames, same size and foot
anchor) and a clean background from Figma when available.
