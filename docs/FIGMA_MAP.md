# Figma → code map

File: `TASJFCTDYKl0CK7vQjTTmH`, page **Flow**, section **시나리오**. Frames are 402×874.

## Built frames

| Frame | Node       | Screen id | Advance | Notes                                              |
| ----- | ---------- | --------- | ------- | -------------------------------------------------- |
| 0     | `75:164`   | route `/` | START   | name (image 65) + password (image 66); logo; hero  |
| 1     | `75:179`   | `1`       | NEXT    | caption, counter 0/11                              |
| 2-1   | `53:42618` | `2-1a`    | NEXT    | caption                                            |
| 2-1   | `48:2881`  | `2-1b`    | NEXT    | labmate bubble                                     |
| 2-2   | `48:31188` | `2-2`     | choice  | 4 pills at y 590/649/708/767, counter 1/11          |

Text styles come from the text nodes (Silkscreen 18 white captions and
counter; Jersey 20 18 `#798ea5` bubble text; Jersey 25 18 `#393638` pill labels;
Silkscreen 16 `#545454` field placeholders; Silkscreen 32 white START).

## Assets in `public/`

| Asset                | Figma                     | File                               |
| -------------------- | ------------------------- | ---------------------------------- |
| Start room (blurred) | image 55                  | `scenes/start_room.png`            |
| Logo chips           | frame 12-1 render, keyed  | `ui/logo.png`                      |
| Hero                 | image 49                  | `start-hero.png`                   |
| Name / password pill | image 65 / image 66       | `ui/name_pill.png`, `ui/password_pill.png` |
| Lab walk (player cut out) | scene_04 (up50px), hole filled | `scenes/lab_walk_empty.png` (placeholder until the design provides a character-less frame) |
| Player walking sprite | cut from scene_04           | `sprites/walk.png` (placeholder for a real 2–4 frame walk cycle) |
| Lab colleague        | scene_03 (up50px)         | `scenes/lab_colleague.png`         |
| Labmate bubble       | Pixelated Union 306×174   | `ui/bubble_306x174.png`            |
| Pills (50px)         | Pixelated Group 5/9/6/10  | `ui/pill_{orange,pink,blue,green}_50.png` |

Exports come from the Figma MCP `download_assets` tool; PNG exports of the
pixel groups fill the bounding box with white, which is keyed out from the
image border inwards.
