# Handover — HCIrti (for the next agent)

Updated 2026-11-28 (after the fill-layout rollback) on branch `claude/friendly-knuth-inptgb`
(first written 2026-11-27 on `claude/focused-brown-nnkqft`).
Read `CLAUDE.md`, `docs/FIGMA_MAP.md` and this file before touching anything.

**Branches.** `claude/focused-brown-nnkqft` is the stable game (everything up
to `bb6e734`). `claude/friendly-knuth-inptgb` branched from it and adds, in
order: the scene-variant test (§5), the enlarged 15-Result frame (§2, "Result
screen"). A phone "fill" layout was added and then rolled back (§5). New work goes on
`claude/friendly-knuth-inptgb` unless the owner says otherwise; nothing has
been merged back into `focused-brown` or `main`.

## 1. Where things stand

Everything from frame 0 to frame 16 is built, tested and pushed:

| Route     | Figma frames                         | Status |
| --------- | ------------------------------------ | ------ |
| `/`       | 0 (account: name + password → START) | done   |
| `/play`   | 1 … 13-2 (11 questions) + 14 loading | done   |
| `/result` | 15-Result (402×2090)                 | done, 1:1 with the frame |
| `/card`   | 16-card setting (402×1131)           | done   |
| `/result/explain` | no frame (Result Explanation) | done: questions, pole tags per choice, the player's picks |

The shareable card is built (§4). The play screens exist in two looks (BG 1 /
BG 2, §5). Next: the owner is drawing wider (≈540×874) scenes to hide the bars
beside the game on phones (§5). Pending decisions are in §6.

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
- **Logo** (`public/ui/logo.png`) was keyed out of a light frame and kept a
  1px light fringe that showed as a white outline on the dark start screen;
  the edge pixels were recoloured from the chip inside (2026-11-28). If the
  logo is exported again, do the same or the outline comes back.
- **Result Explanation** choice boxes use the type's soft colour mixed 55 %
  with white (`CHOICE_TINT`); the plain soft colour read too heavy.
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
- **Vercel**: every branch gets a preview deploy, e.g.
  `https://hcirti-git-claude-focused-brown-nnkqft-eunchae-s-projects.vercel.app`
  and `…-git-claude-friendly-knuth-inptgb-…` (env vars are per-environment;
  Preview has them — not verified for the new branch). `main` is still the empty
  README — merging to `main` = production launch, only when the owner asks.
- **Git**: commit on `claude/friendly-knuth-inptgb`, push there; identity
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

**Test shortcut (owner's request):** five quick taps (≤ 1 s apart) on START
while it is inactive (name or password missing) open `/result` as if the
game had been played — type TSVX, player "Tester" (or the typed name) — with
eight made-up cards already in the collection (`src/content/demo.ts`,
`loadDemo` in the store). The test player has no account or token, so nothing
is saved to the server and the stats are untouched; the player's own card is
not made, so the card flow can be tested from the result. START is
`aria-disabled` rather than `disabled` so it can count those taps. It is in
every build, production included; remove it before launch if the owner wants.
Test: `scripts/e2e/demo-shortcut.cjs`.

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
  time. Choosing a type filter shows that type's code, name and description
  in a panel under the filters (`TypeInfo`, text 20px or larger at the
  owner's request; the cards start below its measured height); "All" or a
  second tap hides it. The code is nudged 0.125em down so it shares the
  name's base line (Press Start and Jersey 25 sit differently). Key phrases
  are marked like a highlighter (dark text on a white wash).
- **Emphasised phrases**: `highlights` in `src/content/types.ts` holds, for
  all 16 types, the words set in bold in the Figma "캐릭터" section (texts
  `88:18104`, `104:4913`; re-read them if the owner edits the bold). Shared
  `<Highlighted>` in `pixel-ui.tsx`: the result screen colours them in the
  type's deep colour (the complement's description in the complement's
  colour), the collection panel marks them. A test checks each
  phrase occurs exactly once in its description. Tests: `collection-search.cjs`,
  `collection-type-info.cjs` (offline).
- Scanner: rear camera via getUserMedia; BarcodeDetector where it works,
  jsQR (dependency) otherwise (iPhone); "choose a photo" fallback. A scanned
  card is collected (`collect()` in `src/lib/collect.ts`) and opened at
  `/c?…from=scan`. Own card is refused; non-HCIrti QR codes are ignored.
- Collection: kept on the device (`collected` in the store, reset when another
  account logs in) and, with migration `20261130000000_card_collections.sql`,
  on the server (`collect_card`, `get_collection`) so it follows the account.
  Both card migrations are applied on the owner's project (verified: no
  duplicates, own card never collected, edits show in others' collections).
- `/c` (owner's decisions, 2026-11-28): opening a card saves it — there is
  no "add to my collection" button and no "nice to meet you" heading. A
  signed-in player who opens a card they do not have (in-app scanner, phone
  camera or a link) gets it collected and sees one line above the card,
  "saved to my collection ✓". A card opened from `/cards` shows just the
  card, moved up 46px. Own card: "this is your card" (never collected).
  Buttons: "my card collection" + "back to result"; a visitor who has not
  played on the device sees only "what's my HCIrti type?" (→ `/`).
  Test: `shared-card.cjs` (offline).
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

## 5. Scene variant 2 and phone margins (branch `claude/friendly-knuth-inptgb`)

**Two looks for the play screens (1 … 13-2).** The owner wanted to test the
simplified Figma section "시나리오_시안2" (`143:68021`; rebuilt once, it was
`141:150`) against the original. Both ship in one build: `BG 1 / 2` at the
top of the start screen, or `?bg=1` / `?bg=2` on `/` and `/play`; it is a
device setting (`sceneVariant` in the store, kept across accounts). Story,
choices, scoring, animations, fades, washes and timings are shared; the
start, loading, result and card screens are the same in both.

- Code: `src/content/variants.ts` (`SIMPLE_SCREENS`: scene, bubbles, caption
  style, pill y's, `noCounter` per screen id; `forVariant()`, `sceneUrl()`),
  `CHROME` (counter / NEXT style per variant), `s2-*` bubble presets and
  caption styles in `src/content/layout.ts`. Test: `variants.test.ts`
  (every play screen mapped, files exist, ids/choices untouched).
- Art: `public/scenes/simple/*.png` (12 scenes, composed at 2× from the
  frames' layer exports on #FEF4FF) and `public/ui/simple/` (new call / dinner
  / poster bubble exports, light desk bubble SVG). How they were made is in
  `docs/FIGMA_MAP.md` → "Scene variant 2".
- 시안2 differs from 시나리오 beyond the art: dark text, purple Silkscreen
  counter top-left (27, 37) — moved there by the owner on 11-28, it was
  bottom-centre — hidden on screen 1 and the CHI arrival, purple Jersey 25
  NEXT>>, 4-option choices at 557/616/675/734, and four copy changes (8-2,
  9-1, 11-2, 12-2, listed in FIGMA_MAP). Screens with no 시안2 frame use their
  chapter's illustration and the frame-"22" narration style.
- Screenshots of every play screen in both looks:
  `node scripts/e2e/variants.cjs [outDir]` (402×874, offline, injects the
  store). Nothing on the server records which look a player used (§6).

**Phone margins: rolled back, waiting for wider art (2026-11-28).** The
402×874 frame is scaled uniformly and shown whole ("contain"), so phones whose
visible screen is squatter than the frame (browser bars; e.g. iPhone Safari ≈
393×698) show bars in the stage colour beside the game. That is the current,
intended state. Three attempts to remove the bars were tried and reverted —
do not bring them back:

1. mirrored copies of the scene in the margins (duplicated characters);
2. the browser Fullscreen API (the owner wants the browser bars kept; iPhone
   Safari does not support it anyway);
3. a "fill" layout that anchored the counter to the top and text to the
   bottom and moved the scene between them (commits `ccb66ae`, `c52f552`):
   text overlapped the art differently on every screen height, and fixing it
   per scene never ends. The owner called this out explicitly.

**Agreed plan:** keep the uniformly scaled frame (positions never change, so
nothing can overlap on any phone) and make the bars invisible with *bleed*:
scene art wider than the frame. The owner is drawing new BG 1 scenes at about
540×874 (≈ 70px extra on each side; the Figma sources are exactly 402:874, no
spare art — checked for the desk, poster, colleague and call scenes). When
they arrive: draw the scene at the frame's scale, centred, in a layer that may
extend past the 402-wide frame into the bars (the frame itself must keep
clipping bubbles and pills as now; fades and the lavender wash should cover
the bleed too), and fall back to a flat colour beyond the art. BG 2 needs no
new art: its page is flat #FEF4FF, so its bars only need that colour instead
of the dark `#2a2238` (not done yet; the 9-1 cloud tile would stop at the
frame edge). Characters and UI stay inside the central 402.

To check at the owner's phone size, run `scripts/e2e/variants.cjs` with the
viewport changed to 393×698.


## 6. Open questions for the owner

Asked on 2026-11-28, no answer yet:

- **"0 PEOPLE" colour** on the result stats line: the frame paints it fixed
  #8f5ffd; the code uses the player's type colour (`accent.deep`) like every
  other accent. Explained the difference; they have not chosen yet.
- **시안2 copy**: four lines differ from 시나리오 (8-2, 9-1, 11-2, 12-2); BG 2
  uses the 시안2 text. Confirm that is intended.
- **Recording the variant**: if the test results should be compared per
  look, a new migration has to store `sceneVariant` with the result (the
  owner runs it in the SQL editor). Offered, not requested.
- **7-0 "Ring ring!"** is yellow (#f9d782) and hard to read on BG 2's pink;
  no 시안2 frame for it.
- The 15-Result frame's complement description is TSVX's own text (a sample
  in Figma); the code shows the real complement's description.

Older:

- Whether the complement code under the complementary avatar should be the
  player's colour (currently the complement's).
- Card: English type name used instead of the mock's Korean one.
