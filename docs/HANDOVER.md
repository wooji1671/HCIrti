# Handover — HCIrti (for the next agent)

Updated 2026-12-04 (1-3's fourth answer, §25; the app's icon is the owner's logo, §24) on branch `claude/tender-ritchie-kkae9f`; before that the same day (new wording on 1-3, 2-4, 7-2 and 9-1, §23) on branch `claude/nifty-dijkstra-mfz3xj`; before that 2026-12-03 (new question lists, 6 + 5, and two answers only, no "add one more question", §15; a long-press saves both sides of my card; my card follows the account to other devices, which needs migration `20261203000000_my_card.sql` applied, §14; less text on the card settings and the card's back, answers typed in English, a device check that takes two minutes instead of twelve, §13; card questions: a research question + an icebreaker, no lie, §10; the result's card button asks for attention, §11; screenshots of every result-scenario screen uploaded to Figma, §12; the card's back, §9; card settings, §8) on branch `claude/wonderful-dirac-rzeo96`; before that 2026-12-01 (screens of any size, §7) on branch `claude/loving-ride-eng15n`; before that 2026-11-30 (final play screens; the owner edits Figma between sessions — diff `get_metadata` of section `146:34076` against the last read) on branch `claude/friendly-knuth-inptgb`
(first written 2026-11-27 on `claude/focused-brown-nnkqft`).
Read `CLAUDE.md`, `docs/FIGMA_MAP.md` and this file before touching anything.

