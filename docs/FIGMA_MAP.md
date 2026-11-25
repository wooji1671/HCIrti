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

## Art to export (→ `public/`)

| Asset                                    | Figma node(s)                       | Target                          |
| ---------------------------------------- | ----------------------------------- | ------------------------------- |
| Lab backgrounds (scene_01…04)            | `26:304` – `26:307`                 | `public/scenes/scene_0N_*.png`  |
| Desk emotions (thinking/happy/…)         | `10:508` – `10:512`                 | `public/scenes/scene_desk_*.png`|
| CHI arrival / posters / reception / networking | `13:584`, `13:552`, `13:553`, `13:583` | `public/scenes/chi_0N_*.png` |
| Floor-only variants (for layering sprites) | `27:339` – `27:342`               | `public/scenes/*_floor.png`     |
| Start hero character                     | `27:346` ("image 49")               | `public/start-hero.png`         |
| Type avatars (16)                        | result frame `32:53744` children    | `public/avatars/<code>.png`     |
| Pixel font samples                       | `6:170` "도트 글씨체 모음"          | reference only                  |

Export with the Figma MCP `download_assets` tool or the Figma UI (PNG @2x, no
smoothing). Keep file names equal to the `background` keys in `story.ts`.
