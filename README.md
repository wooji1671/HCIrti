# HCIrti — What's your HCI researcher type?

A story-driven, choose-your-path game for **CHI 2027** attendees. You walk
through the life of an HCI researcher, from a day at the lab to the conference
in Pittsburgh, make eleven choices, and receive one of sixteen
**HCIrti** types (for example `TSVX · Tech Integrator`) together with the type
that complements yours. Then you make a card with your type on it, and trade
cards with the people you meet by scanning each other's QR codes.

**Play it: <https://hcirti.vercel.app/>** (made for a phone; it works in a
desktop browser too).

It is a mobile web app: attendees open a link or scan a QR code, with nothing to
install.

![The start screen, two story screens, the result, the result explanation, a collected card and the card collection](docs/screenshots.png)

## How it plays

1. **Start.** Type a name and a password. That pair is your account: the same
   pair on another phone brings your progress, your card and your collection
   back. No e-mail address is asked for.
2. **The story.** Pixel-art scenes with eleven questions, each a situation a
   researcher runs into: tablets nobody at the senior center uses, two juniors
   who each want you as a co-author, a phone call from a tired colleague, a
   poster session, a table to pick at the conference reception.
3. **The result.** Your four-letter type, its description, a bar per axis, your
   complementary type, and how many players at CHI 2027 share each type.
   "Result Explanation" shows, axis by axis, which of your answers counted for
   which side.
4. **Your card.** Add your affiliation, a contact, a greeting, two "get to know
   me" answers and the title of your CHI 2027 submission (looked up in the
   conference programme as you type). The card has a QR code on the front and
   your answers on the back.
5. **Profile cards.** Scan somebody's card with the in-app scanner or the
   phone's camera and it is kept in your collection, which you can search by
   name and affiliation and filter by type. A submission on a card is a link to
   the paper in the ACM Digital Library.

## The sixteen types

A type is one letter from each of four axes:

| Axis                             | One pole       | The other pole  |
| -------------------------------- | -------------- | --------------- |
| Where do you start?              | **T** Tech     | **P** People    |
| What do you aim to create?       | **S** Solution | **Q** Question  |
| How do you build your arguments? | **V** Validate | **I** Interpret |
| Who do you talk to?              | e**X**ternal   | i**N**ternal    |

|      |                      |      |                          |      |                    |      |                      |
| ---- | -------------------- | ---- | ------------------------ | ---- | ------------------ | ---- | -------------------- |
| TSVN | Precision Engineer   | TQVN | Theory Examiner          | PSVN | Usability Fixer    | PQVN | Big-Picture Analyst  |
| TSVX | Tech Integrator      | TQVX | Tech Detective           | PSVX | Evidence Advocate  | PQVX | Social Diagnostician |
| TSIN | Technology Craftsman | TQIN | Object Experimenter      | PSIN | Story Collector    | PQIN | Future Thinker       |
| TSIX | Crossover Maker      | TQIX | Boundary-Breaking Artist | PSIX | Field Collaborator | PQIX | Social Critic        |

Every choice in the story votes for one or two poles. Three questions count
double so that each axis receives exactly five votes, which makes a tie
impossible; a test goes through all 65,536 ways of answering to prove it
(`src/lib/scoring.ts`, `src/lib/scoring.test.ts`). Your complementary type is
the one with the opposite letter on every axis.

<details>
<summary>All sixteen result screens</summary>

![Result screens of the eight T types](docs/types-1.png)
![Result screens of the eight P types](docs/types-2.png)

</details>

## Built for a conference

- **Any phone, no install.** Every screen is one 402×874 frame scaled as a
  whole, so the composition is the same on a small iPhone, a foldable, a tablet
  and a desktop browser, and it stays in place while the on-screen keyboard is
  up or the page is pinch-zoomed. It can be added to the home screen.
- **Works without a server.** With no backend configured, or no connection, the
  whole game runs in the browser: progress is kept on the device and a card's
  QR code carries the card itself.
- **Screen readers.** Each story screen is told in one paragraph (the place,
  the picture, who says what), pages announce their titles, and the card
  explains how it turns and how cards change hands.
- **Reduced motion, in part.** When the system asks for less motion, the
  bubbles and choices appear without animation, the card changes sides without
  turning and the result's button stops moving. The transitions between scenes
  (the background sliding, the fade between chapters) still play.
- **Music** has a switch that is the first control on every page, and never
  starts before the first tap.

## Stack

| Layer   | Choice                                         | Why                                                                  |
| ------- | ---------------------------------------------- | -------------------------------------------------------------------- |
| App     | Next.js 16 (App Router), React 19, TypeScript  | A mobile web app that can be installed to the home screen            |
| Styling | Tailwind CSS 4, design tokens in `globals.css` | Pixel art laid out in the design's own coordinates                   |
| State   | zustand, persisted to `localStorage`           | Progress survives a reload, with or without a server                 |
| Server  | Supabase (Postgres, row level security, RPC)   | Accounts, results, cards, collections and the conference's stats     |
| Tests   | Vitest, Testing Library                        | The scoring, the story's integrity and the card format as unit tests |
| Hosting | Vercel and Supabase                            | Nothing to operate during the conference week                        |

## Running the code yourself

The game is live at <https://hcirti.vercel.app/>; nothing below is needed to
play it. This section is for running the code on your own computer, to read it
or to change it. It needs Node 22 and pnpm 10.

```bash
pnpm install
```

```bash
pnpm dev
```

Your own copy is then at <http://localhost:3000>. With no environment variables it runs
in offline mode. To use a server, copy `.env.example` to `.env.local` and fill
it in (see the next section).

