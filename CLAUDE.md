# HCIrti — guidance for AI coding agents

## What this is
A mobile-first web game for CHI 2027 attendees. **Start with `docs/HANDOVER.md`** (state, pitfalls, next task). Ten story choices → one of 16 HCI
researcher types ("HCIrti", 4 axes × 2 poles). Design and storyline live in Figma
(file key `TASJFCTDYKl0CK7vQjTTmH`); `docs/FIGMA_MAP.md` maps screens to node ids.

## Commands
- `pnpm dev` / `pnpm build`
- `pnpm test` (vitest), `pnpm typecheck`, `pnpm lint`, `pnpm format`
- Run `pnpm typecheck && pnpm lint && pnpm test` before committing.

## Conventions
- Next.js 16 App Router with `cacheComponents` on. Read `node_modules/next/dist/docs/` before using an API you are unsure about; `middleware.ts` is now `proxy.ts`.
- Frames are built **in order, a few at a time**, from the Figma "Flow → 시나리오" page. The play screens also have a second look from "Flow → 시나리오_시안2" (`src/content/variants.ts`, see HANDOVER §5); keep both working when changing a play screen. Frames 0 … 15-Result, the result explanation (`/result/explain`), 16-card setting (`/card`), my card (`/card/mine`), QR scanner (`/scan`), card collection (`/cards`) and the public card (`/c`) exist in code. Do not add later screens unless asked.
- Game content is **data, not JSX**: `SCENARIO` in `src/content/story.ts` has one entry per frame (`advance`: `next` | `auto` | `choice`; `enter`/`exit: "fade"` for the fadein/fadeout frames, bare `(transition)` frames are `auto` beats that cross-fade); `src/content/layout.ts` holds the Figma geometry (402×874 frame coordinates). Screen ids, question ids and choice ids are persisted (localStorage + DB) — never rename them, add new ones.
- Bubbles pop in (`.pop-in`, origin at the tail) and pills rise in staggered (`.rise-in`); bubbles are keyed by content so one carried to the next screen does not animate again.
- Every screen renders inside `<Stage>` (the 402×874 frame scaled uniformly to the phone) with absolute Figma coordinates via `<At>`; keep it responsive by never using viewport units inside the stage. `/` and `/play` use `<Stage fill>`: on portrait phones the frame is full-width and the stage height follows the screen, so their content sits in `<Band>`s (top / bottom / scene) — see HANDOVER §5.
- Accounts: name + password → `login()` RPC → bearer token; see `supabase/migrations/20261127000000_accounts.sql`. No Supabase Auth, no e-mail.
- Every choice tags one or two poles (`T/P`, `S/Q`, `V/I`, `X/N`). Questions 2-2, 4-2 and 6-2 count double (`QUESTION_WEIGHTS` in `src/lib/scoring.ts`) so every axis gets 5 votes; the exhaustive test in `scoring.test.ts` proves no tie is possible. The rules are also written up in the Figma Flow page → "채점 로직" section; keep both in sync.
- The game is English-only; copy comes verbatim from the Figma frames. Do not add translations.
- Supabase is optional. Everything in `src/lib/sync.ts` must be a safe no-op when `isSupabaseConfigured` is false.
- Schema changes go in a new file under `supabase/migrations/` (never edit an applied migration). Keep RLS: players only touch their own rows; aggregates go through `security definer` functions.
- Pixel art: use `image-rendering: pixelated` (`.pixel` class); never scale sprites by non-integer factors if avoidable.
- Design tokens are CSS variables in `src/app/globals.css`; reference them via Tailwind utilities (`bg-lavender`, `text-purple`, `pixel-chip`). Screens 15 and 16 are tinted per type with `ACCENTS` in `src/content/palette.ts` (flat pixel art recoloured through `<Tinted>`).
- Do not put secrets in the repo. `.env.local` is git-ignored; `.env.example` lists the public vars.
