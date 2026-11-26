# HCIrti — guidance for AI coding agents

## What this is
A mobile-first web game for CHI 2027 attendees. Ten story choices → one of 16 HCI
researcher types ("HCIrti", 4 axes × 2 poles). Design and storyline live in Figma
(file key `TASJFCTDYKl0CK7vQjTTmH`); `docs/FIGMA_MAP.md` maps screens to node ids.

## Commands
- `pnpm dev` / `pnpm build`
- `pnpm test` (vitest), `pnpm typecheck`, `pnpm lint`, `pnpm format`
- Run `pnpm typecheck && pnpm lint && pnpm test` before committing.

## Conventions
- Next.js 16 App Router with `cacheComponents` on. Read `node_modules/next/dist/docs/` before using an API you are unsure about; `middleware.ts` is now `proxy.ts`.
- Frames are built **in order, a few at a time**, from the Figma "Flow → 시나리오" page. Frames 0 … 13-2 exist in code right now (loading and result are next); do not add later frames unless asked.
- Game content is **data, not JSX**: `SCENARIO` in `src/content/story.ts` has one entry per frame (`advance`: `next` | `auto` | `choice`; `enter`/`exit: "fade"` for the fadein/fadeout frames, bare `(transition)` frames are `auto` beats that cross-fade); `src/content/layout.ts` holds the Figma geometry (402×874 frame coordinates). Screen ids, question ids and choice ids are persisted (localStorage + DB) — never rename them, add new ones.
- Bubbles pop in (`.pop-in`, origin at the tail) and pills rise in staggered (`.rise-in`); bubbles are keyed by content so one carried to the next screen does not animate again.
- Every screen renders inside `<Stage>` (the 402×874 frame scaled uniformly to the phone) with absolute Figma coordinates via `<At>`; keep it responsive by never using viewport units inside the stage.
- Accounts: name + password → `login()` RPC → bearer token; see `supabase/migrations/20261127000000_accounts.sql`. No Supabase Auth, no e-mail.
- Every choice tags one or two poles (`T/P`, `S/Q`, `V/I`, `X/N`). Once all 11 questions exist, each axis must receive an odd number of votes so ties cannot occur.
- The game is English-only; copy comes verbatim from the Figma frames. Do not add translations.
- Supabase is optional. Everything in `src/lib/sync.ts` must be a safe no-op when `isSupabaseConfigured` is false.
- Schema changes go in a new file under `supabase/migrations/` (never edit an applied migration). Keep RLS: players only touch their own rows; aggregates go through `security definer` functions.
- Pixel art: use `image-rendering: pixelated` (`.pixel` class); never scale sprites by non-integer factors if avoidable.
- Design tokens are CSS variables in `src/app/globals.css`; reference them via Tailwind utilities (`bg-lavender`, `text-purple`, `pixel-border`).
- Do not put secrets in the repo. `.env.local` is git-ignored; `.env.example` lists the public vars.
