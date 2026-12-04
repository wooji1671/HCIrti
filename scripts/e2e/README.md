# Playwright check scripts

Browser-driven checks against a production build. They need the Chromium that
Playwright ships (`require('playwright')` must resolve) and a server:

```bash
pnpm build && pnpm start -p 3100
mkdir -p scripts/e2e/out
node scripts/e2e/playthrough.cjs      # plays 0 → 12-2 → loading → /result with real clicks (needs the server for the account); prints the type and the answers
node scripts/e2e/screens16.cjs        # logs in as 16 accounts, injects each type's answers, screenshots /result and /card for all 16
node scripts/e2e/result-1to1.cjs      # /result at a 402×874 viewport (scale 1) so pixels == Figma pixels; overlay on the frame screenshot
node scripts/e2e/card-1to1.cjs        # same for /card
node scripts/e2e/card-prompts.cjs [dir]  # /card: a research question and one from "beyond conference" (lists of 7 and 5, the owner's words), two answers and no third, no line under "get to know me"; "my CHI’27 submission": the search its box opens (by title, by author, under my own name, a title that is not in the programme, without the programme file), English only; what the card publishes, older saves; offline
node scripts/e2e/card-flip.cjs [dir]     # the card's back: the "tries to turn" hint, tap to flip and back, what the back shows, no back, reduced motion, the saved image (one PNG, the front above the back), the submission as a link to the ACM Digital Library (new tab, the card does not turn; doi.org is answered by the script); offline
node scripts/e2e/my-card.cjs /path/to/jsQR.js  # card flow: create → QR decodes → opens on another phone → long-press PNG
set -a; . ./.env.local; set +a; node scripts/e2e/scan-collect.cjs  # A's QR on a fake camera → B collects it; photo scan; visitor
set -a; . ./.env.local; set +a; node scripts/e2e/collection-search.cjs  # search (name + affiliation) and type filters
node scripts/e2e/edit-rescan.cjs     # edit my card keeps the QR and re-enables the button; two scans in a row
node scripts/e2e/card-restore.cjs [dir]  # my card follows the account: made in one browser, shown in another after login; plays the server itself, needs a build with any Supabase URL (see below)
node scripts/e2e/capture-card-flow.cjs [dir]  # one screenshot per screen of the result scenario for Figma (TSVX sample); plays the server itself, needs a build with any Supabase URL (see below)
node scripts/e2e/nav-arrows.cjs       # "<<" arrows (the collection's goes back to where it was opened from: my card or the result) and the result's "share my card" button
node scripts/e2e/result-explain.cjs  # 15 → Result Explanation: a card per axis (swipe, dots, mouse drag, arrow keys), under it that axis's questions with one pick outlined and one tag per choice, the column's alignment, "<<" back; offline
node scripts/e2e/back-button.cjs      # phone Back: previous question, from loading, from /result, before Q1
node scripts/e2e/collection-type-info.cjs  # 16-4: a type filter shows that type's description (≥ 20px); offline
node scripts/e2e/shared-card.cjs       # /c: opening a card saves it ("saved to my collection"), no add button; from collection, own card, visitor; offline
node scripts/e2e/screens.cjs [dir] [w] [h]  # start + every play screen, settled; 402×874 lines up 1:1 with Figma; try 393 698, 360 800, 1440 900
node scripts/e2e/play-offline.cjs      # plays the whole game with real taps at 393×698, offline: order of screens, auto screens, result
node scripts/e2e/start-input.cjs       # start screen: English-only name, 20-character limits; offline
node scripts/e2e/screen-reader.cjs     # what a screen reader is given: the story told screen by screen, the focus, the announcements, the page titles, the card's turn; offline (no screen reader runs: try VoiceOver / TalkBack on a phone)
node scripts/e2e/start-taglines.cjs [dir]  # start screen: the three lines under the logo, 4.5 s each, with the server's numbers; plays the server itself, needs a build with any Supabase URL (see below)
node scripts/e2e/result-buttons.cjs     # result: share my card / my card collection / explanation; "Create Shareable Card" asking for attention (wiggle, glint, sparkles; none once the card exists or with reduced motion); the hint line under my card; offline
node scripts/e2e/music.cjs             # background music: silent before the first tap, one track per part, pauses when hidden; offline
node scripts/e2e/app-icons.cjs         # the app's icon: every page links the tab and iOS icons and the manifest, each icon is the owner's logo in the size it says, the maskable one inside the safe circle; offline
node scripts/e2e/demo-shortcut.cjs     # 5 quick taps on the inactive START → /result (TSVX) with 8 cards in the collection; offline
node scripts/e2e/devices.cjs [dir] [--pages=a,b] [--quick] [--only=<device>] [--shots] [--jobs=N]  # every page on 16 phones / foldables / tablets / desktop; offline (see below)
```