Other scripts:

```bash
pnpm test          # unit tests (vitest)
pnpm typecheck     # tsc --noEmit
pnpm lint          # eslint
pnpm format        # prettier
pnpm build         # production build
```

## Server setup (Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. Apply every file under `supabase/migrations/` in the order of their names
   (SQL Editor → paste the file → Run, or `supabase db push`).
3. Put the project URL and the **publishable** key (`sb_publishable_…`) into
   `.env.local`, and into the host's environment variables for a deployment.
   The secret key (`sb_secret_…`) is never used by the app and must not be
   given to it.

| Variable                               | What it is                                                                                                |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | The Supabase project URL                                                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The project's publishable (browser) key                                                                   |
| `NEXT_PUBLIC_SITE_URL`                 | Optional: the address in shared links and QR codes. On Vercel it defaults to the deployment's own address |

On Vercel, set the variables for each environment (Production, Preview). A
build without them is the offline game.

## Data and privacy

- **An account is a name and a password**, chosen by the player. Passwords are
  stored as bcrypt hashes (pgcrypto). There is no e-mail sign-up and no
  third-party sign-in, and the app has no analytics or advertising scripts.
- **What the server keeps per account:** the name, the password hash, the
  place in the story and the answers, the resulting type, the card if one was
  made, and which cards were collected.
- **A card holds only what its owner typed into it** (name, affiliation,
  contact, a greeting, two answers, a submission title). It is published under
  a short random id; whoever has that id, which is what the QR code carries,
  can read that one card. Nothing lists the cards.
- **The tables the game uses are closed to the browser** (row level security
  with no policies). Reads and writes go through `security definer` functions
  that take the player's token, and the statistics on the start and result
  screens are counts only.
- **Without a server nothing leaves the device.**

The schema and functions are in `supabase/migrations/`; the design is described
in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Project layout

```
src/
  app/                 routes: / (start) → /play (the story) → /result → /result/explain
                       /card (settings) → /card/mine (my card) · /scan · /cards (collection) · /c (a shared card)
  components/          Stage (the scaled frame), Scene (background and sprites), FlipCard, MyCard, pixel-ui …
  content/             the game as data: story.ts (every screen), layout.ts (geometry), axes.ts, types.ts, card.ts …
  lib/                 scoring.ts, sync.ts (server calls; no-ops offline), submissions.ts, viewport.ts …
  store/game.ts        the zustand store (persisted)
supabase/migrations/   the database schema and functions
public/                pixel art (scenes, sprites, avatars, ui), music (audio), icons, programme data (data)
scripts/assets/        how the art, the icons and the audio in public/ were prepared
scripts/data/          builds public/data/chi-submissions.json from the programme feed
docs/                  ARCHITECTURE.md, screenshots
```

The app's icon is [`public/icons/app-logo.png`](public/icons/app-logo.png)
(512×512 and maskable versions are beside it).

## Programme data

The card settings look a player's submission up in the CHI conference programme
while its title is typed, and on the back of a card a title that is in the
programme is a link to the submission in the ACM Digital Library. Both use
`public/data/chi-submissions.json`, which is made from the programme feed of
the [CHI Digital Experience Competition](https://chidigitalexperience.org/):

```bash
node scripts/data/build-submissions.mjs            # CHI 2026, the demo until the 2027 programme is out
```

```bash
node scripts/data/build-submissions.mjs chi2027    # once the 2027 programme is published
```

Programme data © ACM CHI 2027, licensed under CC BY-NC-SA 4.0
(<https://creativecommons.org/licenses/by-nc-sa/4.0/>). The file in
`public/data/` is a derivative of that data and is under the same licence,
which is separate from the licence of this repository's code. The game shows
the credit under the search's suggestions.

## Licence

The **source code** is under the [MIT License](LICENSE), © 2026 Eunchae Lee,
Gahyeon Bae.

That licence covers the code only. Three other kinds of files are in the
repository so that the game can be built and run:

- **Art and story.** The pixel art, characters, logo and icons and the story's
  text under `public/` (and `src/app/*.png`, `src/app/favicon.ico`) are not
  covered by the MIT licence and remain the work of their authors. Please ask
  before using them outside this game.
- **Music.** The three tracks in `public/audio/` are by other musicians and
  are under the Creative Commons licences listed in "Credits" below.
- **Programme data.** `public/data/chi-submissions.json` is under CC BY-NC-SA
  4.0, as described under "Programme data" above.

## Credits

Music, found on [OpenGameArt.org](https://opengameart.org):

| In the game                          | Track                              | By                                                        | Licence                                                       |
| ------------------------------------ | ---------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------- |
| Start screen (`start.mp3`)           | "Pixel adventures"                 | [Marcelo Fernandez](http://www.marcelofernandezmusic.com) | [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/)      |
| The story (`play.mp3`)               | "The Adventure Begins 8-bit Remix" | [Bart Kelsey](https://www.patreon.com/cw/opengameart)     | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)     |
| Result and card pages (`result.mp3`) | "Bossa Nova"                       | [Jordan Pool](https://www.paypal.com/paypalme/jothmusic)  | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

The tracks were changed for the game: each was made quieter, to one common
loudness, and encoded again as MP3 (`scripts/assets/build-audio.sh`).

Programme data © ACM CHI 2027, licensed under CC BY-NC-SA 4.0.

## Working on the code

[`CLAUDE.md`](CLAUDE.md) lists the conventions of the codebase (the game as
data, the stage, what is persisted and must not be renamed). It is written for AI coding agents, which were used in
building the game, and it reads just as well for people.
