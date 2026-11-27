# Handover — HCIrti (for the next agent)

Written 2026-11-27 at commit `c33def7` on branch `claude/focused-brown-nnkqft`.
Read `CLAUDE.md`, `docs/FIGMA_MAP.md` and this file before touching anything.

## 1. Where things stand

Everything from frame 0 to frame 16 is built, tested and pushed:

| Route     | Figma frames                         | Status |
| --------- | ------------------------------------ | ------ |
| `/`       | 0 (account: name + password → START) | done   |
| `/play`   | 1 … 13-2 (11 questions) + 14 loading | done   |
| `/result` | 15-Result (402×1801)                 | done, 1:1 with the frame |
| `/card`   | 16-card setting (402×1131)           | done   |

**Next job (the owner said so explicitly): the shareable card image itself.**
See §4.

## 2. Things that are easy to get wrong

- **Figma is the source of truth and it changes under you.** The owner edits
  frames between sessions. Always re-read the frame (`get_metadata` on the
  frame id, parse the XML with Python; `get_design_context` on single text
  nodes for font/colour) before matching a layout, and compare 1:1 with
  `scripts/e2e/*-1to1.cjs` overlaid on a frame screenshot. Twice we shipped a
  layout from a stale read.
- **Scene crops**: some frames scale/offset their background image inside the
  frame; the game draws scenes at 100 %, so those scenes are pre-composed with
  the crop (see "Scene fills" in `docs/FIGMA_MAP.md`). Compare against the
  frame render from `download_assets` before shipping a new scene.
- **Copy is verbatim and English only.** Labels like "Solution",
  "Who Do You Talk To? - in/outside of HCI" came from the frame, not from us.
- **Avatars**: `public/avatars/<code>.png` are cut out of the sheet
  (`88:18101`). They are all drawn at one scale per slot
  (`RESULT.avatarScale`, `CARD.avatarScale`) with **smooth** scaling
  (`.smooth` class) — nearest-neighbour distorts them. Do not re-cut them
  unless the sheet changes; if you must, strip label fragments/specks
  (see commit 27c1c50) and update `AVATAR_SIZES` in `src/content/types.ts`
  (a test checks they match the PNGs).
- **Per-type colours** live in `src/content/palette.ts` (`soft` = label pill
  colour from the sheet, `deep` derived, `pale` page tint). Flat pixel art
  (button, stat card, 352px pill) is recoloured with `<Tinted>` (CSS mask) —
  there is one PNG per shape, not per colour.
- **Scoring**: 2-2, 4-2, 6-2 count double → 5 votes per axis, no ties
  (`scoring.test.ts` checks all 65,536 combinations). Documented in Figma
  Flow → "채점 로직" (section `84:150`, which we created). Keep both in sync.
- **Transitions**: `enter`/`exit: "fade"` = dip to black; bare `auto` beats
  cross-fade; `wash` (10-0 and 12-0 transition frames) floods the screen with
  opaque Figma lavender in 0.2 s, holds while the scene swaps underneath,
  then clears, about 1 s in all (the owner wants it fully purple and quick).
  10-2 → 11-1 is a plain cross-fade. Removed screen ids go in
  `RETIRED_SCREENS` so old saves resume instead of restarting.
- **Result screen feedback** (share / coming soon) swaps the button's own
  label for 1.6 s; never print text or URLs elsewhere on the page. The shared
  link is `NEXT_PUBLIC_SITE_URL` or the page origin; set
  `NEXT_PUBLIC_SITE_URL=https://hcirti.vercel.app` on Vercel Production at
  launch. Axis bars fill from the centre toward the winning pole. The
  description's longest line ends exactly at x382, the right pole labels'
  edge (`EndsAt` measures and slides the ragged-right block; justifying it
  made ugly word gaps), and the character and the description are both
  vertically centred on `RESULT.introCenterY` (272). The complement character
  and its code form one group (`ComplementPair`, `RESULT.complement`): Figma
  scale 0.69 capped by the 145×154 slot, centred on the description, never
  above y975 (just under the title). Pole names share the bar's 30 px line. Avatars are
  capped in width (`RESULT.avatarMaxW`) so wide characters keep a gap to the
  text column.
