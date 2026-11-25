# Figma → code map

File: `TASJFCTDYKl0CK7vQjTTmH` ("HCIrti 디자인"), page `0:1`. All phone frames are 402×874.

## Screens

| Screen                        | Figma node | Code                          |
| ----------------------------- | ---------- | ----------------------------- |
| Start (name input, PRESS START) | `27:343`   | `src/app/page.tsx`            |
| 1 · Lab intro                 | `27:353`   | scene `lab-intro`             |
| 1 · Tablets question          | `27:365`   | scene `q-tablets`             |
| 2 · Juniors / co-author       | `27:477`   | `juniors-intro`, `q-coauthor` |
| 3 · Reading group             | `27:31248` | `q-reading-group`             |
| 4 · Next topic                | `27:36493` | `q-next-topic`                |
| 5 · AI stole my idea          | `29:40898` | `ai-intro`, `q-ai`            |
| 6 · Late-night call           | `29:44426` | `call-intro`, `q-call`        |
| 7 · CHI arrival               | `3:88`     | `chi-arrival`                 |
| 8 · Paper I hate              | `29:52487` | `q-bad-paper`                 |
| 9 · Dinner table              | `35:64276` | `q-dinner-table`              |
| 10 · Good HCI paper           | `35:78962` | `q-good-paper`                |
| Result                        | `32:53744` | `src/app/result/page.tsx`     |
| Card builder                  | `32:53766` | `src/app/card/page.tsx`       |
| Business-card image           | `32:53827` | (todo)                        |

## Text sources

| Content                      | Figma node              | Code                      |
| ---------------------------- | ----------------------- | ------------------------- |
| Storyline EN                 | `27:495`                | `src/content/story.ts`    |
| Storyline KO                 | `3:24`                  | `src/content/story.ts`    |
| 16 type names + descriptions | `32:53847`              | `src/content/types.ts`    |
| Axis definitions             | `32:53851` – `32:53854` | `src/content/axes.ts`     |
| Self trait words             | `24:224`                | `src/content/traits.ts`   |
| Collaboration trait words    | `24:225`                | `src/content/traits.ts`   |

## Art exported to `public/` (done — re-export only if the design changes)

| Asset                                    | Figma node(s)                       | Target                          |
| ---------------------------------------- | ----------------------------------- | ------------------------------- |
| Lab: juniors / hallway / colleague / walk | `26:304`, `26:305`, `26:306`, `26:307` | `public/scenes/lab_{juniors,hallway,colleague,walk}.png` |
| Desk emotions (thinking/happy/frustrated/phone_ringing/phone_call) | `10:508` – `10:512` | `public/scenes/desk_*.png` |
| CHI arrival / posters / reception / networking | `13:584`, `13:552`, `13:553`, `13:583` | `public/scenes/chi_0N_*.png` |
| Floor-only variants (for layering sprites) | `27:339` – `27:342`               | not exported yet                |
| Start hero character                     | `27:346` ("image 49")               | `public/start-hero.png`         |
| 16-type character sheet                  | `1:3` ("image 1", 1774×887, 8×2 grid) | cropped to `public/avatars/<code>.png` |
| Pixel font samples                       | `6:170` "도트 글씨체 모음"          | reference only                  |

Exported with the Figma MCP `download_assets` tool, quantized to 256-colour PNG
(pixel art loses nothing, files shrink ~7×). Keep file names equal to the
`background` keys in `story.ts`.
