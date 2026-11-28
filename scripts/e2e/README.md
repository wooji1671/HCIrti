# Playwright check scripts

Browser-driven checks against a production build. They need the Chromium that
Playwright ships (`require('playwright')` must resolve) and a server:

```bash
pnpm build && pnpm start -p 3100
mkdir -p scripts/e2e/out
node scripts/e2e/playthrough.cjs      # plays 1 → 13-2 → loading → /result with real clicks; prints the type and the answers
node scripts/e2e/screens16.cjs        # logs in as 16 accounts, injects each type's answers, screenshots /result and /card for all 16
node scripts/e2e/result-1to1.cjs      # /result at a 402×874 viewport (scale 1) so pixels == Figma pixels; overlay on the frame screenshot
node scripts/e2e/card-1to1.cjs        # same for /card
node scripts/e2e/my-card.cjs /path/to/jsQR.js  # card flow: create → QR decodes → opens on another phone → long-press PNG
set -a; . ./.env.local; set +a; node scripts/e2e/scan-collect.cjs  # A's QR on a fake camera → B collects it; photo scan; visitor
set -a; . ./.env.local; set +a; node scripts/e2e/collection-search.cjs  # search (name + affiliation) and type filters
node scripts/e2e/edit-rescan.cjs     # edit my card keeps the QR and re-enables the button; two scans in a row
set -a; . ./.env.local; set +a; node scripts/e2e/capture-card-flow.cjs  # screenshots of frames 16–21 (TSVX sample) for Figma
node scripts/e2e/nav-arrows.cjs       # "<<" arrows and the result's "view my card" button
node scripts/e2e/result-explain.cjs  # 15 → Result Explanation: 11 questions, one pick each, pole tags, "<<" back
node scripts/e2e/back-button.cjs      # phone Back: previous question, from loading, from /result, before Q1
node scripts/e2e/collection-type-info.cjs  # 16-4: a type filter shows that type's description (≥ 20px); offline
node scripts/e2e/shared-card.cjs       # /c: opening a card saves it ("saved to my collection"), no add button; from collection, own card, visitor; offline
node scripts/e2e/demo-shortcut.cjs     # 5 quick taps on the inactive START → /result (TSVX) with 8 cards in the collection; offline
node scripts/e2e/variants.cjs [dir]   # every play screen in both scene variants (시나리오 / 시안2) at 402×874, offline
```

They create accounts named `Type XXXX`, `E2E …`, `(Name)` on the configured
Supabase project (see `.env.local`); delete those rows from `accounts` before
the real event so the stats start at zero.

The answer table in `screens16.cjs` mirrors `src/content/story.ts`: each
question id → choice id → poles. Keep it in sync if choices change.