- **Back button**: each answer pushes one `/play` history entry *inside the
  tap* (`choose()` in `src/app/play/page.tsx`). Never push history from a
  `popstate` handler or on mount: Chrome and Safari skip entries added without
  a user tap, which broke repeated Back presses on phones (Playwright's
  `goBack` does not apply that rule, so tests can't catch it). Each Back pops
  one entry and goes to the question before the current screen, answer
  highlighted. When the result page shows, it moves the local scene to 13-2,
  so Back from `/result` lands on the last question. Next 16 swaps pages
  before `popstate` reaches a page's own listener, so don't rely on one there.
  Test: `scripts/e2e/back-button.cjs` (also checks re-answered questions reach
  the result and the server).
- **Route guards wait for store hydration** (`useHydrated()` in
  `src/store/game.ts`). Without it a reload of `/play` bounced to `/`.
- **Supabase**: no Auth; `login(name, password)` RPC returns a bearer token.
  All four migrations are applied on the owner's project. New schema goes in
  a new migration file; the owner runs it by hand in the SQL editor — tell
  them exactly which file. `get_type_stats` feeds the result stats;
  `save_result` writes `accounts.type_code`.
- **Vercel**: preview deploys from this branch at
  `https://hcirti-git-claude-focused-brown-nnkqft-eunchae-s-projects.vercel.app`
  (env vars are per-environment; Preview has them). `main` is still the empty
  README — merging to `main` = production launch, only when the owner asks.
- **Git**: commit on `claude/focused-brown-nnkqft`, push there; identity
  `wooji1671 <wooji1671@users.noreply.github.com>`. Run
  `pnpm typecheck && pnpm lint && pnpm test` first. Never put a model name in
  commits or code.
- **Figma MCP**: call `create_session` once per task; `get_metadata` of a
  frame is 150–300 KB (save to file, parse with Python, skip the
  "Pixelated Rectangle" children). PNG exports fill the bounding box with the
  frame colour (#fef4ff or white) — key it out by flood fill from the border.
  Large `download_assets` at scale 2 for crisp pixel UI.
- **Cloud environment** "HCIrti" allows hosts: Supabase project,
  `www.figma.com`, the Vercel preview host, `hcirti.vercel.app`.

## 3. How to verify (what the owner expects to see)

The owner wants screenshots. `scripts/e2e/README.md` explains the scripts;
`screens16.cjs` produces `/result` and `/card` for all 16 types, and
`docs/screen15-*.png` / `docs/screen16-*.png` are contact sheets of them
(8 per sheet, built with PIL; regenerate when screens change). Send them
with the file tool, not just paths.

Test accounts on Supabase start with `Type `, `E2E `, `Flow `, `Chk `,
`Dbg `, `Fresh `, `(Name)` — delete before launch so stats start at 0.

## 4. Next: the shareable card (명함)

Figma Flow page → section **"명함"** (`93:230`):

- `93:214` **"명함 이미지"** — the card, 369×431, white:
  - name: Press Start 2P 24 `#1e1e1e` at (54, 29)
  - avatar slot (29, 92) 118×120 (image 53 = the character)
  - type code: Press Start 2P 24 `#785ce2` at (145, 92) — use the type's
    `accent.deep`
  - Korean type name "기술 이식가" Inter Bold 16 at (249, 98) — the game is
    English: use `TYPES[code].name` instead, and ask the owner if unsure
  - collaboration style: Silkscreen 16 `#1e1e1e` at (147, 134)
  - personality: Silkscreen 16 at (147, 164)
  - greeting ("Hi I'am Eunchae from DxD lab / nice to meet you!!"):
    Silkscreen 16, 170 wide, at (39, 239)
  - "email:" Silkscreen 16 at (44, 349) + the contact in an italic serif
    (Noto Serif Tamil Slanted in Figma; pick something available) at (109, 349)
  - The frame may have changed since — re-read it.
- `93:231` is the old Korean version of frame 16 (ignore, already built).
- `.env.example` mentions `NEXT_PUBLIC_SITE_URL` for a QR code on the card;
  not used yet — optional.

Data is already collected: `useGame().card` =
`{ name, contact, about, personality: [one], collaboration: [one] }`, kept in
localStorage only. The "create my card" button on `/card` currently shows
"Your card is coming soon!" (`src/app/card/page.tsx`).

Suggested shape (not decided with the owner — propose, then build):
1. Route `/card/preview` (or a step on `/card`) rendering the card with the
   same `<Stage>`/`<At>` pattern, type-tinted.
2. Export to PNG: draw to a `<canvas>` (fonts are next/font — wait for
   `document.fonts.ready`), or use `html-to-image`; then Web Share API with a
   file where supported, else download. Pixel art must stay crisp in the
   export (draw the avatar at an integer multiple).
3. Persist the card on the server: new migration adding e.g.
   `accounts.card jsonb` + `save_card(p_token, p_card)` RPC in
   `src/lib/sync.ts` (no-op offline).
4. "Result Explanation" button on `/result` has no frame yet — leave as
   "Coming soon!" until a frame exists.

## 5. Open questions for the owner

- Purple highlight phrases in the type descriptions exist only for TSVX
  (`highlights` in `src/content/types.ts`); the other 15 need marking in the
  Figma 캐릭터 section.
- Whether the complement code under the complementary avatar should be the
  player's colour (currently the complement's).
- Card: English type name vs the Korean one in the mock; QR code yes/no;
  where the card is saved (server or device only).