**Branches.** `claude/focused-brown-nnkqft` is the stable game (everything up
to `bb6e734`). `claude/friendly-knuth-inptgb` branched from it and adds, in
order: the scene-variant test (§5), the enlarged 15-Result frame (§2, "Result
screen"), the collection / card-page changes (§4) and the final play screens
(§5), which replaced both earlier looks. New work goes on
`claude/friendly-knuth-inptgb` unless the owner says otherwise; nothing has
been merged back into `focused-brown` or `main`.
`claude/loving-ride-eng15n` is `friendly-knuth-inptgb` (at `8aa2c7a`) plus the
adaptive stage (§7); it has not been merged into `friendly-knuth-inptgb` yet.
`claude/wonderful-dirac-rzeo96` is `loving-ride-eng15n` (at `78cfb4e`) plus the
new card settings (§8): the newest code is there.
**`main` was fast-forwarded to `claude/wonderful-dirac-rzeo96` on 2026-12-03**
(the owner's call: "merge to main"; it had been the initial commit until
then). `main` is what the production address shows, so from now on a change
reaches the players only when it is on `main`: work on the branch, and bring
`main` up to it when the owner says so. (Done again on 2026-12-04 for §23,
from `claude/nifty-dijkstra-mfz3xj`: "push to main".)
`claude/tender-ritchie-kkae9f` is `main` (at `f3b1d54`) plus the app's icon
(§24) and 1-3's fourth answer (§25); `main` was brought up to it both times,
the same day ("main에 올려", "main에 푸시해").

## 1. Where things stand

Everything from frame 0 to frame 16 is built, tested and pushed:

| Route     | Figma frames                         | Status |
| --------- | ------------------------------------ | ------ |
| `/`       | 시작화면-1 … -3 (account: name + password → START; three lines under the logo, §21) | done   |
| `/play`   | 0 … 12-2 (11 questions) + loading    | done, 1:1 with the frames |
| `/result` | 15-Result (402×2090)                 | done, 1:1 with the frame |
| `/card`   | 3-card setting (was "16-card setting") | done; it asks for a research question, one from "beyond conference" (§15) and "my CHI’27 submission", looked up in the CHI programme while it is typed (§16); they are on the back of the card (§9), where a title from the programme is a link to the ACM Digital Library (§19) |
| `/result/explain` | no frame (the owner's sketch; words and pictures from the section "결과 설명") | done: a card per axis, swiped sideways, and under it the questions of that axis with the player's picks (§17) |

The shareable card is built (§4). The play screens were rebuilt from the final
Figma section 시나리오_게임플레이 with wide backgrounds that fill any phone
(§5). Pending decisions are in §6.

## 2. Things that are easy to get wrong

- **Figma is the source of truth and it changes under you.** The owner edits
  frames between sessions. Always re-read the frame (`get_metadata` on the
  frame id, parse the XML with Python; `get_design_context` on single text
  nodes for font/colour) before matching a layout, and compare 1:1 with
  `scripts/e2e/*-1to1.cjs` overlaid on a frame screenshot. Twice we shipped a
  layout from a stale read.
- **Scene art**: backgrounds and sprites are cropped / colour-adjusted inside
  Figma; never use a raw image without comparing against a frame render
  (FIGMA_MAP → "Gameplay art").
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
- **Transitions**: see §5 (the dip between chapters, slides, cross-fades).
  The earlier lavender "wash" and `RETIRED_SCREENS` are gone.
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
  text column. The stats line reads "at CHI’27" (frame copy). The title line never
  wraps: a long name (up to 20 characters) shrinks it from 18px a little.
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
  Seven migrations are applied on the owner's project, the last one,
  `20261203000000_my_card.sql` (§14), by the owner on 2026-12-03 ("share my
  card" then showed after a login). **The eighth,
  `20261203000100_start_stats.sql` (§21), is not applied yet**: until the
  owner runs it the start screen shows only its first line. New schema goes in a new migration file;
  the owner runs it by hand in the SQL editor — tell them exactly which file. `get_type_stats` feeds the result stats;
  `save_result` writes `accounts.type_code`.
- **Vercel**: every branch gets a preview deploy
  (`hcirti-git-<branch>-<team>.vercel.app`; one more address per deployment,
  with a hash, that never changes with later pushes). The address to give to
  players is the production one (Vercel → the project → Settings → Domains;
  the owner changed it on 2026-12-03 so that it has no name in it): it shows
  `main`. A card's QR code carries the address the card was made on, and the
  login is kept per address, so everybody has to use that one address.
  Env vars are per environment: **Production needs the two Supabase variables
  too** (the start screen says "offline mode" when they are missing), and
  `NEXT_PUBLIC_SITE_URL`, if set, has to be the production address (it is what
  "share test link" sends). Not checked from here: Vercel is not reachable.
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

**Start screen input (owner's request, 2026-11-30):** the name is English
only — letters, digits, space, `. ' -`; anything else is dropped as it is
typed, with the note "Please type your name in English." — and name and
password stop at 20 characters. Tapping START with a password under 4
characters shows "Password must be at least 4 characters." for 2.2 s. Test: `scripts/e2e/start-input.cjs`. Not
tested on a real phone IME (Korean keyboard composition).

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
- Card (`MyCard`): name and affiliation; character tile; code, type name;
  greeting; "Tag me" QR; contact in the footer band. The collaboration and
  personality chips under the type name are gone (§8); that space is empty.
  The answers and the paper title that replaced them are on the card's back
  (`CardBack`; `FlipCard` turns the two, §9). Affiliation was added after launch of the card: it is last in
  the self-contained link array and the store's persist `merge` fills it in
  for older saves.
- Result page (owner, 2026-11-30): once the card exists the card button reads
  "share my card" (it was "view my card") and a "my card collection" button
  sits under it, above "Result Explanation"; everything from there down moves
  one button step (`RESULT.buttonStep`, 81px). Before the card there are the
  frame's two buttons only. The Figma frame "2-Result" does not show the
  third button. Test: `result-buttons.cjs`.
- `/card/mine`: "Long-press your card to save it" is 20px between the card and
  the buttons (`MYCARD.hint`, `hubButtons`), not the small line under the title.
  With a back the line reads "Tap to flip · Long-press to save" (§9); the line
  is drawn by `FlipCard`, not by the page.
- Back navigation inside the card pages is a top-left "<<" (`BackArrow`,
  Silkscreen like the story's NEXT>>): my card → result, scanner → my card,
  collection → where it was opened from (my card, or the result: §18). Test:
  `nav-arrows.cjs`.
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
- A friend's card in the collection has **no QR** (`<MyCard qr={false}>`: the
  thumbnails in `/cards`, and `/c` whenever the card is in my collection); the
  greeting is centred in the freed space. My own card and a visitor's view
  keep the QR.
- `/c` (owner's decisions, 2026-11-28): opening a card saves it — there is
  no "add to my collection" button and no "nice to meet you" heading. A
  signed-in player who opens a card they do not have (in-app scanner, phone
  camera or a link) gets it collected and sees one line above the card,
  "saved to my collection ✓". A card opened from `/cards` shows just the
  card, moved up 46px. Own card: "this is your card" (never collected).
  Buttons: "my card collection" + "back to result"; a visitor who has not
  played on the device sees only "what's my HCIrti type?" (→ `/`).
  Under a card with a back there is the "Tap the card to flip it" line and the
  buttons start 36px lower (§9). The sound button is the small corner chip
  here (`compactMute`): the usual one sat on the card's corner.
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

## 5. The play screens (final design, 2026-11-28)

The owner replaced the earlier looks ("시나리오", "시나리오_시안2", the BG 1 / 2
switch — all removed from the code) with the Figma section
**시나리오_게임플레이**; `docs/FIGMA_MAP.md` lists every frame.

**How a screen is built** (`src/content/story.ts`, `layout.ts`):
- one of five **wide backgrounds** (`BACKGROUNDS`, Figma section 배경,
  1240–1672px wide) at an x the frame gives; the same image at another x
  slides there (the camera follows the walk in chapters 0–2);
- **sprites** (`SPRITES`: characters, transparent) on top; the same file at
  another place moves there (the plane in chapter 8), anything else is
  replaced — see the timings at the top of `src/components/Scene.tsx`:
  **two different characters are never on screen together** (the owner found
  any ghosting ugly, and before that an empty scene between two poses): the
  same character in a new pose (`who: "desk"`) appears on top and the old pose
  is dropped at once (POSE); different characters take turns, out then in
  (TURN); under the dip nothing animates (CUT, `cut` = the screen has
  `enter: "fade"`); a new background dissolves over the old one;
- the counter is a pale chip (`COUNTER`), as Figma frame 1-1 draws it; the
  other frames still show the plain number, the owner said to use the chip
  everywhere;
- bubbles (`BUBBLES`), narration (`CAPTION_STYLES`), choices (`PILL_YS`;
  1-3's sit 26px lower), counter and NEXT>> in purple. Bubbles are keyed by
  preset + text: one carried to the next screen stays, a new line pops in —
  so the thought bubble pops on 3-2, 4-1, 4-3, 5-2 and 7-1 (the owner asked
  for this; do not key by preset alone). The pop takes 480 ms (240 was "too
  fast to see"), the text follows 260 ms later.
- Chapters are questions now (chapter N = question N up to 7; chapter 8 is the
  flight; 9 … 12 = questions 8 … 11). Screen ids are the frame names
  ("9-1a/b/c", "8-1a/b" where names repeat). Question and choice ids did not
  change, so scoring and saved answers are untouched; a saved *screen* id from
  the earlier scenario is placed by the answers (`resumeScreenId`: nobody
  skips a question).

**Phones of any shape: no bars** (`<Stage bleed>`; the numbers are `BLEED` in `layout.ts`, the formula `.stage[data-stage="bleed"]` in `globals.css`). The frame is
as tall as the screen and is not clipped; on screens squatter than 402:874
(browser bars) the wide background and sprites that overhang the frame simply
show more of themselves beside it. Element positions never change with the
screen size — this is the plan agreed after three failed attempts (mirrored
scene copies, the Fullscreen API, and re-anchoring elements per height; do
not bring those back). On screens narrower than the frame up to 16px is cut
at each side (nothing sits in the outer 26px). On tablets and desktops the
scene is cut to a phone-shaped column, `BLEED.maxW` = 540 frame px wide (the
owner did not want the whole background laid across a PC window), with
`STAGE_EDGE` beside it. A phone (up to 520px wide) shows the scene across its
whole width, up to `BLEED.phoneW` = 890 frame px, which every background
reaches (a test holds them to it); before §7 the 540 cap applied to phones
too and left strips beside the scene on an iPhone SE. The dip overlay reaches 4000px past the frame.
The scene layer is `pointer-events-none isolate` so it can never cover the
choices.

**Entering and leaving the game** (owner's rules, 2026-11-30):
- Only START enters `/play` (`src/lib/session.ts`, an in-memory flag): a
  **reload during play, or opening `/play` directly, goes to the start
  screen**. With an account, logging in again resumes where the server says.
  `?hold=1` / `?direct=1` let the test scripts open a screen directly.
- START waits for `preloadGame()`, which downloads **and decodes** every
  image and keeps the `Image` objects (downloading alone left each scene to be
  decoded when it first showed, which stuttered on phones; 20 s cap).
- **Back** before the first question returns to screen 0 instead of leaving:
  the first NEXT>> tap there pushes one history entry (`onNext`, inside the
  tap like the answers' entries). Back on screen 0 leaves to the start screen.

**Background music** (owner's tracks, 2026-11-30; `src/components/Music.tsx`,
`src/content/music.ts`): "Pixel adventures" on the start screen, "The
Adventure Begins (8-bit remix)" during `/play` (loading included), "8bit
Bossa" from the result on (explanation, card pages, collection, `/c`).
- The three sources differed by up to 7 LU; `scripts/assets/build-audio.sh`
  gives each a plain gain to the same loudness and encodes MP3 128k (the OGG
  source would not play on older iPhones). The level is **−24.5 LUFS**: first
  −18.5, then the owner asked for half the volume (−6 dB). The originals are
  not in the repo. The level is in the files because iPhone Safari ignores
  `audio.volume`; do not use that for balance or for a quieter default.
- One `<audio>` element for all tracks (a module-level `player` in
  `Music.tsx`), started by the player's first tap or key (browsers block
  sound before that) and then re-used: an element a tap has started may
  switch track without another tap. It pauses while the page is hidden.
- **Mute button** (`<MuteButton>`, drawn by every `<Stage>`): a 32px pale chip
  with a pixel speaker at the top right (352, 29), the counter chip's mirror;
  `setMuted()` pauses / plays inside the tap; the choice is kept on the device
  (`muted` in the store). It is `role="switch"`, not `aria-pressed`:
  `button[aria-pressed]` is how the choice pills are found, by the tests too.
  The result and card-settings pages pass `compactMute` (24px chip at 366, 2):
  their first line carries the player's name across the whole width.
- Test: `scripts/e2e/music.cjs`. Not tested on a real phone.

**Transitions**: `exit: "fade"` / `enter: "fade"` = the dip of the Figma
"(transition)" frames (colour `DIP`, opaque at its peak) between chapters
2→3, 4→5, 7→8, 8→9 and into the loading screen. Frames without a NEXT>> are
`auto` screens. `/play?hold=1` keeps auto screens still (for screenshots).

**Checks** (all offline, server on :3100):
- `node scripts/e2e/screens.cjs [dir] [w] [h]` — every screen, settled;
  at 402×874 it lines up 1:1 with frame renders (compare against a 1×
  `get_screenshot` of the section; text regions matched within 1px on
  2026-11-28). Try `393 698` (iPhone Safari), `360 800`, `1440 900`.
- `node scripts/e2e/play-offline.cjs` — plays with real taps at 393×698,
  checks every screen in order, auto screens, the result.
- `node scripts/e2e/back-button.cjs` — phone Back (server checks are skipped
  without Supabase).

**Art**: `scripts/assets/build-scenes.py` (see FIGMA_MAP → "Gameplay art").
Three backgrounds and five sprites are colour-adjusted inside Figma, which the
API does not expose: for those the Figma renders are used, not the raw files.


## 6. Open questions for the owner

From §23 (2026-12-04), told to the owner, no answer yet:

- **Copy as written in the frames**: 1-3's first answer has no full stop
  ("Build a senior-friendly version and compare", the other three have one);
  9-1's third answer is in curly quotation marks (“This could really help so
  many people!”), the other three in straight ones. Kept verbatim.
- **2-4: which answer is which pole** is read from the wording ("Test if…" =
  Validate, "Interview…" = Interpret); the frame does not say.

From §12 (2026-12-03), told to the owner, no answer yet:

- **Where the new frames are and what they are called** is ours ("… (built)",
  "… (empty)", "… (question list)", "… (back)", "2-1 (result explanation)").
  The five screenshots that were there were replaced in place; Figma's
  version history has the old ones.
- **The data in them is a sample**: the stats (140 players) and the three
  friends come from the capture script, not from the real server.

From §11 (2026-12-03), told to the owner, no answer yet:

- **The button does three things** (wiggle, glint, sparkles); the owner asked
  for "sparkle or wiggle, something like that". Each is one class and can go
  on its own. It keeps going for as long as there is no card.

From §10 (2026-12-03), told to the owner, no answer yet:

- **Two answers are required to make a card** (one research question, one
  icebreaker). The owner wrote "minimum two, maximum three"; we read the
  minimum as a rule, not as a default. If a card without answers should be
  allowed again, it is the `ready` line in `src/app/card/page.tsx` (and
  `promptsProgress`).
- **The third question can come from either list.**
- **"I geek out on / I go crazy for" is one prompt**, as the owner wrote it;
  it could be two, or one of the two.
- **The words around the questions are ours**: "get to know me", "Pick a
  question from each list and answer it. You can add one more.", the lines
  "HCI research" / "icebreaker" / "one more", "+ add one more question", the
  and the back's "get to know me". (The owner took out the notes under the
  button, the line in each question list, the back's "Ask me about these!"
  and the "Please type in English." note, §13.)
- **After §13** (all three follow from what the owner asked for, none was
  asked about): an inactive "create my card" no longer says what is missing;
  nothing tells a player that an icebreaker's answer finishes its sentence
  (the list's line said so); a saved image of the back no longer says whose
  card it is; a keystroke that is not English does nothing and nothing says
  why.
- **English only covers the answers and the paper title** (§13). The four
  pills (name, affiliation, contact, a little about me) still take anything.
  Accented letters (é) are dropped too, as in the name on the start screen.
- **The English wording of the 12 research questions** (`RESEARCH_PROMPTS`)
  is still our translation of the owner's Korean list (§8). The icebreakers
  are the owner's own English, verbatim.

From §9 (2026-12-03), told to the owner, no answer yet:

- **The back's look is ours**: there is no Figma frame for it. The band, the
  answers in chips under their questions, "my CHI’27 paper: come to my
  session!", the name and type code in the footer.
- **The collection's thumbnails show fronts only**; a card is flipped after
  opening it.

Answered: ~~where the card shows the answers and the paper title~~ (the back,
§9); ~~2 truths and a lie, all or nothing~~ (dropped for §10).

From §7 (2026-12-01), told to the owner, no answer yet:

- **My card, scanner and shared card are pages now** (they scroll, like the
  result): the card and its QR are as wide as the phone, and on a squat
  browser window the last button of `/card/mine` is a short scroll away. To
  have one of them on one screen again (smaller, nothing to scroll), drop
  `fit="page"` and `height` from its `<Stage>`.
- **A phone on its side / a flip phone's cover screen**: the game stops
  shrinking at 55 % and scrolls. A "turn your phone" hint would need a design.

Earlier:

Asked on 2026-11-28, no answer yet:

- **Frames without NEXT>>** (2-1): built as an automatic screen. The owner
  added a NEXT>> to 6-1 on 11-30 and to 7-1 and the second 9-1 on 12-03, so
  those wait now (§20).
- **Bubble wording** on 9-1 / 10-1 differs from the choice frame; the first
  frame's wording is used on both. Confirm which is meant.
- **Copy as written in the frames**: "going to be busy day...", "Finally,
  it’s CHI time !", "Pittsburgh, here i come !!" (kept verbatim).
- **"0 PEOPLE" colour** on the result stats line: the frame paints it fixed
  #8f5ffd; the code uses the player's type colour (`accent.deep`) like every
  other accent. Explained the difference; they have not chosen yet.
- The 15-Result frame's complement description is TSVX's own text (a sample
  in Figma); the code shows the real complement's description.

Older:

- Whether the complement code under the complementary avatar should be the
  player's colour (currently the complement's).
- Card: English type name used instead of the mock's Korean one.


## 7. Screens of any size (adaptive stage, 2026-12-01)

The owner's report: on some phones the ratio and the alignment looked wrong:
(1) on `/card`, with the keyboard up, the page was a tiny column with a dark
band under it; (2) `/cards` sat off to the right (and low). Both screenshots
were Chrome on an iPhone 15 / 16 (393×852, iOS 26).

**What went wrong** (`<Stage>` took its scale from `window.innerWidth /
innerHeight` and centred the frame in a `100dvh` box):

- Chrome on iPhone (also in-app browsers, Firefox) shrinks `innerHeight` while
  the keyboard is up, so the whole stage shrank to fit above the keyboard
  (scale 0.42 in the screenshot).
- iPhones report the *zoomed* view in `innerWidth` / `innerHeight`. With the
  page tiny, a pinch or double tap is the natural reaction; the page stayed
  zoomed about 1.1×, the stage re-fitted itself to that smaller view, but it
  is centred in the unzoomed page: off to the right and down.
- On Chrome for iPhone `100dvh` is the whole screen, more than what is visible
  between its bars, so the centred frame was pushed down and its bottom hidden.
- The document itself was the dark "letterbox" colour (#1a1530): it showed
  under the keyboard, when a page is pulled past its end, and iOS 26 tints
  Safari's bars with it.
- Every page used the game's scale (the whole 874-tall frame must fit), also
  the ones that scroll: on an iPhone in Safari the result and the card form
  were 78 % of the width, on an iPhone SE 63 %.
- Before the app's JavaScript ran, the server's HTML was drawn at scale 1.

**How it works now**

- `src/lib/viewport.ts` (`watchViewport`) measures the screen and keeps it on
  `<html>` as plain numbers: `--vw` (layout width), `--vh` (the *visible*
  height at zoom 1: `visualViewport.height × scale`), `--sat/--sar/--sab/--sal`
  (safe-area insets). While a text field has the focus, a height that only
  shrank is the keyboard and is ignored. The function is inlined into `<head>`
  (`VIEWPORT_SCRIPT` in `app/layout.tsx`), so the numbers are there before the
  first paint; `<Stage>` calls it again (idempotent; React's development
  remount clears `<html>`'s attributes). It must stay self-contained (no
  imports): it is shipped as text.
- `globals.css` → `.stage` computes the scale `--s` from those numbers; React
  keeps no scale in state and nothing re-renders on resize. `<Stage>` only
  hands over the frame's numbers (`--frame-w`, `--stage-h`, `BLEED`). The
  stage is sized and centred from `--vh`, never from `vh` / `dvh`.
- Three fits (`data-stage`): **screen** (start, loading) = the whole frame as
  large as fits, centred; **bleed** (play) = as before; **page**
  (`fit="page"`: result, explanation, card settings, my card, collection,
  scanner, shared card) = as wide as the phone (up to 520px), the page
  scrolls; wider screens get the column the game has (scale 1, or the
  screen's height / 874 when that is larger). A page's scale depends on the
  width only, so it no longer changes when the browser's bars slide away.
  The single-frame pages end 40px under their last button (`PAGE_END`).
- Nothing shrinks below 0.55 (18px text would be under 10px): a phone on its
  side or a cover screen scrolls instead.
- Safe areas: the frame stays inside the notch / home-indicator insets
  (home-screen app, landscape); the stage's colour reaches the edges. On the
  play screens that leaves a `STAGE_EDGE` strip above and below the scene in
  home-screen-app mode (the art is exactly 874 tall).
- `<Stage>` paints the document in the page's colour (`--page-bg`) and sets
  `theme-color` to it; the default is the start screen's #fef4ff. The dark
  letterbox colour is gone.
- Also: `interactive-widget=resizes-visual` (the keyboard lies over the page
  where the browser lets a page choose), `color-scheme: only light` (no forced
  dark mode on Samsung Internet), `touch-action: manipulation` (a double tap
  never zooms; pinch still does), `text-size-adjust: 100%`, no tap highlight.

**Checked**: `node scripts/e2e/devices.cjs` (see `scripts/e2e/README.md`):
16 devices × 11 pages plus keyboard, zoom, under-the-bars and first-paint
cases, 1832 checks, all pass; the same script on the code before this change
fails 456 of 1800. Unit tests: `src/lib/viewport.test.ts`. The other offline
scripts pass as before (`result-explain.cjs` and `edit-rescan.cjs` fail the
same way before and after: the first reloads `/play`, which now returns to the
start screen; the second needs the server).

**Not checked**: a real iPhone. Everything above ran in Chromium with the
iPhone behaviours imitated (a shrinking viewport for the keyboard, an iPhone's
numbers for the zoom and the bars). The reasoning about Chrome on iPhone comes
from measuring the two screenshots. Ask the owner to open the branch's Vercel
preview on the phones that showed the problem: type on the start screen and on
`/card`, and pinch-zoom on `/cards`.


## 8. Card settings: 2 truths and a lie, paper title (2026-12-02)

> **The lie was dropped the next day (§10).** What still holds from this
> section: the paper title, the picker popup, the answer and title limits,
> where the data lives (no migration, the 2000-character limit, the
> self-contained link). What does not: three research questions, TRUTH / LIE
> tags, `PROMPTS`, `LIE_SLOT`, "all or nothing", the question list's order,
> the page height.

The owner's request: on "3-card setting", instead of choosing "my personality"
and "my collaboration style", pick 3 of 12 questions and answer them the way
Hinge's profile prompts work, as two truths and a lie; and, last, write the
title of your own paper so people can be invited to the session. Only the
settings screen was asked for.

**The screen** (`src/app/card/page.tsx`, numbers in `CARD` in `layout.ts`; the
frame is 1432 tall now). Header, avatar and the four pills are unchanged. Then:

- "2 truths and a lie": three slots, tagged TRUTH, TRUTH, LIE (`LIE_SLOT` = the
  third; the lie's tag is dark, the truths' the type colour). A slot is a
  button that opens the question list (`PromptPicker`, a popup in `<body>`
  like the axes popup of the Result Explanation); picking a question closes it
  and puts the cursor in that slot's answer (`flushSync` + `focus()` inside
  the tap, so phones open the keyboard). A question can be used once; the
  popup of a filled slot marks its question and has "remove this question".
  The answer field is disabled until a question is picked. Answers: 80
  characters.
- "my CHI’27 paper": a three-line box, 200 characters, kept as one line of
  text (Enter leaves the field; pasted line breaks become spaces).
- **All or nothing**: with one or two slots filled, "create my card" is
  inactive and a line under it says why (`promptsProgress`). With none, the
  card is made as before (name only).
- The title says "and", not "&": Silkscreen's ampersand reads like a "$".

**Data** (`src/content/card.ts`):

- `PROMPTS`: the 12 questions, English versions of the owner's Korean list in
  the owner's order. **Ids are persisted (device, server, links): never
  rename them.**
- Settings (`CardSettings`): `prompts` (always three `{ q, a }` slots,
  `promptSlots()` repairs older saves) and `paper`.
- Published card (`PublicCard`): `prompts` is empty or three
  `{ q, a, lie }` with exactly one lie, **in the question list's order**, not
  the order typed, which would give the lie away (`toPublicCard`,
  `parseCard`); `paper`. `personality` / `collaboration` are gone from the
  type; `parseCard` ignores them on older cards.
- No migration: `accounts.card` is jsonb and `save_card` stores what it is
  given. The fullest possible card stays under its 2000-character limit (a
  unit test checks). Whoever reads a card from the server (`get_card`) can see
  which answer is the lie; fine for a party game, but do not treat it as secret.
- Self-contained links (`/c#…`, no server): prompts and paper are appended to
  the array (slots 7 and 8); older links still decode. Such a link is long
  with three answers and a title (about 470 characters in the sample), so its
  QR is dense; with the server the QR is the short id as before.
- The store's `merge` reads the saved settings and the collected cards again
  (`promptSlots`, `parseCard`), so saves from before this change load.
- The test shortcut's collection (`demo.ts`) has cards with and without
  answers and papers: five of the eight have a back (§9).

**Checked** (all offline, no Supabase keys in this session):
`node scripts/e2e/card-prompts.cjs` (29 checks), `devices.cjs` (1832 pass),
`result-buttons`, `nav-arrows`, `demo-shortcut`, `shared-card`,
`collection-type-info`, `card-1to1`, `screens16` (all 16 types; the contact
sheets `docs/screen16-*.png` were rebuilt from it), `my-card` (with
`node_modules/jsqr/dist/jsQR.js`: the QR of a card with three answers and a
paper still decodes). The scripts that filled in the chips now call
`fillPrompts` from `scripts/e2e/prompts.cjs`.

**Not checked**: the server: `save_card` / `get_card` / `get_collection` with
the new fields were not run. `capture-card-flow` and `collection-search` were
edited for the new fields but need the server, so they were not run either
(nor `scan-collect` and `edit-rescan`, which were not touched). And a real
phone: the keyboard opening after a question is picked.

**Figma**: the frame "3-card setting" (`124:270`) was a screenshot of the page
before this change; replaced in §12.

## 9. The card's back: flip, and the "tries to turn" hint (2026-12-03)

> The flip is unchanged; what the back **shows** changed in §10 (no lie, no
> numbers, two or three answers in the order of the settings screen).

The owner's answer to §8's open question: put the answers and the paper on
the **back of the card**, provided an animation makes it obvious that there
is a back ("the front slightly tries to flip"); a toggle panel under the card
was the fallback if that could not be built. It could.

**Pieces** (`src/components/FlipCard.tsx`, CSS under "The two-sided card" in
`globals.css`):

- `hasBack(card)` (`content/card.ts`): three answers or a paper title. A card
  with neither has no back: no line, no animation, nothing to tap, and its
  pages look as they did.
- `CardBack`: the same 369×431 pixel frame. A band in the type's colour
  ("2 truths and a lie / Can you spot the lie?"), the three answers in soft
  chips under their numbered questions, the paper title under "my CHI’27
  paper: come to my session!", and the name and type code in the footer band
  (a saved image of this side has no front to say whose it is). With only a
  paper title the band reads "my CHI’27 paper / Come to my session!" and the
  title is centred. The answers are in the published order (the question
  list's) and all look the same: nothing on the back tells the lie.
  The text block is sized in em inside `Fit` and shrinks as a whole; three
  80-character answers and a 200-character title fit at 11.5px (answers
  about 13px).
- `FlipCard`: front (`MyCard`) and back in one turning plane. A tap on the
  card, or on the line under it (a real button, for keyboards and screen
  readers), flips it. The turn is **one plane rotating edge-on, the faces
  swapping, and rotating back** under a `perspective`: no `preserve-3d`, no
  `backface-visibility` (phones' browsers disagree on those, and only
  Chromium can be tested here). It is all CSS keyframes chosen by
  `data-side` / `data-turned`, 560ms; the two directions have their own
  names so each flip restarts.
- **The hint** (`flip-peek`): until the first flip the right edge lifts about
  27°, hangs a moment and drops back, 0.9s after the card appears and again
  every 4.6s, three times. The line under the card ("Tap the card to flip
  it", or "Tap to flip · Long-press to save" on my own card) stays. With
  `prefers-reduced-motion` there is no peek and the faces just swap.
- Both faces are always laid out; the one out of view has `opacity: 0` on its
  wrapper (plus `inert`), **not `visibility: hidden`**: html-to-image copies
  computed styles, and an inherited `visibility` would export a blank image.
  On `/card/mine` each face is covered by its own PNG (`savable`), so a
  long-press saves the side in view.
- A hidden page keeps its state (Activity): `FlipCard` goes back to the front
  in an effect's cleanup, so every visit starts on the front and peeks again.
- The line sits at `MYCARD.hint` relative to the card; `/c` moves its buttons
  to `MYCARD.hubButtons.ys` when the card has a back.

**Checked** (offline): `node scripts/e2e/card-flip.cjs` (32 checks: the line,
the peek's timing and angle, flip and flip back, keyboard, the back's content
and order, nothing that tells the lie, paper only, everything at its limit,
no back, reduced motion, both PNGs on `/card/mine`, a new visit starts on the
front), `devices.cjs` (its card has a back now), `result-buttons`,
`shared-card`, `card-prompts`, `my-card`, `nav-arrows`, `demo-shortcut`,
`collection-type-info`.

**Not checked**: Safari and a real phone (the turn itself, and that a
long-press on the card still offers "Save image" now that a tap flips it);
the server, as in §8. `edit-rescan.cjs` fails here without the server, and
was already out of date before this change: it still waits for the line
"Added …'s card", which `/c` has not said since 2026-11-28.

**Figma**: no design frame for the back; since §12 there are screenshots of it
("4-1 (my card, back)", "4-3 (scanned card, back)").

## 10. Card questions: a research question and an icebreaker, no lie (2026-12-03)

The owner, after seeing §8 and §9: keep it, but drop "2 truths and a lie";
just pick a question and write the answer. Question 1 is about HCI research
(the 12 that were there), question 2 is an icebreaker (a list of 8 the owner
wrote in English). One of each by default, and one more can be added: two
answers at least, three at most.

**The screen** (`src/app/card/page.tsx`, numbers in `CARD.prompts` in
`layout.ts`). The section is titled "get to know me":

- Slot 1, under the line "HCI research": a question from `RESEARCH_PROMPTS`.
  Slot 2, under "icebreaker": one from `ICEBREAKER_PROMPTS` (sentence
  openers, so the answer finishes the sentence). Both are always there.
- Under them the button "+ add one more question" (`CARD.prompts.add`). It
  opens the picker with **both lists under their headings**; picking one
  opens slot 3 ("one more") with the cursor in its answer. Slot 3 goes away
  again with "remove" on its line or "remove this question" in its picker.
  Slots 1 and 2 cannot be removed, only changed.
- The page is 1399 tall without the third slot and 1484 with it (1407 / 1492
  until §13 took the line under the button out): everything from the paper
  title down moves by `CARD.prompts.addShift` (85). The `<Stage>` height
  follows.
- **Two answers are required**: "create my card" is inactive until slots 1
  and 2 have a question and an answer (and the name is there, as before). A
  third question that is picked but not answered also blocks it
  (`promptsProgress`: `empty` / `partial` / `complete`). Until §13 a line
  under the button said which of the two it was.
- Unchanged from §8: the picker popup, the cursor jumping into the answer,
  a question usable once, 80 characters per answer, the paper title.

**Data** (`src/content/card.ts`):

- `RESEARCH_PROMPTS` (12, ids as before) and `ICEBREAKER_PROMPTS` (8: `geek`,
  `pleasures`, `together`, `this-year`, `pittsburgh`, `teach-me`,
  `get-along`, `risk`). **All 20 ids are persisted: never rename them**, and
  keep them unique across the two lists. `PROMPT_LISTS` is what the picker
  shows; `SLOT_KINDS` says which lists a slot takes
  (`[research] [icebreaker] [research, icebreaker]`); `REQUIRED_SLOTS` = 2.
- Settings: still three `{ q, a }` slots (`promptSlots()`), now by position.
  A question in a slot that does not take its kind is dropped on load.
- Published card: `prompts` is the answered slots **in the order of the
  screen**, two or three `{ q, a }`. No `lie` field any more. `hasBack` is
  "any answer or a paper title".
- **What is left of the day of the lie.** Saved settings from then have
  research questions in all three slots: the two truths become slot 1 and
  slot 3, the made-up answer is dropped, and the icebreaker is still to do
  (so "create my card" is inactive until it is answered). Published cards and
  self-contained links from then are read without the answer marked as the
  lie (`parsePrompts` skips `lie: true`; a link's third element `1` means the
  same), so nobody's made-up answer is shown as a fact. `parsePrompts` is
  lenient on purpose: it keeps what it can read, up to three.
- Self-contained links now carry `[id, answer]` pairs. No migration; the
  fullest card (three 80-character answers, a 200-character title) is still
  under `save_card`'s 2000 characters (unit test).
- `demo.ts`: the eight sample cards use the new lists (five have a back).

**The back** (`CardBack` in `FlipCard.tsx`): the band reads "get to know me"
(with "Ask me about these!" under it until §13); each answer sits in a soft
chip under its question, no numbers; with only a paper title the band is "my
CHI’27 paper / Come to my session!" as before.

**Checked** (offline): unit tests (59), `card-prompts.cjs` (43 checks: the
two lists and their order, every question in two lines, the two required
answers, the third from both lists, add / remove, both notes, the heights,
what is published, saves from before the questions and from the day of the
lie), `card-flip.cjs` (33), `devices.cjs`, `result-buttons`, `shared-card`,
`nav-arrows`, `demo-shortcut`, `collection-type-info`, `my-card`. The scripts
that only need a card call `fillPrompts(page, SAMPLE_MIN, '')` before "create
my card" now, since a card needs its two answers.

**Not checked**: the server and a real phone, as in §8 and §9.
`scan-collect`, `edit-rescan`, `capture-card-flow` and `collection-search`
were edited where they make a card but need the server.

**Figma**: no design frame; since §12 "3-card setting" (`124:270`) and two
frames under it are screenshots of this screen.

## 11. The result's "Create Shareable Card" button asks for attention (2026-12-03)

The owner (a separate request from §10): on 2-result, the eye should go to
"Create Shareable Card"; something like a sparkle or a wiggle.

**What it does** (`PixelButton` with `attention` in `src/app/result/page.tsx`;
CSS under "The button that asks for attention" in `globals.css`). Only while
there is no card (`!hasCard`): afterwards the button is "share my card" and
still, like the others.

- **Wiggle** (`.cta-wiggle`): every 3.2s the button tilts ±3° and grows 5%
  for about 0.7s, then sits exactly in its Figma place. First time 1.2s after
  the page appears.
- **Glint** (`.cta-shine`): in the same cycle, between two wiggles, two
  slanted bands of light cross the button from left to right in 18 steps. It
  is a second `<Tinted>` layer (transparent, with a moving gradient), so the
  button's mask cuts it to the pixel outline; the label is above it.
- **Sparkles** (`.cta-sparkle`, positions in `SPARKLES`): five four-point
  pixel stars around the button, in the type's deep colour, each on a 1.8s
  cycle at its own moment. A sparkle is one element (its centre pixel) plus
  box-shadows in whole pixels, stepping dot → plus → star and back, so it is
  never scaled. They are siblings of the button, not children (they do not
  tilt with it), `aria-hidden`, take no taps, stay inside the 402 frame and
  out of the 16px between this button and "Result Explanation".
- `prefers-reduced-motion`: nothing moves; the sparkles are lit and still.
- No layout change: the button's box is `RESULT.cardButton` as before.

The button is at y 916 of the frame, just under the first screenful on most
phones, so the animation has to be running when the player scrolls to it:
that is why it repeats instead of playing once.

**Checked** (offline): `result-buttons.cjs` (18 checks; the new ones: the
cycle, the tilt at the wiggle's peak and none between, the glint's position,
five sparkles with their own delays, where they are, nothing on "Result
Explanation", nothing once the card exists, reduced motion), `devices.cjs`,
`nav-arrows`, `demo-shortcut`, `back-button`, `play-offline`, and
`result-explain` (it had stopped running: it opened `/play` without
`?direct=1`, which only START may do, §5; fixed). The contact sheets
`docs/screen15-*.png` were rebuilt from `screens16.cjs`: they were from an
older, shorter result page. The new ones were made offline, so the stats
block is empty in them, and the screenshots catch the button mid-wiggle.

**Not checked**: Safari and a real phone.

**Figma**: the design frame 2-Result has a plain button; since §12 "2-Result
(built)" under it is a screenshot with the glint and the sparkles.

## 12. Screenshots of every result-scenario screen, uploaded to Figma (2026-12-03)

The owner: take a screenshot of each screen and put them in Figma's
시나리오_게임결과. Until now the owner pasted them herself.

**What is in the section now** (`48:31182`; node ids and files in
`docs/FIGMA_MAP.md` → "Screenshots of the built pages"):

- The design frames with real layers, **untouched**: 1-1, 1-2 (loading),
  2-Result.
- The five frames that already were screenshots (3-card setting, 4-1 … 4-4)
  got the current page as their image, **in place** (same node ids, same
  places; 3-card setting is 1492 tall now). They showed the personality /
  collaboration chips and the card of then.
- Seven new frames next to the screen they belong to: "1 (loading, built)",
  "2-Result (built)", "2-1 (result explanation)" (the earlier screenshot of
  that page, `131:150`, was no longer in the file), "3-card setting (empty)",
  "3-card setting (question list)", "4-1 (my card, back)", "4-3 (scanned
  card, back)". The section is 5026 tall instead of 4521 to hold them;
  nothing else is below it on the page.

**How they were made.** `scripts/e2e/capture-card-flow.cjs`, rewritten: it
used to need the real server (and left test accounts there); now it answers
every RPC of `src/lib/sync.ts` itself through `page.route` (`mockServer`), so
the pages render as with a server (the stats block on the result, short card
links and a sparse QR, a collection that comes "from the server") and nothing
is written anywhere. The pages only call a server when the build has a
Supabase URL, so the script needs a build with a placeholder one (the e2e
README has the three commands; **build without it again afterwards**, the
offline checks expect that). Details worth knowing:

- Stills of animated things are taken at a chosen moment: the result's card
  button at 3.2s of its cycle (standing straight, glint half-way, sparkles
  lit), the cards with the "tries to turn" hint paused flat.
- The scanner's camera is a generated picture of a friend's card on a desk
  with the QR blurred, fed to Chromium as the fake camera
  (`--use-file-for-fake-video-capture`); blurred so the scanner does not read
  it and leave the screen.
- The question list is taken on a screen tall enough to show all 20
  questions (the popup scrolls on a phone).

**How they got into Figma.** The Figma MCP: `use_figma` made the empty frames
(and the tiles), `upload_assets` with `nodeIds` put each PNG on its frame as
raw bytes (a multipart upload would rename the layer after the file). Images
over 4096px a side are scaled down by Figma, so the two tall pages are tiles.
The upload goes to `mcp.figma.com`, which this environment reached.

**Checked**: every target has one image fill, no two frames of the section
overlap, none sticks out of it; a screenshot of the section was looked at.
After the capture the app was built without the placeholder again and
`result-buttons.cjs` passed on it.

**Not done**: no design frames were drawn for the new screens (the back, the
questions); these are pictures of the build, not editable layers.

## 13. Less text on the card settings and the back; answers typed in English (2026-12-03)

The owner looked at the screenshots in Figma (§12) and asked for four things.

**Taken out.**

- `/card`: the line under "create my card" ("Answer one HCI research question
  and one icebreaker to create your card." / "Answer your third question, or
  remove it."). The rule is the same (§10), the inactive button just does not
  say why any more. `CARD.note` is gone and the page ends `PAGE_END` (40)
  under the button like the other card pages: 1399 tall, 1484 with a third
  question.
- The line under "pick a question" in the question lists: first the third
  slot's ("One more, from either list."), then, in a second message the same
  day, the other two ("Something about your HCI research." / "Finish the
  sentence: your answer goes after it."). A list is its title and the
  questions now (the third has its two lists' names); `SLOTS[n].about` and
  the picker's `about` are gone.
- The card's back: "Ask me about these!" under "get to know me", and the
  footer band with the name and the type code. The band is one line now
  (`BAND.h` 40, was 56) and the text block runs from under it to the frame:
  359 of the card's 431px, was 311. Three 80-character answers and a
  200-character title fit at 13.5px (answers about 15px), was 11.5 / 13.
  A back with only a paper title (cards made before the questions; a new card
  always has answers) keeps its two-line band "my CHI’27 paper / Come to my
  session!" (`BAND.tall`), and loses the footer too.

**Typed in English.** The answers and the paper title take English only, like
the name on the start screen (§3): `englishOnly()` in `content/card.ts` keeps
printable ASCII (letters, digits, space, punctuation) and the punctuation a
phone's keyboard makes by itself (’ ‘ “ ” – — …; a non-breaking space becomes
a space) and drops the rest as it is typed or pasted: Hangul, other
alphabets, accented letters, emoji. **Nothing says so on the screen.** For an
hour a dropped keystroke showed "Please type in English." over its field (the
start screen still has its own note for the name); the owner asked for that
to go the same day, so the filter is silent: do not add a note back. The
fields have `lang="en"`, which is a hint to the keyboard and nothing more: no
attribute can make a phone switch keyboards.

- Only typing is filtered. A draft or a published card from before that has
  other characters in it is shown as it is (a draft loses them the next time
  its field is typed in). Cards from other people are never changed.
- The limits did not change: an answer is 80 characters, a paper title 200
  (`LIMITS`; name 30, affiliation 40, contact 60, about 60).

**Checked** (offline): unit tests (62, three new for `englishOnly`),
`card-prompts.cjs` (53 checks: no line under the button and the page ending
40 under it, no line in any of the three question lists, Korean /
mixed / pasted text dropped without a note and without anything moving,
smart punctuation kept, for the answers and the title), `card-flip.cjs` (34: no subtitle, no
name or type, the text block's height), `devices.cjs`, `my-card` (it needs
the path to `jsQR.js` as its argument, or its four QR checks fail),
`shared-card`, `result-buttons`, `nav-arrows`, `back-button`,
`collection-type-info`, `demo-shortcut`, `start-input`.

**Not checked**: a real phone's Korean keyboard. Desktop Chromium's
`insertText` stands in for it; an IME composes a syllable in the field before
committing it, and the start screen's name has used the same filter since
2026-11-30 without a complaint, which is the only evidence there is.

**Figma.** The five screenshots that show these changes were made again with
`capture-card-flow.cjs` and put on their frames in place (§12's way):
`124:270` 3-card setting (now 1484 tall), `205:158` empty (1399), `205:159`
question list (1182), `205:160` and `205:161` the two backs. The three
resized frames kept their top-left corner, so the section has a little more
space under each; nothing overlaps. The owner did not ask for this refresh:
it keeps the pictures they review from in step with the build. The images
they replaced are §12's (the Figma version history has them). Afterwards the
app was built without the placeholder server again.

**The device check is quick now** (the owner found the waits too long).
`devices.cjs` used to go device by device and photograph every page: about
twelve minutes, after every layout change. It now checks four devices at a
time and takes pictures only with `--shots`: the same 1832 checks in about
two minutes. `--pages=card,my-card` runs only the pages that changed (all 16
devices, about 15 seconds a page) and `--quick` six devices that span the
extremes. The rule in `CLAUDE.md` changed with it: after a layout change run
it for the changed pages; the whole matrix is for changes to `<Stage>`,
`.stage` or `viewport.ts`, and once before a hand-over. The e2e README has
the commands. Nothing about what is checked changed.

## 14. Both sides in one saved image; my card follows the account (2026-12-03)

**A long-press on my card saves both sides.** On `/card/mine` the image laid
over the card (what the phone's "Save image" takes) used to be the face being
looked at. It is now one PNG with the front above the back, 16 card px apart,
nothing behind them (1107×2634 at 3×): `stackImages()` in `lib/share.ts` puts
the two `cardImage()` renders on a canvas. Both faces carry that same image
and show their own end of it (`object-fit: cover`, `object-position` top /
bottom), so the page looks as it did. The front alone is shown first (it is
ready sooner) and is all a card without a back has. The hint under the card
still says "Long-press to save".

- Stacked, not side by side, because the game is played on phones and a tall
  image shows both cards large there; the owner did not say which. A
  transparent gap, like the card's own corners: a gallery shows it white or
  black.
- Not checked on a real phone: that the long-press menu of iOS / Android
  saves the whole file of an image that is shown cropped. Desktop Chromium
  does, and the file is the `src`, so it should.

**"Played, but no card" on a second device.** The owner made a card on a PC,
logged in on a phone with the same name and password, and the phone showed
the game as played but the card as not made. The cause was neither a stale
page nor a conflict: **the card was never downloaded**. `save_card` puts the
card on the account, but `login()` only returns the progress (scene and
answers), and `get_card` needs the short id, which only the device that
pressed "create my card" had (`cardLink` in localStorage). So every device
except the one that made the card showed "Create Shareable Card". (Making it
again there re-published it under the same id, overwriting the first one.)
It looked intermittent because a device that had made the card for that
account earlier still had its own copy.

The fix:

- Migration **`supabase/migrations/20261203000000_my_card.sql`**:
  `get_my_card(p_token)` returns the account's own card and short id (bearer
  token, `security definer`, like `save_card`). **The owner has to run it in
  the SQL editor.** Until then the call fails, `fetchMyCard()` returns null
  and everything is as before.
- `lib/sync.ts` `fetchMyCard()`; `lib/collect.ts` `adoptServerCard()` (the
  server's card becomes this device's settings, `settingsFromCard()` in
  `content/card.ts`, and its link) and `findMyCard()`.
- **At login** (`/`, START) the card is fetched right after `login()`, while
  the art preloads, and replaces what the device has: the server's card is
  the published one, so a login always shows it, also after an edit made
  elsewhere. A draft typed on this device and never published is lost at the
  next login (only if the account has a published card).
- **On the result**, a device that shows no card asks once more
  (`findMyCard()`): the card may have been made elsewhere since it logged in.
  A device that already shows a card is not touched there, its settings may
  be half-edited.
- The collection was already on the server (§4); it is still only fetched on
  `/cards`, so the count on "my card collection (n)" can lag until that page
  is opened. Not changed.

**Checked**: unit tests (65; `settingsFromCard` round trips), `card-flip.cjs`
(36: the saved image's size, that both faces use it, what is in each half),
`my-card`, `card-prompts`, `shared-card`, `result-buttons`, `start-input`,
`demo-shortcut`, `back-button`, `devices.cjs --pages=start,result,my-card,shared-card`.
New: **`card-restore.cjs`** (15 checks) plays the server for two browsers: a
card made on the "PC" shows on the "phone" after login (result button, both
faces, QR link, settings), an edit on the phone reaches the PC at its next
login over a draft, a device finds a card made since it logged in, another
account gets nothing, and a server without `get_my_card` behaves as before.
It needs the build with a placeholder Supabase URL, like
`capture-card-flow.cjs`.

**The SQL was run on a local Postgres 16** with the six earlier migrations
(stand-ins for what Supabase provides: roles `anon` / `authenticated`, schema
`auth`, pgcrypto in `extensions`), as role `anon`: a second login gets the
card and its id back, the same card as `get_card(id)`; an edit keeps the id;
an unknown token, another account under the same name and an account without
a card get no row; `anon` still cannot read `accounts`; running the file
twice is harmless.

**On the owner's project**: the owner ran the file the same day and reported
that "share my card" now shows after a login. (Should "Create Shareable Card"
show there again, look for `[supabase] get_my_card failed` in the console:
the function is missing.) Real phones: not checked by us.

The owner reported it again the same day as "made the card, switched the PC
off, opened the link, logged in: the result is there but it says Create
Shareable Card". Same cause, also on the same computer when the address
differs: the card was in localStorage, which is per browser **and per
address**, and every branch has its own Vercel preview address.

## 15. New question lists; two answers, no third (2026-12-03)

The owner confirmed §14 on the real server ("share my card" shows after a
login; `20261203000000_my_card.sql` **is applied**), then replaced the
questions of "get to know me" and took out "add one more question".

**The lists** (`content/card.ts`), the owner's wording word for word:

- HCI research (6): favorite paper / researcher, the paper rejected most
  often, the most desperate recruiting, the CHI ’27 session, the routine when
  stuck, the first thing after submitting.
- Beyond conference (5), sentences to finish: "I geek out about / I go crazy
  for…", "The thing I’m most excited to do in Pittsburgh is…", "Teach me
  something about…", "I’d love to find a research buddy who…", "The app or
  service I’m having the most fun with lately is…".

The second list was "icebreaker"; its name on the screen is now "beyond
conference" (the owner's heading). In the code the kind is still
`"icebreaker"` and the list `ICEBREAKER_PROMPTS`: renaming them changes
nothing a player sees. The empty second slot says "pick a question".

Decisions that were mine, tell the owner if they come up:

- **Ids.** A question that is the same one reworded kept its id (`session`,
  `after-chi`, `geek`, `pittsburgh`, `teach-me`): its answers still fit. The
  others are new (`favorite`, `rejected`, `desperate`, `stuck`, `buddy`,
  `app`).
- **The 15 questions that left the lists are in `RETIRED_PROMPTS`.** A card or
  a save that answered one still shows it, in the words it was answered in;
  the lists do not offer it, and picking a new question replaces it (the
  answer stays in the field). Dropping them instead would have emptied the
  back of every card made so far.
- **The voice.** The first research questions were written in the first
  person for the card ("Who’s my GOAT HCI researcher?"). The new ones are the
  owner's text and say "your"; the back shows them as they are, so it reads as
  a question put to the card's owner.
- **"…" on the back.** Silkscreen draws U+2026 as a low dash, so the back
  shows the sentences with three full stops (`CardBack`). The settings screen
  and the lists (Jersey 25) show the real character.

**Two answers.** `SLOT_KINDS` has two slots and `REQUIRED_SLOTS` is gone: a
card has both answered or none. Gone with the third: the "+ add one more
question" button, "remove", the list with both lists under headings, "You can
add one more." in the hint, and the page's two heights. `CARD.h` is 1338;
the paper title and the button are 146 higher (35 under the second slot, as
"get to know me" is under the pills). The hint is one sentence that still
wraps, so its two lines are balanced (`text-wrap: balance`) rather than
leaving "it." alone on the second.

- A save with three answers opens with its first two; a card that was
  published with three shows its first two (`parsePrompts` stops at
  `PROMPT_SLOTS`). Nothing on the server was changed: the third answer is
  still in the stored card until its owner makes the card again.
- The back has more room: the worst case (the two longest questions, two
  80-character answers of wide letters, a 200-character title) now fits at
  15px with answers at 16.7px on the phone; it was tighter with three.

**Checked**: unit tests (66), `card-prompts.cjs` (48: both lists word for word
and in order, two slots and no way to a third, every question in two lines of
its slot, older saves), `card-flip.cjs` (37, with a card of the first lists
and three answers), `my-card`, `shared-card`, `nav-arrows`, `result-buttons`,
`demo-shortcut`, `collection-type-info`, `start-input`, `back-button`,
`devices.cjs --pages=card,my-card,shared-card,collection` (620), and with the
mock server `card-restore.cjs` (15) and `capture-card-flow.cjs`.
`edit-rescan.cjs` needs the real server (`.env.local`), which this
environment does not have: not run.

**Figma.** The screenshots that show these changes were made again and put on
their frames (§12's way; the owner did not ask, it keeps the pictures they
review from in step): `124:270` and `205:158` (3-card setting, filled and
empty, now 1338 tall), `205:160` and `205:161` (the two backs), and two new
frames for the two question lists, `222:150` (HCI research) and `219:150`
(beyond conference), under the old list in the same column.

**A mistake made and undone there, so it is not made again.** The old
question-list frame `205:159` had nine grey dots on it that the owner had
drawn next to questions (ellipses inside the frame). I resized that frame and
replaced its picture with the new list before looking inside it; the check
after the upload showed the nine children. It was put back at once: 1182
tall, its name, and the §13 picture again (the file was still in
`scripts/e2e/out/flow/`), the dots where they were (they were never moved or
deleted, two of them were clipped for a few minutes). The new list went on a
frame of its own. **Before changing a frame in the owner's file, list what is
in it**; `docs/FIGMA_MAP.md` says so too, and marks `205:159` as the owner's.

## 16. A seventh research question, no hint, "submission", and the programme search (2026-12-03)

Four things the owner asked for in one message.

**1. One more HCI research question**: "What did you major in before getting
into HCI?" (`major`, the seventh of `RESEARCH_PROMPTS`, at the end). It fits
its slot in two lines like the others; the list of seven still fits the
screen.

**2. "Pick a question from each list and answer it." is gone** from under "get
to know me". The first slot's line ("HCI research") follows the title 10px
under it; everything below moved up 51px: slots at y677 and y823, the
submission's title at 972, the button at 1182, `CARD.h` 1287. `Hint` lost its
`balance` prop (that sentence was its only user). The hint of the submission
section stays; the owner did not ask for it to go.

**3. "My CHI’27 paper" is "my CHI’27 submission"**, since it may be a poster,
a workshop, a demo: the section title, its hint ("Presenting? Add your
submission and invite people to your session."), and on the back of the card
"my CHI’27 submission: come to my session!" (two halves that each stay whole,
so the line breaks after the colon where it is too long) and the band of a
back with only a title. **The stored field is still `paper`** (device, server,
card links): renaming it would lose the titles of the cards that exist.

**4. The title is looked up in the conference programme while it is typed.**

*The data.* The owner pointed to the programme feed of the CHI Digital
Experience Competition: one JSON file per edition at
`https://chidigitalexperience.org/data/<edition>/latest.json`, no key, with a
`version.json` beside it; CHI 2026 is frozen, real data, and CHI 2027 comes in
April 2027 at the same URL and shape (`schemeVersion: 7`: `contents` with
`title`, `typeId`, `authors[].personId`, `source`; `contentTypes`; `people`
with `firstName` / `middleInitial` / `lastName`). The owner asked for 2026 as
the demo.

The game does not load the feed (12 MB). `scripts/data/build-submissions.mjs`
reads `version.json`, takes the programme from the immutable revision file it
names (as the feed asks), and writes `public/data/chi-submissions.json`: per
submission its title, its kind in the feed's own words ("Paper", "Posters",
"Workshop", "Interactive Demos", …) and its authors' names. 2,755 submissions
of CHI 2026, 0.5 MB (about 0.2 MB gzipped), one a line so that a later
programme changes few lines.

- Only what was submitted: contents whose `source` is `"SYS"` are left out
  (keynotes, award talks, and 18 second copies of posters). In 2026 every
  submission has `source: "PCS"`; 2025 and the sandbox feed have the same two
  values (the sandbox also `"SANDBOX"`), so the rule is "not SYS". The script
  stops if it finds fewer than 100, which would mean the feed changed.
- A title is in the list once per kind: five papers are also demos, and both
  are listed.
- **For CHI 2027**: `node scripts/data/build-submissions.mjs chi2027`, commit
  the file. Nothing else names the edition. (Here, behind the proxy, Node's
  `fetch` needs `NODE_USE_ENV_PROXY=1`; `--file programme.json` builds from a
  downloaded copy.)

*The licence* is CC BY-NC-SA 4.0. What it asks and where that is:

- Attribution, somewhere visible: the feed's own line, "Programme data © ACM
  CHI 2027, licensed under CC BY-NC-SA 4.0." (`/data/LICENCE` gives this line
  for every edition, 2026 included), under the suggestions of the search
  (`ATTRIBUTION` in `lib/submissions.ts`). It is there as soon as the search
  opens; with a full list of suggestions it is at the list's end.
- ShareAlike for a derivative of the data: the JSON file carries the feed's
  `cc_licence` field and the attribution, and the README says the file is under
  that licence, apart from the code.
- NonCommercial: the game is not commercial. **If that ever changes, the file
  and the search have to go.**

*The search* (`lib/submissions.ts`, pure and unit-tested). Text is compared
folded: lower case, accents off ("Dörrenbächer" is found by "dorrenbacher"),
punctuation as spaces. Every typed word has to start a word of the title or of
an author's name. A title that begins with what was typed comes first, then
one that has the words in a row, then apart; a title before an author; of
equals the shorter title. Two letters are needed; eight suggestions are
listed (`MAX_RESULTS`), the player types on rather than scrolls. All 2,755 are
searched on every letter (about 1.5 ms a search here).

*The screen.* The title's box on `/card` is a button now (a magnifier in its
corner, "Type your title or name" while it is empty, the title in three lines
once there is one). It opens `<SubmissionSearch>`, a popup rendered into
`<body>` like the question list, but **at the top of the screen**: the field
is under the title bar and the suggestions under the field, so they are above
the phone's keyboard, which takes the bottom. Each suggestion is the title
(three lines at most), then its kind and authors in one line; when the author
who was searched for is far down a long author list they are written right
after the first ("Tae Soo Kim, … Juho Kim").

- Tapping a suggestion closes the search with the programme's title.
- **What is typed is the title all along** (it shows in the box behind), so a
  submission that is not in the programme is simply typed, and "done" (Enter),
  the x, a tap outside or Escape close the search with it. This matters for
  the demo: nobody's CHI 2027 submission is in the 2026 programme.
- Before anything is typed, the submissions with an author of the card's own
  name are offered (every word of the name, whole words; a name of one word is
  too little to go by). The owner asked for the search to find "my submission"
  by itself; this is the part of that which needs no typing.
- Opened again, the title is selected: typing replaces it.
- Dragging the list takes the cursor out of the field, which puts a phone's
  keyboard away and shows the rest of the list (the popup cannot know how tall
  the keyboard is: `viewport.ts` deliberately keeps `--vh` still while a field
  has the focus).
- The file is fetched when `/card` opens, so it is there by the time the box
  is tapped. If it cannot be had the list of suggestions stays empty, the
  title is typed, and the next visit tries again.

Decisions that were mine, tell the owner if they come up:

- **A programme title is kept in English characters** (`cardTitle`), like a
  typed one: the owner's rule for this field. 23 of the 2,755 titles change:
  12 have a no-break hyphen (written "-"), 7 an accent or a sign ("é" → "e",
  "×" → "x", "≠" → "!=", "²" → "2", "µ" → "u", "ﬀ" → "ff"), 2 have Chinese
  characters, which are left out ("God-Saeng (God生)" → "(God)", "留白
  (Liubai) at…" → "(Liubai) at…"), and 2 are too long (next point). The
  list shows the titles as the programme prints them.
- **Two titles are longer than 200 characters** (`LIMITS.paper`); they end at
  a word with "…". Raising the limit means checking the back of the card
  again.
- **The card does not say what kind of submission it is.** The search shows
  the kind so that the right one can be picked; the card keeps only the
  title, as before. Showing "Poster" on the back would be a new stored field.
- **The wording** of the hint, of "Type your title or name" and of the
  popup's title is mine (the owner gave the word "submission").
- **The kinds are the feed's names as they are**, plural or not ("Paper",
  "Posters"): nothing to keep in step when the 2027 feed names them
  differently.

**The environment.** `chidigitalexperience.org` was not reachable from the
cloud session; the owner approved adding it to the "HCIrti" environment's
allowed hosts. Only the build script needs it, not the game.

**Checked**: unit tests (81; `lib/submissions.test.ts` has the search, the
titles for the card, and the real file: its licence fields, every title in a
form the card can keep, a sample found by its first words),
`card-prompts.cjs` (66: the seven questions, no hint and the page 1287 tall,
the search by title, by author and under my own name, a title that is not in
the programme, English only, the three ways to close, and without the
programme file), `card-flip.cjs` (37), `my-card` (14), `shared-card` (14),
`nav-arrows`, `result-buttons`, `back-button`,
`devices.cjs --pages=card,my-card,shared-card` (520; on every phone the
popup is inside the screen and, with a keyboard of 336px up, its field and
first suggestion are above it), and with the mock server `card-restore.cjs`
(15) and `capture-card-flow.cjs`.

**Not checked: a real phone.** Headless Chromium has no on-screen keyboard;
the device check shrinks the page instead, which is what Chrome on iPhone and
in-app browsers do. On Safari and Android Chrome the keyboard covers the page
without shrinking it, and the popup is built for that (top of the screen,
drag to put the keyboard away), but nobody has seen it there yet. Worth one
look on an iPhone and an Android phone: tap the box, type three letters, tap
a suggestion.

**Figma: not refreshed this time.** The screenshots on the frames of §12
(`124:270`, `205:158`, `222:150`, `205:160`, `205:161`) are the build of §15:
they still show the hint, six research questions and "my CHI’27 paper". The
owner draws on those frames (§15's dots) and did not ask for new pictures, so
they were left alone and the new ones were sent in the chat instead.
`capture-card-flow.cjs` makes them, with one more:
`3-card-setting-submission-search.png`, which has no frame yet. If the owner
wants them in the file: same way as §12, and look inside each frame first.
(They asked: all of them were made again in §19.)

## 17. Result explanation: a card per axis, swiped sideways (2026-12-03)

The owner sent a sketch of `/result/explain` ("2-1"): on top a card that is
swiped sideways with the explanation of one axis, under it only the questions
of that axis. The sketch was "the feel of the layout" only; the alignment was
to be made neater, the picked choice needs no "my pick" label, and the words
and pictures come from the Flow page's section **"결과 설명"** (`226:185`).

**What the page is now.** Under the header ("<<", "result explanation"; the
line "How each of your answers counted" is gone, the sketch has none):

- **A strip of four cards**, one per axis in the order of the type code. A
  card has the axis's title in its colour, the votes of its two poles around a
  "vs" ("Tech 1 vs 4 People": the winner in ink with its count in the axis's
  colour, the other grey), the description in two lines beside the picture,
  and four dots (the lit one in the axis's colour).
- **Under it the questions that vote on the axis whose card is shown**, flat
  on the page (no white cards): the number of the question in the story (so
  Q1, Q4, Q8, Q10 under the first card), "×2" when it counts twice, what was
  asked, and the choices, each with **its pole of this axis only**. The pick
  is in a white box outlined in the type's colour; nothing is written on it.
- "back to my result" at the end, as before.

A question whose choices name two poles is under both of their axes (Q1 under
"Where to Start" and "How to Argue"): four questions per card, whose votes add
up to the card's five. The summary card with the type code, the "i" button and
its popup of the four axes are gone: the cards say what the axes are. (The
popup's texts, the poles' `description` in `content/axes.ts`, are shown
nowhere now; they stay as the record of the Figma notes they came from.)

**The words** are the section's text (`226:186`), one line per axis, "T/P:
Where to start. from a new capability, or a human need.": the title up to the
full stop, the rest broken at its comma (`EXPLAINERS` in
`src/content/explain.ts`; `explain.test.ts` holds the section's four lines and
compares). One letter differs: the section has "Where to start", the owner's
sketch "Where to Start", like the section's other titles ("What to Aim for",
"How to Argue", "Where to Contribute"); the page follows the sketch.

**The pictures** are the section's four, crops of one sheet (image fill
`a6c8d390…`, 2172×724): one character running from START to GOAL.
`scripts/assets/build-explain.py <sheet.png>` cuts each as its Figma node
crops it, down to what is drawn, and saves it at half the sheet's size as
lossless WebP in `public/explain/` (three times the size the card draws it
at). All four end on the sheet's ground line (the script stops if they do
not), so in the cards the character stands in one place, at one size, on the
last line of the description. Get the sheet with the Figma MCP
`download_assets` on one of the pictures (→ rawImages).

**How it turns.** The strip is a plain sideways scroller with CSS scroll
snapping, each card a whole frame wide (so the next one is out of sight and no
card is ever cut by the edge of a wide screen). A finger swipes it as it
scrolls anything; the card in the middle decides the list (`onScroll`), which
fades in (`.swap-in`, not under reduced motion). The dots are buttons; from a
dot the left and right arrow keys turn the cards too. A mouse cannot swipe a
scroller, so it drags the strip: snapping is let go while it does and comes
back when the strip has come to rest (40 frame pixels turn the card, less
falls back). Nothing is sized from the window; the mouse's travel is turned
into frame pixels by the strip's own scaled width. The four cards are one
height (`EXPLAIN.art`: the row is as tall as the tallest picture), so the list
does not move when the card changes. Left and opened again the page starts
from the first card (Next keeps it alive while hidden).

**One column** (`EXPLAIN` in `content/layout.ts`; the check measures it): the
card and the outline of a pick are 25 from the frame's edges, like the pills of
the card settings; what is written in them is 15 further in, so the
description starts where the choices do (x40) and the picture ends where their
column does (x362); the title, "vs" and the dots are on the card's middle; a
question starts at the card's edge.

Decisions that were mine, tell the owner if they come up:

- **Which picture goes with which axis.** START with "Where to Start" is the
  sketch's. The others by what they show: the "?" and the target with "What to
  Aim for. a solution, or a deeper question", the chart and the magnifier with
  "How to Argue. through evidence, or interpretation", GOAL with "Where to
  Contribute". That is also the order of the sheet and of the layer names
  (image 148 … 151). On the canvas the two middle pictures stand the other way
  round (chart second); if that was meant, swap the two `picture` lines in
  `EXPLAINERS`.
- **A choice shows only its pole of the axis on screen**, not its other one
  (the sketch, made from the old page, still had both). The list is there to
  show where the card's votes come from; the other pole is under its own card.
- **The numbers are the story's** (Q1 … Q11), so a question has one number on
  both cards it is under; a list therefore skips numbers.
- **The titles and winning counts are a deeper shade of the axis colours**
  (`AXIS_TEXT`): the cell colours are too light to read as text on white (the
  green most of all). Tags and dots keep the cell colours.
- **The description is grey in both lines**, as in the sketch; the half that
  is the player's pole is not marked.
- **The mouse drag and the arrow keys**: not asked for; the owner tests on a
  PC, where a card that only a finger can turn would look broken.

**Checked**: unit tests (85: the section's words, a picture per axis that
fits its row, the questions per axis and that their votes are the axis's
five), `result-explain.cjs` (194: each card's title, votes, description and
picture; only its questions, numbered as in the story, one pick outlined, one
tag per choice and no "my pick"; the column's measurements; swipes with real
touch events, a short drag that falls back and a flick that turns; the dots;
back and in again; on a desktop the mouse drag, Tab and the arrow keys),
`devices.cjs --pages=explain,result` (288), `result-buttons`, `nav-arrows`,
`back-button`, and with the mock server `capture-card-flow.cjs` (it now takes
the three other cards too: `2-1-result-explanation-aim.png`, `…-argue.png`,
`…-contribute.png`).

**Not checked: a real phone.** The swipe is the browser's own scrolling and
snapping, which Safari and Chrome on phones have had for years, but the check
ran in headless Chromium only. Worth one look on an iPhone: swipe the card,
watch the list change, tap a dot.

**Figma: not refreshed.** The picture on frame `205:154` ("2-1 (result
explanation)") is still the page of before; the owner did not ask for a new
one and the screenshots went into the chat. The section "결과 설명" was only
read. (Refreshed in §19; that frame is no longer in the file.)

## 18. "Pick a question", "come to my session!", and the collection's "<<" (2026-12-03)

Three small things the owner asked for in one message.

**1. Both slots of "get to know me" say "pick a question"** before a question
is picked (the first said "pick a research question"). The line over the slot
("HCI research", "beyond conference") already says which list it is. One
constant, `PICK` in `app/card/page.tsx`, which is also the title of the list
that opens.

**2. On the back of a card the submission's title is under "come to my
session!" alone**: "my CHI’27 submission:" before it is gone (my card, a
scanned card, the saved image: all `CardBack`). A back with only a title (a
card made before the questions) had a two-line band, "my CHI’27 submission" /
"Come to my session!"; it is one line now, "come to my session!", at the
height of the "get to know me" band (`BAND.tall` is gone), which gives the
title 16px more. The card settings still call the section "my CHI’27
submission": only the back was asked about.

**3. The collection's "<<" goes back to where the collection was opened
from.** It always went to my card, also when "my card collection" had been
pressed on the result, which is what the owner found odd. Now:

- opened with the result's button → "<<" is "Back to my result" → `/result`;
- opened with my card's button or the scanner's → "Back to my card" →
  `/card/mine`, as before.

The door is remembered in the store (`collectionFrom`: `"result"` | `"card"`,
set by those buttons; `"card"` to begin with, for another account and after
sign-out), so it holds while the collection is used: result → collection → a
card → "my card collection" → "<<" still goes to the result, and so after a
reload of the collection. The last door decides. A card scanned in the app
sets `"card"` (the scanner is my card's: its own "<<" goes there), so from a
scanned card the collection leads back to my card. A card opened by a link
changes nothing: the collection then goes back to whichever of the two was
last, and both are places the player knows. The phone's own Back is the
browser's history, as before.

Why the store and not `/cards?from=result` (the way the scanner tells `/c`):
the address is lost at the first "my card collection" pressed on a card of the
collection, which is the most common way back to it.

**Checked**: unit tests (85), `nav-arrows.cjs` (17: the two doors, the round
by a card, a reload, the last door, by the scanner), `card-flip.cjs` (38: the
back with answers and with only a title, nothing left of "submission" on
either), `card-prompts.cjs` (66), `shared-card`, `my-card`, `result-buttons`,
`back-button`, `collection-type-info`, `demo-shortcut`,
`devices.cjs --pages=card,my-card,shared-card,collection` (664).

**Figma: not refreshed**, as in §16 and §17: the screenshots on the frames of
§12 still show "pick a research question" and "my CHI’27 submission: come to
my session!". (Refreshed in §19.)

## 19. A card's submission opens in the ACM Digital Library; new screenshots in Figma (2026-12-03)

Two things the owner asked for in one message.

**1. The submission on a card is a link.** On the back of a card (my own on
`/card/mine`, someone else's on `/c`) a tap on the submission's title opens
the submission in the ACM Digital Library, in a new tab.

- **Where the address is from.** The programme feed has it per submission
  (`addons.doi.url`, "Open in ACM DL", `https://doi.org/10.1145/…`).
  `build-submissions.mjs` keeps the DOI as a fourth entry of a row
  (`[title, kind, [authors], "10.1145/…"]`; three entries without one). CHI
  2026: 2,719 of 2,755 have one, the 36 "Journals" entries do not. The file
  is 564 KB now (230 KB gzipped).
- **Nothing new is stored on a card.** The link is looked up when the card is
  shown: `submissionLink(index, title)` in `src/lib/submissions.ts` finds the
  programme title that the card's title *is*, whole, compared the way the
  search compares (`fold(cardTitle(…))`). So a card made before today has its
  link, a title typed out in full links like one picked from the suggestions,
  and when the 2027 programme replaces the file the links follow. A paper
  that is in the programme a second time as an "Interactive Demo" (six in CHI
  2026: one title, two DOIs) links to the paper. A title that is not in the
  programme, one that is only part of a programme title, and a Journals
  entry stay plain text, as before.
- **On the card.** `FlipCard` asks for the link (`useSubmissionLink`, with
  `loadSubmissions()`: the list the card settings fetch, once a visit) and
  hands it to `CardBack`, which draws the title as
  `<a target="_blank" rel="noopener noreferrer">`, underlined in the type's
  colour. The underline is the only sign that it can be tapped ("Open in ACM
  DL", the feed's words, is its tooltip); no icon, no extra line, the back is
  for the answers (§13). Its `onClick` stops the tap before it reaches the
  card, which would turn. The face that is not up is `inert`, so the link
  cannot be reached from the front.
- **My own card** has the saved image over each face (§14). The link is
  lifted over the image (`relative z-[1]`; nothing between it and the face
  makes a stacking context, keep it so) and is see-through there (`covered`):
  the image under it already shows the title, underlined, and drawn twice it
  would look bolder. The image is made again once the link is known (`shown`
  has it), so the saved PNG has the underline too. A long-press *on the
  title* is now a long-press on a link (the browser's own menu for links);
  everywhere else on the card it saves the image as before.
- **Only a DOI becomes an address.** `parseSubmissions` takes the fourth
  entry only if it is a DOI (`DOI`), and the address is always
  `https://doi.org/` + that. Without the file (offline, a failed request)
  the title is plain text.

**2. The Figma screenshots are those of this build** (the owner asked; §16,
§17 and §18 had left them). `capture-card-flow.cjs` (mock build), then
`upload_assets` per frame, as in §12. What was in the section first:

- `217:166` "2-1 (result explanation)" is the owner's sketch of §17 (their
  layers): left alone. The frame the built page was on (`205:154`) and the
  owner's dotted question list (`205:159`) are no longer in the file.
- New pictures on the 13 frames and tiles that hold only an image: loading,
  result (two tiles), card setting (filled, empty: both frames 1338 → 1287
  tall), the two question lists, my card (front, back), scanner, scanned card
  (front, back), collection.
- Six new frames in free space of the section (`docs/FIGMA_MAP.md` has the
  table): the result explanation's four cards with their questions
  (`240:150` … `240:153`, a 2×2 block right of 4-4), the submission search
  (`240:154`, under the question lists) and the back of a scanned card whose
  submission is a link (`240:155`, under 4-3 back; "Jin Ahn", a sample card
  the capture script adds after the collection is shot, with a CHI 2026 paper
  title from the demo data). The section itself was not resized.

**Checked**: unit tests (91: the link for a picked title, a typed one, a cut
one, the paper before the demo, nothing for the rest; every DOI of the file
its own, every title of the file leading to it), `card-flip.cjs` (54: the
link on `/c` with answers and with only a title, new tab at the DOI, the card
does not turn, Enter, a tap beside it turns; on `/card/mine` over the image,
see-through, the saved image underlined; no link for a title that is not in
the programme), `shared-card`, `my-card`, `card-prompts`,
`devices.cjs --pages=my-card,shared-card`, and on the mock build
`card-restore` and the capture. `doi.org` is answered by the script: no DOI
was opened from here.

**Not checked**: a real phone. Worth one look on an iPhone and an Android
phone, also from inside an in-app browser (KakaoTalk, Instagram): tap the
title, the paper opens, come back, the card is still on its back.

## 20. NEXT>> on 7-1 and 9-1, a quicker 8-1, no Vercel Toolbar (2026-12-03)

- **7-1 and the second 9-1 wait for NEXT>>.** The owner added the button to
  both frames (`241:234` at 269,802; `241:236` at 269,798), so the two screens
  are `advance: "next"` (they moved on by themselves after 1.7 s). Nothing
  else on them changed. `BUBBLE_BEAT` had no other user and is gone.
- **8-1 moves on sooner.** The first flight screen (`8-1a`, the plane flying
  in, no NEXT>>) stayed for 1400 ms; it is 600 ms now: the dip from 7-2 takes
  500 of them to clear, so the plane starts gliding to its place on the next
  screen almost as soon as it is seen. The number is mine (the owner said
  "faster than now"; the frames have no prototype timing): `durationMs` of
  `8-1a` in `story.ts`. The glide itself (`MOVE_MS`, shared with the
  camera pans) is as it was.
- **The flight frames were renamed in Figma**: 8-1 (`147:98222`), 8-2
  (`147:98215`, was the second 8-1), 8-3 (transition) (`146:53847`, was 8-2).
  The screen ids are still `8-1a`, `8-1b`, `8-2`: they are saved with a
  player's progress and the tests go by them, and nobody asked for new ones.
  The `figma` field of the three screens and `FIGMA_MAP.md` say which is
  which.
- **Vercel Toolbar.** The floating button the owner saw on the phone is what
  Vercel adds to preview deployments for people signed in to Vercel.
  `globals.css` hides its element (`vercel-live-feedback`). That could not be
  tried here (the toolbar only exists on Vercel, and vercel.com is not
  reachable from the session): if it still shows, the switch is in the Vercel
  project, Settings → Vercel Toolbar (off for Preview and Production), or
  the environment variable `VERCEL_PREVIEW_FEEDBACK_ENABLED=0` for Preview.

**Checked**: typecheck, lint, unit tests, `play-offline.cjs` (the whole game
once, NEXT>> on the two screens). The card pages were not touched, so their
scripts were not run (the owner asked to keep the checks to what changed).

## 21. Start screen: three lines that take turns, two of them counted live (2026-12-03)

The owner redrew the start screen in Figma: three frames, 시작화면-1
(`146:34082`), -2 (`236:216`), -3 (`241:240`), alike but for a two-line text
between the logo and the hero. Asked for: the text changes every 4.5 seconds
with a little animation; the second is the number of players who got as far
as their result, the third the number of cards in everybody's collections,
both counted from the data as it is.

- **The lines** are `taglines()` in `src/content/start.ts`, the frames' words:
  "One field, many lenses. / Find yours and connect!", "N people at CHI’27 /
  have discovered their type!", "N cards have been / exchanged at CHI’27!".
  Pixelify Sans Regular 24 on 36 (the font now loads weight 400 too), `#a595ca`
  with the number and its noun in `#8f5ffd`, centred in a box at y 219
  (`START.tagline`). The logo moved up (y 91.5) and the hero down a little
  (y 264) with the frames; the pills and START are where they were.
- **The turn**: `<Taglines>` in `src/app/page.tsx`, one line every
  `TAGLINE_MS` (4500). All the lines lie in the same box; the one that is up
  has `data-state="in"`, the one it replaced `"out"` (`.tagline` in
  `globals.css`): the old one fades out upwards in 280 ms, the new one fades
  in from 8 px below in 520 ms, 160 ms later. Under `prefers-reduced-motion`
  the line just changes. The animation's numbers are mine ("살짝").
- **The numbers**: `get_start_stats()` (migration
  `20261203000100_start_stats.sql`, `security definer`, no table opened to
  anon) → `fetchStartStats()` in `sync.ts`. `players` = accounts with a
  `type_code`, the same count as the result page's total; `cards` = rows of
  `card_collections` whose card still exists, so a card kept by three people
  counts three times ("the sum of what everybody saved"). Asked for when the
  screen opens and again once a round (13.5 s, `STATS_REFRESH_MS`) while the
  page is in front, so a count on screen is never older than one round;
  no websocket, the screen is not looked at for long.
- **Decisions that are mine** (the frames show "0 people" / "0 cards" as
  placeholders): a line whose number is 0 or unknown is left out, so without
  a server, before the migration is run, or before anybody has a result, the
  first line stays alone and nothing turns; after an answer that failed the
  server is not asked again until the page is opened again; "1 person … has",
  "1 card has been"; thousands with a comma.
- **The test accounts count too** (`Type XXXX`, `E2E …`, see
  `scripts/e2e/README.md`): delete them before the event, as for the result's
  statistics.

**Checked**: typecheck, lint, unit tests (`start.test.ts`),
`scripts/e2e/start-taglines.cjs` (new, 15 checks: the three lines 4.5 s apart
in the frames' place and colours, the fade, the numbers and their refresh,
reduced motion, no answer; it plays the server itself and needs the build
with a placeholder Supabase URL, like `capture-card-flow.cjs`),
`devices.cjs --pages=start` (241), `start-input.cjs`. **Not checked**: the
real server (the SQL has not been run on it from here; it was read against
the tables of the earlier migrations) and a real phone.

## 22. For screen readers: the story told, pages announced, how cards change hands (2026-12-03)

The owner asked what could be done for blind players using a screen reader,
without a new screen or mode. Everything here is unseen text and markup on
the screens that exist; nothing looks different.

**What a screen reader had before** (the accessibility tree of every screen
was printed): the texts, the buttons and the fields were there, but a new
play screen was not said (and after an answer the focus was nowhere), the
pictures said nothing (places, who speaks, the three screens with no text),
the music switch came last on every page, all pages had one title and going
from one to another was silent.

- **The story is told** (`spoken()` in `content/story.ts`): one paragraph a
  play screen, in this order: "Question N of 11." when the counter changes,
  what passed by itself just before (the walk, the plane), the place and the
  picture where they change, every bubble with who says it, the caption,
  "Choose one of N answers." on a question. The data is in `SCENARIO`:
  `place` and `picture` on the screen where they change, `speaker` on every
  bubble ("You think", "The lab member says" …). **The descriptions are
  mine**: the owner asked me to write them (from the built screens); they are
  the only copy in the game that is not from a Figma frame. A new or changed
  frame needs its `picture` (and `place`); `story.test.ts` fails when a
  background or a set of characters appears with none. Taken up in the middle,
  or after Back (`follows()`), a screen says its place and picture again.
- **How it is said** (`<Told>` in `app/play/page.tsx`): the paragraph is
  `[data-told]`, unseen (`.told`: transparent text) and lying over the
  picture down to the first button, so a finger exploring the screen finds
  the story where the picture is, and never over a button. A new screen is
  told once: if the button that was pressed is still there (NEXT>> twice in a
  row with the focus on it) the focus stays and the text goes into a polite
  live region; if the focus was lost (the tapped answer is gone, the page was
  just entered, a tap that focuses nothing) the focus moves to the paragraph
  and it is read. Never both. The bubbles and the caption on the picture are
  `aria-hidden` (the paragraph has them, with the speakers); the counter
  reads "Question 1 of 11".
- **The music switch is first on every page** (`<Stage>` renders it before
  its children; `z-20` keeps it on top). The music still starts on, the
  owner's call.
- **Pages have titles and are announced.** A `layout.tsx` beside each page
  sets its title ("My result — HCIrti" …; `/c` keeps the game's question in
  it, as its link is what gets passed on). Next's own announcer stays silent
  here (it reads the title before it has changed), so `<PageAnnouncer>` in the
  root layout puts the title in a live region whenever it changes; not on
  `/play`, which moves the focus to its story instead.
- **Small things**: START says what it waits for (`aria-describedby`); a card
  that turns says so with what its back says (`backTold` in `FlipCard.tsx`,
  from the card's data: the face's text is upper case only through CSS); the
  explanation's four dots are given once, not once a card; the QR code is
  "QR code of this card".
- **How cards change hands** is said on my card and on the scanner
  (`[data-exchange-how]`, unseen): show the screen to be scanned; hold the
  phone about 15 cm over the friend's screen and move it slowly until "Found
  a card!" (the status line was already `aria-live`); or "choose a photo".
  **There is no link to send for a card**: I told the owner there was ("share
  my card" on the result only opens my card) and corrected it. Sending a
  card's link would be the easiest way for a blind player, but it needs a
  button, which is the owner's to decide.

**Checked**: unit tests (`story.test.ts`: every screen has its text, every
picture its description), `scripts/e2e/screen-reader.cjs` (new, 27 checks:
the tree, the focus, the live regions, the titles), and, as `<Stage>` changed,
all of `devices.cjs` (1876), `card-flip.cjs`, `result-explain.cjs`,
`music.cjs`, `start-input.cjs`, `nav-arrows.cjs`, `play-offline.cjs`.
**Not checked: no screen reader runs here.** VoiceOver and TalkBack have to
be tried on a phone. What to listen for: is a new screen read after NEXT>>
(either way of telling it), does the focus arrive on the story after an
answer, does a finger on the picture find the story, is a page's title said
when it opens, does the title's announcement stay out of the story's way.
Not done: headings on the pages (there is no `h1`), and nothing for low
vision (the pale text's contrast, `maximum-scale=1`).

## 23. New wording on 1-3, 2-4, 7-2 and 9-1 (2026-12-04)

The owner reworded four question frames in 시나리오_게임플레이 and asked for
the game to follow. Every text layer of the section was read and compared
with `SCENARIO`: these four frames are the only ones that differ. Only text
changed: pills, colours, positions, bubbles and art are as they were.

| Screen | Was | Is (verbatim) |
| --- | --- | --- |
| 1-3 `tv` | Build a voice interface and track usage. | Build a senior-friendly version and compare |
| 1-3 `ti` | Turn tablets into something else and observe. | Tinker with playful prototypes and reflect. |
| 1-3 `pv` | Survey 100 seniors about non-use. | Match tablet logs to life at the center. |
| 1-3 `pi` | Spend a month chatting with seniors. | Read seniors' drawings of life with tablets. |
| 2-4 question | Whose family communication device study would you co-author? | Whose dating app study would you co-author? |
| 2-4 `v` (now on top) | Track device usage across 1000 families for 3 weeks. | Test if couples who reply faster are more likely to meet. |
| 2-4 `i` (now below) | Study one family closely and observe their stories over 3 years. | Interview couples about when they first clicked. |
| 7-2 `nv` | My usual spot, my usual dish | A restaurant that fits my criteria. |
| 7-2 `xv` | A new place with 10,000 reviews | The spot with 4.8 stars and 1,000 reviews. |
| 7-2 `ni` | My usual spot, whatever feels right today | A place that fits my mood tonight. |
| 7-2 `xi` | A no-name alley spot, on gut feeling | That little place where locals line up. |
| 9-1 `ts` | "I wanna use what you built in my own project!" | "You really brought out the tech’s potential!" |
| 9-1 `ps` | "This would really help my grandma!" | “This could really help so many people!” |

- **Ids and poles did not change**, so scoring, saved answers and the result
  explanation are untouched. Which new answer belongs to which id is read
  from the wording: on 1-3, 7-2 and 9-1 the four answers keep their places.
- **On 2-4 the two answers changed places**: the frame now has the study that
  tests on top and the one that interviews under it (before: Interpret on
  top). `v` is still Validate and `i` Interpret; only their order in
  `choices` (= on screen) is the other way round. The pill colours go by
  place (orange on top, blue below), as in the frame.
- 9-1's bubble still reads "Wow, great work!…" on the choice frame and "What
  a great work!…" on the frame before; the game keeps the first frame's on
  both, as before (§6).
- **Figma "채점 로직"** (`84:159`, the table of questions): the short labels of
  the answers of rows 1, 2, 7 and 8 were brought up to the new wording (same
  poles). The rest of that section was left: it still names the screens by
  the numbers of the earlier scenario (2-2, 3-3, 4-2 … 13-2), as `CLAUDE.md`,
  the README and `scoring.ts` do for the three questions that count double
  (in today's frame names they are 1-3, 3-3 and 5-3).
- Two test scripts quoted the old answers of 1-3 (`screen-reader.cjs`,
  `result-explain.cjs`) and quote the new ones now.

**Checked**: typecheck, lint, unit tests; `screens.cjs` at 402×874 laid over
1× renders of the four frames (the answers' ink within 1px);
`screen-reader.cjs` (27), `result-explain.cjs` (194; the page shows the new
answers with the right pole), `play-offline.cjs`, `devices.cjs
--pages=play-1-3` (195).

## 24. The app's icon is the owner's logo (2026-12-04)

The owner handed over a square logo (684×684, exported from Figma: an orange,
a pink, a green and a purple shape on white) and asked for it to be the web
app's logo. (The first one sent had the same shapes on black; it was replaced
within the hour, before anything reached `main`: the white one is the logo.)
Until then the browser tab showed Next's default "N"
(`src/app/favicon.ico` from the project template) and the manifest pointed at
`/icons/icon-192.png` and `/icons/icon-512.png`, which did not exist
(`public/icons/` held a `.gitkeep`): a phone had no icon to put on the home
screen.

- **`public/icons/app-logo.png`** is the logo as it was handed over, byte for
  byte. Everything else is made from it by
  `python3 -I scripts/assets/build-icons.py` (scaled down, nothing redrawn):
  `src/app/favicon.ico` (16, 32, 48), `src/app/icon.png` (96),
  `src/app/apple-icon.png` (180; iOS rounds the corners itself),
  `public/icons/icon-192.png`, `icon-512.png` and `icon-maskable-512.png`.
  When the logo changes: replace `app-logo.png`, run the script, commit all of
  them.
- The three files in `src/app/` are Next's file convention
  (`node_modules/next/dist/docs/…/01-metadata/app-icons.md`): Next writes the
  `<link rel="icon">` and `<link rel="apple-touch-icon">` of every page from
  them, so there is nothing about icons in `layout.tsx`. The manifest
  (`src/app/manifest.ts`) lists the three in `public/icons/`.
- **The maskable icon** is the one Android cuts to its launcher's shape (a
  circle, a rounded square). The logo's shapes reach almost to its edge (0.575
  of its width from the centre, at the corners), so in that file the logo is
  68 % of its size on the same white (the script takes the colour from the
  logo's corner): everything drawn is inside the circle no mask cuts (40 % of
  the icon). The other icons are the logo edge to edge.
- **`favicon.ico` must be written with an alpha channel** (the script does):
  `next build` stops on an `.ico` whose pictures are RGB ("The PNG is not in
  RGBA format!").
- **Not changed**: the wordmark on the start and loading screens
  (`public/ui/logo.png`, from the Figma frames) is another picture and stays;
  no screen shows the new logo. The manifest's `background_color` and
  `theme_color` are as they were. There is still no `og:image` (the picture a
  messenger shows for a shared link); the owner has not asked for one.
- A phone that already has the game on its home screen keeps the icon it took
  then; browsers also keep a tab's icon for a while.

**Checked**: typecheck, lint, unit tests, `pnpm build`; the new
`scripts/e2e/app-icons.cjs` (27: every page links the three icons and the
manifest, each icon has the size it says and is the logo on white, the
maskable one is inside the safe circle). The icons were looked at side by side
at 16, 32 and 48px on a light and a dark tab, under an iOS corner mask, under
a circle and on the manifest's `background_color`.
No layout changed, so `devices.cjs` was not run.

## 25. 1-3's fourth answer: "sketches of their dream tablet" (2026-12-04)

The owner reworded the last answer of frame 1-3 (the green pill) and asked for
it in the game. Only this text changed.

| Screen | Was | Is (verbatim) |
| --- | --- | --- |
| 1-3 `pi` | Read seniors' drawings of life with tablets. | Read seniors' sketches of their dream tablet. |

- The frame already had it (`146:34093`, the text `146:38316`); the other
  three answers and the bubble are as they were. The id `pi` and its poles
  (People, Interpret) did not change, so scoring, saved answers and the result
  explanation are untouched.
- **Figma "채점 로직"** (`84:159`): row 1's short label "seniors' drawings PI"
  is "seniors' sketches PI" now (one word; the text's style and size kept).
- `result-explain.cjs` quoted the old answer and quotes the new one.
- Background: the owner is looking at how the first players' answers spread
  over the choices (of 12, two had picked `pi`), so more answers may be
  reworded; that is a guess from the day's requests, not something the owner
  said.

**Checked**: typecheck, lint, unit tests, `pnpm build`; 1-3 at 402×874 laid
over a 1× render of the frame (the four answers' ink within 1px, one line);
`result-explain.cjs` (194; the page shows the new answer with its pole),
`play-offline.cjs`, `devices.cjs --pages=play-1-3` (195).

**`screen-reader.cjs` is not steady** (found here, not fixed): 27 of 27 in 19
runs of 23, and in the other four one of the two checks "the title is what is
announced" (the result, the explanation) failed, because the title was said
twice: `<PageAnnouncer>` and Next's own announcer both spoke. §22 counts on
Next's announcer staying silent; it does not always. The build before this
change passed 16 runs of 16, but it was served from another checkout, and
nothing here touches titles or announcements, so it reads as a matter of
timing (whether Next's announcer already sees the new title when the page
changes), not of the wording. A player with a screen reader then hears a
page's title twice. Proposed to the owner as a task of its own.
