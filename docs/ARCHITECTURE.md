# Architecture

## Flow (frames built so far)

```
/            Frame 0: name + password → login() RPC (find or create account)
             → store {name, accountId, token}; resume current_scene_id/answers
/play        Walks SCENARIO[] (frames 1, 2-1, 2-1, 2-2). NEXT or a choice
             advances; every step calls save_progress(token, scene, answers).
             After the last built frame a "to be continued" overlay shows.
```

## Rendering

`<Stage>` is a 402×874 box (the Figma frame) scaled with `transform: scale()`
to fit `min(innerWidth/402, innerHeight/874)`, centred, with the leftover
area filled by a background colour. Everything inside uses Figma pixel
coordinates through `<At x y w h>`, so any phone shows the same composition.
Pixel art is served unoptimized with `image-rendering: pixelated`.

## Persistence

```
zustand store (localStorage "hcirti.game.v4"): name, accountId, token, scene, answers
        │ sync.ts (no-op without env)
        ▼
Supabase: accounts(name, password_hash, token, current_scene_id, answers)
          login(name, password)            security definer, bcrypt via pgcrypto
          save_progress(token, scene, answers)
```

Progress writes are serialized and coalesced so only the newest snapshot is
sent when the player taps quickly on a slow connection.

## Why a web app

Attendees reach the game from a QR code, so a URL with no install step wins.
The app ships a web manifest so it is installable to the home screen; the
same build can be wrapped with Capacitor later if a store listing is wanted.
