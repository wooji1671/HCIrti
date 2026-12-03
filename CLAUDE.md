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
- The start and play screens come from the Figma "Flow → 시나리오_게임플레이" section (wide backgrounds in "배경"); loading, result and card pages from "시나리오_게임결과". All of it exists in code: `/` , `/play` (0 … 12-2), loading, `/result`, `/result/explain`, `/card`, `/card/mine`, `/scan`, `/cards`, `/c`. Do not add screens unless asked.
- Game content is **data, not JSX**: `SCENARIO` in `src/content/story.ts` has one entry per frame (`advance`: `next` | `auto` | `choice`; `background` = wide image + x, `sprites`, bubbles, caption; `enter`/`exit: "fade"` for the dip of the "(transition)" frames); `src/content/layout.ts` holds the Figma geometry (402×874 frame coordinates). Question ids and choice ids are persisted (localStorage + DB) — never rename them. Screen ids are the frame names; a saved one is validated against the answers (`resumeScreenId`).
- Bubbles pop in (`.pop-in`, origin at the tail) and pills rise in staggered (`.rise-in`); bubbles are keyed by content so one carried to the next screen does not animate again.
- Every screen renders inside `<Stage>` (the 402×874 frame scaled uniformly) with absolute Figma coordinates via `<At>`; never use viewport units inside the stage, and never move or re-anchor elements per screen size. The play screens use `<Stage bleed>`: the frame fills the screen's height and the wide background / overhanging sprites show beside it on squatter phones (HANDOVER §5).
- **Screens of any size (HANDOVER §7).** A stage is one of three fits: the default one screen (start, loading: the whole frame, never scrolls), `fit="page"` (result, explanation, card pages, collection: as wide as the phone, the page scrolls) and `bleed` (play). The scale is CSS (`.stage` in `globals.css`), computed from the numbers `src/lib/viewport.ts` keeps on `<html>` (`--vw`, `--vh`, safe-area insets). Never size or centre anything from `window.innerWidth` / `innerHeight` or `vh` / `dvh`: they change with pinch-zoom and the on-screen keyboard, differently per browser, which is what broke the layout on phones before. After any layout change run `node scripts/e2e/devices.cjs` (16 devices × every page, keyboard, zoom).
- Only START enters `/play` (it preloads and decodes the art first); a reload during play returns to the start screen (`src/lib/session.ts`). Test scripts open a screen with `/play?hold=1` or `?direct=1`.
- Background music: `<Music>` in the root layout plays one loop per part of the game (`src/content/music.ts`); the three files are loudness-matched by `scripts/assets/build-audio.sh`, keep new tracks at the same level.
- Accounts: name + password → `login()` RPC → bearer token; see `supabase/migrations/20261127000000_accounts.sql`. No Supabase Auth, no e-mail.
- The card settings (`/card`) ask for two answers, "get to know me": one of the 12 HCI research questions (`RESEARCH_PROMPTS` in `src/content/card.ts`) and one of the 8 icebreakers (`ICEBREAKER_PROMPTS`), plus an optional third from either list (`SLOT_KINDS`), and a paper title (HANDOVER §8, §10). Prompt ids are persisted like question ids — never rename them. A published card lists its two or three answers in the order of the screen. There was a "2 truths and a lie" version for a day: older saves, cards and links are still read, without the made-up answer.
- The card has two sides (`<FlipCard>`, HANDOVER §9): `<MyCard>` in front, the answers and the paper title on `<CardBack>`; a card with neither does not flip. The turn and the "tries to turn" hint are CSS (`.flip` in `globals.css`): one plane rotating edge-on and the faces swapping, no `preserve-3d` / `backface-visibility`. Both faces are exported as images, so they use plain CSS and the hidden one is `opacity: 0` on its wrapper, never `visibility: hidden`. After a change run `node scripts/e2e/card-flip.cjs`.
- One button asks for attention: the result's "Create Shareable Card", until the card exists (`attention` on the page's `PixelButton`; `.cta-wiggle`, `.cta-shine`, `.cta-sparkle` in `globals.css`, HANDOVER §11). Keep it the only one, and still under `prefers-reduced-motion`.
- Every choice tags one or two poles (`T/P`, `S/Q`, `V/I`, `X/N`). Questions 2-2, 4-2 and 6-2 count double (`QUESTION_WEIGHTS` in `src/lib/scoring.ts`) so every axis gets 5 votes; the exhaustive test in `scoring.test.ts` proves no tie is possible. The rules are also written up in the Figma Flow page → "채점 로직" section; keep both in sync.
- The game is English-only; copy comes verbatim from the Figma frames. Do not add translations.
- Supabase is optional. Everything in `src/lib/sync.ts` must be a safe no-op when `isSupabaseConfigured` is false.
- Schema changes go in a new file under `supabase/migrations/` (never edit an applied migration). Keep RLS: players only touch their own rows; aggregates go through `security definer` functions.
- Pixel art: use `image-rendering: pixelated` (`.pixel` class); never scale sprites by non-integer factors if avoidable.
- Design tokens are CSS variables in `src/app/globals.css`; reference them via Tailwind utilities (`bg-lavender`, `text-purple`, `pixel-chip`). Screens 15 and 16 are tinted per type with `ACCENTS` in `src/content/palette.ts` (flat pixel art recoloured through `<Tinted>`).
- Do not put secrets in the repo. `.env.local` is git-ignored; `.env.example` lists the public vars.
