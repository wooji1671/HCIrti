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
- Game content is **data, not JSX**: edit `src/content/*.ts`. `SCENARIO` in `story.ts` mirrors the Figma "Flow → 시나리오" frames one screen per entry (`advance`: `next` | `auto` | `choice` | `loading`). Screen ids, question ids and choice ids are persisted (localStorage + DB) — never rename them, add new ones.
- `/play` is a single route that renders `SCENARIO[currentSceneId]`; transitions (cross-fade, fade to black, auto-advance) live in `src/app/play/page.tsx` and `SceneBackground.tsx`.
- Every choice tags one or two poles (`T/P`, `S/Q`, `V/I`, `X/N`). Each axis must receive an odd number of votes so ties cannot occur; `scoring.test.ts` enforces this.
- The game is English-only; copy comes verbatim from the Figma frames. Do not add translations.
- Supabase is optional. Everything in `src/lib/sync.ts` must be a safe no-op when `isSupabaseConfigured` is false.
- Schema changes go in a new file under `supabase/migrations/` (never edit an applied migration). Keep RLS: players only touch their own rows; aggregates go through `security definer` functions.
- Pixel art: use `image-rendering: pixelated` (`.pixel` class); never scale sprites by non-integer factors if avoidable.
- Design tokens are CSS variables in `src/app/globals.css`; reference them via Tailwind utilities (`bg-lavender`, `text-purple`, `pixel-border`).
- Do not put secrets in the repo. `.env.local` is git-ignored; `.env.example` lists the public vars.
