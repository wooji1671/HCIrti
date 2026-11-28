# Handover — HCIrti (for the next agent)

Written 2026-11-27 at commit `c33def7` on branch `claude/focused-brown-nnkqft`.
Read `CLAUDE.md`, `docs/FIGMA_MAP.md` and this file before touching anything.

## 1. Where things stand

Everything from frame 0 to frame 16 is built, tested and pushed:

| Route     | Figma frames                         | Status |
| --------- | ------------------------------------ | ------ |
| `/`       | 0 (account: name + password → START) | done   |
| `/play`   | 1 … 13-2 (11 questions) + 14 loading | done   |
| `/result` | 15-Result (402×2090)                 | done, 1:1 with the frame |
| `/card`   | 16-card setting (402×1131)           | done   |
| `/result/explain` | no frame (Result Explanation) | done: questions, pole tags per choice, the player's picks |

The shareable card is built (§4). Next work comes from the owner.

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
- **Result screen feedback** (share) swaps the button's own
  label for 1.6 s; never print text or URLs elsewhere on the page. The shared
  link is `NEXT_PUBLIC_SITE_URL` or the page origin; set
  `NEXT_PUBLIC_SITE_URL=https://hcirti.vercel.app` on Vercel Production at
  launch. Axis bars fill from the centre toward the winning pole. Since the
  2090-tall frame (2026-11-28) the description is Jersey 25 24px, left-aligned
  at x198 (190 wide), not slid to end at x382 any more (`EndsAt slide={false}`),
  and the character and the description are both vertically centred on
  `RESULT.introCenterY` (337). Axis questions are VT323 20px centred on the
  frame, 80px rows. The complement character
  and its code form one group (`ComplementPair`, `RESULT.complement`): Figma
  scale 0.69 capped by the 145×158 slot, centred on the description, never
  above y1175 (just under the title). Pole names share the bar's 30 px line. Avatars are
  capped in width (`RESULT.avatarMaxW`) so wide characters keep a gap to the
  text column. The stats line reads "at CHI’27" (frame copy).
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

## 4. Cards, QR codes and the collection (done)

Routes: `/card` (settings) → "create my card" → `/card/mine` (my card hub:
scan a friend's QR, my card collection, save image, edit my card) · `/scan`
(camera or photo) · `/cards` (collection) · `/c` (what a QR opens; public).

- "create my card" calls `save_card` (migration `20261129000000_cards.sql`,
  applied) → short random id → the QR opens `/c?id=<id>`. Without the server
  the link carries the card itself (`/c#…`, `encodeCard`), denser QR.
- Card (`MyCard`): name and affiliation; character tile; code, type name,
  collaboration and personality chips; greeting; "Tag me" QR; contact in the
  footer band. Affiliation was added after launch of the card: it is last in
  the self-contained link array and the store's persist `merge` fills it in
  for older saves.
- Back navigation inside the card pages is a top-left "<<" (`BackArrow`,
  Silkscreen like the story's NEXT>>): my card → result, scanner and
  collection → my card. Test: `nav-arrows.cjs`.
- Collection (`/cards`): search by name and affiliation only
  (`matchesSearch`), and a filter strip of the HCIrti types present, one at a
  time. Test: `collection-search.cjs`.
- Scanner: rear camera via getUserMedia; BarcodeDetector where it works,
  jsQR (dependency) otherwise (iPhone); "choose a photo" fallback. A scanned
  card is collected (`collect()` in `src/lib/collect.ts`) and opened at
  `/c?…from=scan`. Own card is refused; non-HCIrti QR codes are ignored.
- Collection: kept on the device (`collected` in the store, reset when another
  account logs in) and, with migration `20261130000000_card_collections.sql`,
  on the server (`collect_card`, `get_collection`) so it follows the account.
  Both card migrations are applied on the owner's project (verified: no
  duplicates, own card never collected, edits show in others' collections).
- `/c`: signed-in viewers get "add to my collection"; "what's my HCIrti
  type?" opens `/result` if this device has a finished game, else `/`.
- Pages that read the URL do it in an effect: on in-app navigation Next 16
  updates `window.location` only after the new page's first render.
- Next 16 (cacheComponents) keeps visited pages alive and hidden (React
  Activity): state and refs survive leaving and coming back, effects re-run
  on return. Reset one-shot flags in an effect's cleanup or start (the
  "making..." button, the scanner's found flag, `/c`'s card).
- The card's short id is minted once per account; editing and re-creating
  keeps the same QR (`edit-rescan.cjs` checks it).
- Tests: `my-card.cjs` (QR decodes, opens elsewhere, save image),
  `scan-collect.cjs` (fake camera via a y4m of a real QR, photo scan, own
  card, collection, visitor). jsQR for `my-card.cjs` comes from a scratch
  install.
- Vercel preview deployments may need a Vercel login (Deployment
  Protection); QR links work for everyone on production.

## 5. Scene variant 2 (test, branch `claude/friendly-knuth-inptgb`)

The owner wanted to try a simplified look for the play screens (Figma
"시나리오_시안2") next to the original. Both ship in one build: `BG 1 / 2` at
the top of the start screen, or `?bg=1` / `?bg=2` on `/` and `/play`.
See "Scene variant 2" in `docs/FIGMA_MAP.md`. Nothing on the server records
which variant a player used.

**Phones: no bars beside the game** (`<Stage fill>` on `/` and `/play`). On a
portrait screen the 402-wide frame takes the full width and the stage is as
tall as the browser leaves (`fillHeight`, `useStageHeight`; screens shorter
than 600 frame-px, tablets, landscape and desktop show the whole frame as
before). Screens lay out in `<Band>`s: the counter stays at the top; captions,
choices and NEXT keep their distance to the bottom (`mode="bottom"`); the
scene and its bubbles are `sceneBand()` in `src/app/play/page.tsx`. Original
scenes keep their text on the dark strip at the bottom of the art: on a short
screen the scene moves up with the text (cropping the ceiling), as far as the
topmost bubble on that scene image allows (one value per image, so nothing
jumps); captions and choices also give back the extra room the frames leave
below them (`textBottoms()`). The desk scenes (chapters 4–8) are too tall to
avoid all overlap on ~700px-tall screens. 시안2 shrinks illustration + bubbles
to fit between the counter and the choices on a pink page. The owner rejected two
other approaches: mirrored copies of the scene in the margins (duplicated
characters) and the browser Fullscreen API (they want the browser bars kept;
iPhone Safari does not support it anyway).


## 6. Open questions for the owner

- Purple highlight phrases in the type descriptions exist only for TSVX
  (`highlights` in `src/content/types.ts`); the other 15 need marking in the
  Figma 캐릭터 section.
- Whether the complement code under the complementary avatar should be the
  player's colour (currently the complement's).
- Card: English type name used instead of the mock's Korean one.
