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

1. Create a project at [supabase.com](https://supabase.com) (or run `pnpm db:start` for a local stack; needs Docker).
2. **Authentication → Providers → Anonymous sign-ins: enable.** Players are never asked to register.
3. Apply the schema: `supabase link --project-ref <ref>` then `pnpm db:push`
   (or paste `supabase/migrations/20261125000000_init.sql` into the SQL editor).
4. Put the **Project URL** (Project Settings → Data API) and the **publishable key**
   (Project Settings → API Keys, `sb_publishable_…`) into `.env.local` / Vercel env vars.
   The publishable key replaces the legacy anon key; never use the `sb_secret_…` key in the app.
5. (Optional) `pnpm db:types` to generate `database.generated.ts` and replace the hand-written row types.

Schema summary (see the migration for details):

- `profiles` — one per anonymous auth user: display name, optional email / affiliation / LinkedIn for the card.
- `game_sessions` — a play-through: current scene, answers `{sceneId: choiceId}`, status.
- `results` — final type code, pole counts, chosen trait words, card message.
- `get_type_stats()` — RPC returning the type distribution (latest result per player), used for "CHI 2027 HCIrti Stats".

All tables use row level security; a player can only read/write their own rows.

## Deployment (Vercel)

The repo is connected to Vercel (project `hcirti`).

- Production: `main` → https://hcirti.vercel.app
- Preview: every push to any other branch gets its own URL
  (`hcirti-git-<branch>-….vercel.app`), listed under **Deployments** in the
  Vercel dashboard and on the commit's checks on GitHub.
- Environment variables (Config, all environments): `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. `NEXT_PUBLIC_SITE_URL` is optional on
  Vercel: it defaults to the deployment URL.

## Project layout

```
src/
  app/                 routes: / (start) → /play (scenario, 38 screens) → /result → /card
  components/          PhoneFrame, SceneBackground, SpeechBubble, Caption, ChoiceList, LoadingScreen, AxisBar, PixelButton
  content/             the game's data: axes.ts, story.ts (SCENARIO), types.ts, traits.ts  ← edit the story here
  lib/scoring.ts       answers → type code, axis ratios, complementary type
  lib/sync.ts          localStorage ⇄ Supabase persistence (no-op without env)
  lib/supabase/        browser & server clients, row types
  store/game.ts        zustand store (persisted)
supabase/migrations/   SQL schema
public/scenes, avatars      art exported from Figma; icons/ still empty
docs/                  ARCHITECTURE.md, FIGMA_MAP.md
```

## Roadmap

- [x] Export backgrounds, character sprites and the 16 type avatars from Figma into `public/`
- [ ] Shareable card (Figma `32:53827`) with QR code → public result page `/r/[id]`
- [ ] PWA icons + offline caching
- [ ] Decide: web-only vs. wrapping with Capacitor for app stores (the codebase supports both)