`devices.cjs` is the check for screen sizes (HANDOVER §7). For each device
(iPhone 17, 17 Pro Max, 16, X, SE; Galaxy S26, S26 Ultra, Z Flip 7 and its
cover, Z Flip 6, Z Fold 7 open; iPad Mini; desktop; a phone on its side; with
the browser's bars, and as a home-screen app with the notch insets) it opens
every page and checks the scale, that the frame is centred inside the safe
area, that nothing overflows sideways and that the page colour reaches the
screen's edges. Then three things browsers do differently: the on-screen
keyboard shrinking the page, a pinch-zoom as an iPhone reports it, and a page
laid out under the browser's bars (Chrome on iPhone); and the first paint with
the app's JavaScript held back. The viewport sizes are in the script;
Chromium only, so a real iPhone is still worth a look.

It checks four devices at a time and takes no pictures, so the whole matrix
(1832 checks) is about two minutes; it was twelve when it went device by
device and photographed every page. Use the smallest run that covers the
change:

```
node scripts/e2e/devices.cjs --pages=card,my-card   # the pages you changed, all 16 devices: ~30s
node scripts/e2e/devices.cjs --quick                # every page on six devices that span the extremes: ~1 min
node scripts/e2e/devices.cjs                        # everything: ~2 min; for changes to <Stage>, .stage or viewport.ts
node scripts/e2e/devices.cjs --pages=card --shots   # also one screenshot per device and page and a contact sheet
                                                    # per page (`sheet-<page>.png`) in scripts/e2e/out/devices
```

The page names are `start`, `play-1-3`, `play-6-2`, `result`, `explain`,
`card`, `my-card`, `collection`, `collection-empty`, `scan`, `shared-card`.
The keyboard, zoom, under-the-bars and first-paint cases belong to `start`,
`card`, `play-1-3` and `collection-empty` and run when their page does.

They create accounts named `Type XXXX`, `E2E …`, `(Name)` on the configured
Supabase project (see `.env.local`); delete those rows from `accounts` before
the real event so the stats start at zero.

`capture-card-flow.cjs` makes the screenshots that are in Figma (Flow →
시나리오_게임결과; `docs/FIGMA_MAP.md` lists the frames): loading, result, result
explanation (its four cards), card setting (empty, the two question lists, the
submission search, filled), my card (front, back), scanner, scanned card (front,
back, and the back of one whose submission is a link), collection. It answers every
Supabase RPC itself (`page.route`), so the pages look as they do with the
server (the stats block, short card links with a sparse QR) and nothing
reaches the real project. The pages only talk to a server when the build has
one, so build with a placeholder first, and without it again afterwards:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://supabase.mock NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=mock pnpm build && pnpm start -p 3100
node scripts/e2e/capture-card-flow.cjs      # → scripts/e2e/out/flow/*.png
node scripts/e2e/start-taglines.cjs         # the start screen's lines (same build; → scripts/e2e/out/start-taglines/*.png)
pnpm build && pnpm start -p 3100             # the offline build the other scripts expect
```

`prompts.cjs` is not a check: it holds `fillPrompts(page)`, which the scripts
above use to fill in the questions and the submission's title on `/card`
(`fillPrompts(page, SAMPLE_MIN, '')` for just the two answers a card needs),
and `typeSubmission(page, title)`, which types a title in the submission
search and closes it.

The answer table in `screens16.cjs` mirrors `src/content/story.ts`: each
question id → choice id → poles. Keep it in sync if choices change.
