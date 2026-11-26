# Figma → code map

File: `TASJFCTDYKl0CK7vQjTTmH` ("HCIrti 디자인"), page `0:1`. All phone frames are 402×874.

## Screens

The game follows Figma page **Flow → section "시나리오"** frame by frame. Each
screen in `src/content/story.ts` (`SCENARIO`) carries the frame name in its
`figma` field. Columns are chapters, rows are the order within a chapter.

| Chapter | Frames (in order)                                   | Screen ids                     | Advance                 |
| ------- | --------------------------------------------------- | ------------------------------ | ----------------------- |
| 0       | `0` (start)                                         | route `/`                      | START button            |
| 1       | `1`                                                 | `1`                            | NEXT                    |
| 2       | `2-1` (B), `2-1` (C), `2-2`                         | `2-1a`, `2-1b`, `2-2`          | auto, NEXT, choice      |
| 3       | `3-0`, `3-1`, `3-2`, `3-3`                          | `3-0`, `3-1`, `3-2`, `3-3`     | auto, NEXT, NEXT, choice|
| 4       | `4-0 (fadeout)`, `4-0 (fadein)`, `4-1`, `4-2`       | `4-0`, `4-1`, `4-2`            | fade+auto, NEXT, choice |
| 5       | `5-0 (transition)`, `5-1`, `5-2`                    | `5-0`, `5-1`, `5-2`            | auto, NEXT, choice      |
| 6       | `6-0`, `6-0 (transition)`, `6-1`, `6-2`             | `6-0a`, `6-0b`, `6-1`, `6-2`   | NEXT, auto, NEXT, choice|
| 7       | `7-0`, `7-1`, `7-2`, `7-3`                          | `7-0`, `7-1`, `7-2`, `7-3`     | NEXT, NEXT, choice, NEXT (fade out) |
| 8       | `8-0 (fadeout/fadein)`, `8-1`, `8-2`                | `8-0`, `8-1`, `8-2`            | fade+auto, NEXT, NEXT   |
| 9       | `9-0 (transition)`, `9-1`, `9-2`                    | `9-0`, `9-1`, `9-2`            | auto, NEXT, choice      |
| 10      | `10-0 (transition)`, `10-0`, `10-1`, `10-2`         | `10-0a`, `10-0b`, `10-1`, `10-2` | auto, NEXT, NEXT, choice |
| 11      | `11-0 (transition)`, `11-1` (B), `11-1` (C), `11-2` | `11-0`, `11-1a`, `11-1b`, `11-2` | auto, NEXT, auto, choice |
| 12      | `12-0 (transition)`, `12-1/12-2 (loading)`          | `12-0`, `12-loading`           | auto (fade out), loading bar → result |
| 13      | `13-Result`                                         | route `/result`                | —                       |
| —       | card builder `32:53766`, card `32:53827` (Asset page) | route `/card`                | —                       |

`auto` screens last `BEAT` (1.4 s) for bare transitions and `LINGER` (3 s)
for captions without a NEXT button. Fade-outs/ins go through black (0.5 s).

## Text sources

| Content                      | Figma node              | Code                      |
| ---------------------------- | ----------------------- | ------------------------- |
| Scenario text (EN)           | Flow page frames above  | `src/content/story.ts` (KO added in code) |
| Original storyline draft     | `27:495` (EN), `3:24` (KO) | reference only          |
| 16 type names + descriptions | `32:53847`              | `src/content/types.ts`    |
| Axis definitions             | `32:53851` – `32:53854` | `src/content/axes.ts`     |
| Self trait words             | `24:224`                | `src/content/traits.ts`   |
| Collaboration trait words    | `24:225`                | `src/content/traits.ts`   |

## Art exported to `public/` (done — re-export only if the design changes)

| Asset                                    | Figma node(s)                       | Target                          |
| ---------------------------------------- | ----------------------------------- | ------------------------------- |
| Lab walk (2x, frame `3-0`)               | image 68 / scene_04                 | `public/scenes/lab_walk.png`    |
| Lab colleague / juniors (`2-1`, `3-1`)   | scene_03_up50px, scene_01_up50px    | `public/scenes/lab_{colleague,juniors}.png` |
| Desk happy / thinking / frustrated / ringing / call (2x) | image 80, 76, 78, 79, 86 | `public/scenes/desk_*.png`     |
| CHI arrival / posters / reception crowd / reception group | frames `8-0`, `9-1`, `10-0`, `11-0` fills | `public/scenes/chi_0{1,2,3,4}_*.png` |
| Caller portrait (`7-1`)                  | image 90                            | `public/sprites/caller.png`     |
| Speech-bubble style                      | `Pixelated Union` groups            | `src/components/SpeechBubble.tsx` (CSS) |
| Start hero character                     | `27:346` ("image 49")               | `public/start-hero.png`         |
| 16-type character sheet                  | `1:3` ("image 1", 1774×887, 8×2 grid) | cropped to `public/avatars/<code>.png` |
| Pixel font samples                       | `6:170` "도트 글씨체 모음"          | reference only                  |

Exported with the Figma MCP `download_assets` tool, quantized to 256-colour PNG
(pixel art loses nothing, files shrink ~7×). Keep file names equal to the
`background` keys in `story.ts`.
