# Architecture

HCIrti is a client-rendered Next.js app (App Router). Almost everything
happens in the browser: the story, the scoring, the card and its QR code. A
Supabase project, when one is configured, keeps what belongs to a player's
account so that it follows them to another device, and counts the players for
the statistics. Without it the same build is a complete offline game.

## Routes

```
/                 start: name + password → login() → START preloads the art and enters the story
/play             the story: walks SCENARIO, one screen at a time, then the loading screen
/result           the type, the four axes, the complementary type, the conference's stats
/result/explain   a card per axis, swiped sideways, over the questions that voted on that axis
/card             card settings: affiliation, contact, greeting, two answers, a submission title
/card/mine        my card (front and back), save as an image
/scan             scan another player's card: camera or a photo
/cards            my collection: search by name and affiliation, filter by type
/c                what a card's QR code opens: /c?id=<short id>, or /c#<the card itself> offline
```

Only START enters `/play`; a reload in the middle of the story returns to the
start screen, where the same name and password resume it.

## The game is data

`src/content/` holds the game; the pages only draw it.

- `story.ts`: `SCENARIO`, one entry per screen. An entry says how the screen
  moves on (`next`, `auto` or `choice`), which wide background it shows and
  where, which sprites, the speech bubbles and the caption, and, for a question,
  the choices and the poles each one votes for. It also carries the words a
  screen reader is given for the screen (`place`, `picture`, each bubble's
  `speaker`).
- `layout.ts`: the geometry of every screen, in the coordinates of the design
  frame (402×874).
- `axes.ts`, `types.ts`, `palette.ts`: the four axes, the sixteen types with
  their descriptions, and a colour set per type.
- `card.ts`: what a card holds, the two lists of "get to know me" questions,
  the limits, and the compact encoding of a card into a link.
- `explain.ts`, `start.ts`, `music.ts`: the result explanation's cards, the
  start screen's rotating lines, which music a page plays.

Question ids, choice ids and card prompt ids are stored on devices and in the
database, so they are never renamed. A question that is no longer offered moves
to a retired list so that cards made with it still show it.

## Scoring

Every choice votes for one or two poles (`T/P`, `S/Q`, `V/I`, `X/N`). Three
questions count double (`QUESTION_WEIGHTS` in `src/lib/scoring.ts`), which
gives each axis five votes in total: an odd number, so no axis can tie. The
type is the winning pole of each axis; the complementary type has the opposite
pole on all four. `scoring.test.ts` runs every possible set of answers.

## One frame, scaled

Every screen is drawn inside `<Stage>`: a 402×874 frame in which elements have
absolute positions (`<At x y w h>`), scaled uniformly to the device. Positions
never depend on the screen size, so every phone shows the same composition.

A stage fits the screen in one of three ways:

- **screen** (start, loading): the whole frame, as large as fits; never scrolls.
- **page** (result, explanation, card pages, collection): as wide as the phone;
  the page scrolls. On wider screens it is a phone-sized column.
- **bleed** (the story): the frame is as tall as the screen, and the wide
  backgrounds and overhanging sprites continue beside it on squatter phones.

The scale is computed in CSS (`.stage` in `globals.css`) from a few numbers
that `src/lib/viewport.ts` publishes on `<html>`: the visible page area and the
safe-area insets. A small inline script sets them before the first paint, so
the layout is right before React loads and a resize re-renders nothing. The
stage deliberately does not use `window.innerWidth` / `innerHeight` or `vh` /
`dvh` units: those change with pinch-zoom and the on-screen keyboard, and
differently per browser.

Pixel art is drawn with `image-rendering: pixelated`. Flat shapes (buttons,
pills, stat cards) exist once and are recoloured per type through a CSS mask.

## State and persistence

```
zustand store, persisted to localStorage
  name, account id, token · current screen, answers · type
  card settings, card link · collected cards · music on/off
        │
        │  src/lib/sync.ts  (every function is a no-op without a server)
        ▼
Supabase (Postgres)
  accounts            name, password hash (bcrypt), token, current screen, answers,
                      type, card, short card id
  card_collections    which account collected which card
```

Progress writes are serialized and coalesced, so only the newest snapshot is
sent when a player taps quickly on a slow connection.

There is no Supabase Auth and no e-mail. `login(name, password)` finds or
creates the account and returns a bearer token; the other functions take that
token. The tables have row level security and no policies, so the browser can
not read or write them directly: everything goes through `security definer`
functions.

| Function                               | What it does                                                           |
| -------------------------------------- | ---------------------------------------------------------------------- |
| `login(name, password)`                | finds or creates the account; returns the token and the saved progress |
| `save_progress(token, scene, answers)` | the place in the story and the answers so far                          |
| `save_result(token, type)`             | the type a finished game led to                                        |
| `save_card(token, card)`               | publishes the player's card under a short random id                    |
| `get_my_card(token)`                   | the player's own card, on a device that did not make it                |
| `get_card(id)`                         | one card, for whoever has its id (what a QR code carries)              |
| `collect_card(token, id)`              | adds a card to the player's collection                                 |
| `get_collection(token)`                | the player's collection                                                |
| `get_type_stats()`                     | how many players have each type (counts only)                          |
| `get_start_stats()`                    | players with a result, cards in collections (counts only)              |

Schema changes are new files under `supabase/migrations/`; an applied migration
is not edited.

## Cards

A card has two sides (`<FlipCard>`): `<MyCard>` in front (name, affiliation,
character, type, greeting, QR code, contact) and `<CardBack>` behind (the two
answers and the submission's title). Both faces are also exported as images
(`html-to-image`), so they use plain CSS, and a long-press on "my card" saves
one PNG with both sides.

- With a server, the QR code opens `/c?id=<short id>`. The id is minted once
  per account, so editing the card keeps the same QR code.
- Without a server, the link carries the card itself (`/c#…`), and it still
  opens on another phone.
- The scanner uses the camera with `BarcodeDetector` where the browser has it
  and `jsQR` elsewhere, and can read a photo instead. Opening a card collects
  it; a player's own card is never collected.

The submission's title is looked up in `public/data/chi-submissions.json`
while it is typed (`src/lib/submissions.ts`), by title and by author name. On a
card, a title that is in the programme becomes a link to its DOI; nothing extra
is stored for that.

## Accessibility

- A story screen is a picture with text laid over it, so it is told to a screen
  reader as one paragraph: the place and the picture where they change, every
  bubble with who says it, and the caption. The bubbles on the picture are
  hidden from assistive technology so that nothing is read twice.
- A new screen is announced once: by a live region while the focus stays on
  NEXT>>, or by moving the focus to the paragraph when the focus was lost.
- Every page has its own title, announced when the page opens.
- The music switch is the first control on every page.
- Under `prefers-reduced-motion` the bubbles and choices appear without
  animation, the card swaps sides without turning, and the attention animation
  on the result's button is off. The transitions between scenes (the sliding
  background, the fade between chapters) and the walking sprite are not
  covered yet.

## Checks

- `pnpm test`: unit tests for the scoring, the story's integrity, the card
  encoding, the programme search and the viewport logic.
- CI (`.github/workflows/ci.yml`) runs lint, type check, unit tests and a build.
