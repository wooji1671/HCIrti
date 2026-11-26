# Architecture

## Flow

```
/            Start: name + locale ──► store.start()
/play        Walks SCENARIO[] in order (Figma Flow → 시나리오). A screen advances
             by NEXT, by picking a choice (answers[questionId] = choiceId), or
             automatically after its duration; fade-in/out and background
             cross-fades are flags on the screen. After each screen:
             saveProgress() (Supabase, if configured).
             The final "loading" screen saves the result while its bar fills.
/result      computeResult(answers) → type, complement, axis ratios.
             fetchTypeStats() for the conference-wide stats.
/card        Pick trait words + message; saves onto the result row.
```

## Scoring

Each choice carries 1–2 poles. `tally()` counts poles, `scoreAxes()` picks the
majority pole per axis (ties → left pole: T, S, V, X), and the four winners
concatenate into the type code. The complementary type flips every pole.

Current storyline vote counts per axis: approach 3, outcome 3, argument 3,
community 3 → always odd, no ties. If you add questions, keep it odd (tested).

## Persistence

```
zustand store (localStorage "hcirti.game.v1")
        │ sync.ts (fire-and-forget, no-op without env)
        ▼
Supabase: auth.users (anonymous) ── profiles
                                 └─ game_sessions ── results
                                 get_type_stats()  (security definer RPC)
```

Anonymous auth gives each browser a stable `auth.uid()` without sign-up. If the
player later adds an email on the card screen, that can be linked to the same
user (Supabase `updateUser`) so the result follows them.

## Why a web app (and how to ship a native app later)

Attendees reach the game from a QR code on a badge/poster, so a URL with no
install step wins. The app ships a web manifest so it is installable to the
home screen. Should a store listing be wanted, wrap the same Next.js build with
Capacitor; nothing in the game logic depends on the platform.

Figma design note (node 24:10): NFC is not available to web apps, so friend
collection works via QR codes on the shareable card instead.

## Open questions

- Public result page `/r/[id]` for the card's QR: needs a `public_results` view
  exposing only type + traits + message (no email) — add in a new migration.
- Extra question "Where should HCI conferences go next?" exists in Figma (27:490)
  with no axis tags; left out of the storyline for now.
- Korean pixel font: Google Fonts has none; self-host Galmuri (OFL) in `public/fonts`.
