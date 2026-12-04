# Figma → code map

File: `TASJFCTDYKl0CK7vQjTTmH`, page **Flow**. Frames are 402×874.

- **시나리오_게임플레이** (`146:34076`): the start screen and the play screens (final design, 2026-11-28; it replaced the earlier "시나리오" / "시나리오_시안2" looks, which are gone from the code).
- **배경** (`147:77578`): the five wide backgrounds the play screens share.
- **시나리오_게임결과** (`48:31182`): loading, result, card pages (frame names there were renumbered: "1-1 / 1-2 (loading)", "2-Result", "3-card setting", "4-1 … 4-4"; the old names "15", "16", "16-4" are still what the owner says). Besides the design frames (1-1, 1-2, 2-Result) it holds **screenshots of the built pages**, uploaded 2026-12-03: see "Screenshots of the built pages" below.

## Play screens (시나리오_게임플레이)

Columns of the section are chapters, rows are steps. Screen ids are the frame names; frames sharing a name get a letter. Chapter N is question N for 1 … 7; chapter 8 is the flight (no question); chapters 9 … 12 are questions 8 … 11.

| Frame | Node | Screen id | Advance | Background (x) | Sprites · notes |
| --- | --- | --- | --- | --- | --- |
| 시작화면-1 / -2 / -3 | `146:34082` / `236:216` / `241:240` | route `/` | START | flat `#fef4ff` | one screen: logo at y91.5; a two-line text at y219 (Pixelify Sans Regular 24/36, `#a595ca`, the number and its noun `#8f5ffd`) that changes every 4.5 s between the three frames' lines (`src/content/start.ts`; the "0 people" / "0 cards" of -2 and -3 are the server's counts, a line with 0 is left out); hero (image 49) at y264; name / password pills at y590 / 662; START Silkscreen 32 `#5d359d`. "image 55" is an empty layer |
| 0 | `146:34077` | `0` | NEXT | bg1 (−351) | walk GIF; caption; no counter |
| 1-1 | `147:77579` | `1-1` | NEXT | bg1 (−487) | pair (355×282 at 20,278); caption |
| 1-2 / 1-3 | `147:69625` / `146:34093` | `1-2`, `1-3` | NEXT, choice | bg1 (−487) | the same pair (since 2026-11-30); labmate bubble; 4 choices at y 583 / 642 / 701 / 760 (26px lower than the other four-choice frames) |
| 2-1 | `147:79102` | `2-1` | auto | bg1 (−487) | walk GIF; no text, no NEXT in the frame |
| 2-2 / 2-3 / 2-4 | `147:79107` / `146:38319` / `147:73852` | `2-2`, `2-3`, `2-4` | NEXT, NEXT, choice | bg1 (−594) | juniors; caption; two bubbles; 20px question + 2 choices (since the rewording of 2026-12-04 the Validate answer is the upper one; the ids `v` / `i` keep their poles, HANDOVER §23) |
| 3-1 (transition) / 3-2 / 3-3 | `147:82843` / `146:48553` / `147:84610` | `3-2`, `3-3` | NEXT, choice | bg2 (−486) | desk-happy; thought bubble; 3-1 = the dip into the lab |
| 4-1 / 4-2 / 4-3 | `146:50319` / `147:86385` / `147:89919` | `4-1`, `4-2`, `4-3` | NEXT, choice, NEXT | bg2 | desk-thinking; 4-3 desk-happy "This could be an exciting new direction…" (its counter reads a leftover "3/11"; the code shows 4/11) |
| 5-1 (transition) / 5-2 / 5-3 | `147:91686` / `146:52083` / `147:88152` | `5-2`, `5-3` | NEXT, choice | bg2 | desk-frustrated (310 wide) |
| 6-1 / 6-2 / 6-3 | `148:150` / `146:42044` / `147:91695` | `6-1`, `6-2`, `6-3` | NEXT, NEXT, choice | bg2 | desk-phone + caption (NEXT>> `160:167111` added 2026-11-30); desk-call + pixel call bubble + caller portrait |
| 7-1 / 7-2 / 7-3 (transition) | `146:45840` / `147:95494` / `147:98208` | `7-1`, `7-2` | NEXT, choice | bg2 | desk-thinking; bubble; NEXT>> on 7-1 at (269,802) since 2026-12-03 (`241:234`; it was an auto screen before); 7-3 = the dip out |
| 8-1 / 8-2 / 8-3 (transition) (the last two were called 8-1 and 8-2 until 2026-12-03; the screen ids keep the old names) | `147:98222` / `147:98215` / `146:53847` | `8-1a`, `8-1b`, `8-2` | auto (600 ms: the plane moves on as the dip clears; it was 1400), NEXT, auto | bg3 (−737), frame fill `#fef4ff` | plane at x −174 → −38 → 106 (it moves); caption on the second; no counter; NEXT at y798 from here on |
| 9-1 ×3 | `147:101838` / `146:56513` / `147:98227` | `9-1a`, `9-1b`, `9-1c` | NEXT, NEXT, choice | bg4 (−536) | posters; caption at y655; mirrored bubble; NEXT>> on the second at (269,798) since 2026-12-03 (`241:236`; it was an auto screen before); 4 choices; counter 8/11 |
| 10-1 / 10-2 | `146:53852` / `147:105455` | `10-1`, `10-2` | NEXT, choice | bg4 | posters2 (mirrored node); bubble; 2 choices |
| 11-1 / 11-2 | `146:60123` / `147:108119` | `11-1`, `11-2` | NEXT, choice | bg5 (−619) | reception-me + reception-group; bubble; 4 choices |
| 12-1 / 12-2 / 12-3 (transition) | `146:64086` / `147:112084` / `147:164947` | `12-1`, `12-2` | NEXT, choice | bg5 | dinner; bubbles; 12-3 = the dip into the loading screen |
| 1-1 / 1-2 (loading), 시나리오_게임결과 | `63:23128` / `63:23156` | `14-loading` | auto | flat `#fef4ff` | computes + saves the result while the bar fills |

**Decisions where the frames are ambiguous** (told to the owner 2026-11-28; change if they answer):
- Frames with no NEXT>> (2-1, the first 8-1) advance by themselves (`auto`). 7-1 and the second 9-1 were among them until the owner gave them a NEXT>> (2026-12-03).
- The bubble on 9-1 and 10-1 is worded differently on its choice frame ("Wow, great work!…", "…still a bit skeptical about some parts of this paper."). One wording is used for both screens: the first frame's.
- Answers are worded as the frames have them, punctuation included: no full stop on 1-3's first answer, curly quotation marks on 9-1's third only (2026-12-04, HANDOVER §23).
- The counter follows the chapter's question; the frames' leftover "3/11" on 4-3, 5-1, 7-3 is not reproduced.
- The dip (Rectangle 50, `#43344d` at 73 % in the transition frames) goes fully opaque at its peak, so the scene swaps unseen.

**Text styles**: counter Silkscreen 18 `#785ce2` on a `#fef4ff` chip (5px padding) at (18,27) — drawn on 1-1 only (`161:3990`, 2026-11-30), the owner asked for it on every screen with a counter; NEXT>> Jersey 25 32 `#785ce2` at (269, 802 | 798); narration Jersey 25 24 black centred (y601; 8-1 y621 lh 1.3; first 9-1 y655); 2-4 question Jersey 25 20; pixel-bubble text Jersey 20 18 `#798ea5`; thought bubble (Rectangle 17: white, radius 66, noise + blur → `ui/bubble_thought_132.svg`) Jersey 20 18 `#393638`; call bubble and pill labels Jersey 25 18 `#393638`. Browsers set the text 1px higher than Figma (`TEXT_DY`), and Figma counts a space before a line break when centring (`figmaSpaces`).

## Gameplay art (`scripts/assets/build-scenes.py`)

Nothing is redrawn; the script crops and re-encodes the Figma images.

| File | Figma | How |
| --- | --- | --- |
| `scenes/bg1.webp`, `bg2.webp` | 배경 bg1 `147:69609` (hash `f789ab27…`, 1448×1086), bg2 `147:69612` (`ec843d11…`) | raw cropped as the node crops it (bottom-aligned), at 60 % over the frame's white |
| `scenes/bg3.webp`, `bg4.webp`, `bg5.webp` | 배경 `147:69615`, `147:69619`, `147:69622` | colour-adjusted in Figma, so the 1× node exports are used (adjustment, crop and 70 % / 60 % opacity applied), moved from the section colour `#fffaf0` onto the frame fill |
| `sprites/walk.gif` | "책을 든 아이의 픽셀 걷기 애니메이션 1" (`b4447b11…`) | the GIF as it is |
| `sprites/pair.webp` | image 53 (`e8dcfef2…`, 3-pose sheet) | first pose (291.54 % × 122.86 % crop) |
| `sprites/juniors.webp`, `desk_phone.webp`, `caller.webp` | image 54, image 146, image 90 | raw (downscaled to 3× where larger) |
| `sprites/desk_happy / desk_thinking / desk_frustrated.webp` | image 110 (`64855262…`, 5-pose sheet) | Figma's own cropped renditions of each pose |
| `sprites/desk_call.webp`, `reception_group.webp` | image 110 on 6-x (`e1aaa3e1…`), image 142 | raw cropped as the node |
| `sprites/plane / posters / posters2 / reception_me / dinner.webp` | image 112, 113, 114 (mirrored → file flipped), 118, 144 | colour-adjusted in Figma → Figma's renditions (1024px) |
| `ui/bubble_*.png`, `ui/pill_*` | Pixelated Union / Pixelated Group exports (2×, background keyed out) | unchanged from the earlier build; positions are in `BUBBLES` |

Backgrounds are WebP quality 95 (they are shown washed out), sprites lossless WebP. To rebuild: download the raws (`download_assets` → `rawImages`), the five 배경 node exports and the design-context renditions of the adjusted images into a scratch folder with `raw/`, `node_export/`, `figma_adjusted/`, then run the script. `get_design_context` on a whole frame works for frames without pixel art and gives crop percentages and opacity; colour adjustments are not exposed, compare against a render.

## Result and card pages (시나리오_게임결과)

| Frame | Node | Route | Advance | Notes |
| --- | --- | --- | --- | --- |
| 15-Result | `48:26452` (402×2090; enlarged type, re-read 2026-11-28) | route `/result` | — | type, avatar + description (purple highlights per type), 4 × 10-cell axis meters (one cell per vote, filled from the winning pole), Create Shareable Card (in code it wiggles, glints and has pixel sparkles around it until the card exists: HANDOVER §11, not in the frame) / Result Explanation (→ `/result/explain`), complement, CHI 2027 stats (all 16 types, share %, total players), share test link, Test again |
| 3-card setting (was 16-card setting) | `124:270` (402×1338: a screenshot of the built page with its two answers and a paper title, uploaded 2026-12-03 and again the same day after HANDOVER §13 and §15; `205:158` is the page as it opens, `222:150` and `219:150` the two question lists, `205:159` the list of before §15 with the owner's marks; `96:4842` no longer exists) | route `/card` | — | name / affiliation / contact / about pills; since 2026-12-03 (HANDOVER §10, laid out in code; the frames are screenshots of it) "get to know me" (an HCI research question picked from 6 and a "beyond conference" sentence picked from 5, each with its answer; two, no third since HANDOVER §15) and "my CHI’27 paper" (title); create my card publishes the card and opens `/card/mine`. The page is 1338 tall |
| 명함 이미지 (card) | `93:214` (369×431) in section "명함" `93:230` | `/card/mine` (my card hub), `/c` (what the QR opens), thumbnails in `/cards` | — | `src/components/MyCard.tsx`: name; character on a soft tile; code, type name (the collaboration + personality chips of the frame are gone since 2026-12-02; the answers and paper title that replaced them are on the card's **back**, `src/components/FlipCard.tsx`, which has no frame: tap the card to flip it, HANDOVER §9); greeting; "Tag me" QR (`qrcode.react`); contact in the footer band; pixel frame in the type colour. Save image = `html-to-image` 3× PNG. `/scan` and `/cards` were built without a design; frames 16-1 … 16-4 (`124:271` … `124:274`; 16-4 = collection) are screenshots of them. On 16-4 a selected type filter shows that type's description under the filters |
| 2-1 (result explanation) | no design frame: the owner's sketch (2026-12-03) and the Flow page's section **"결과 설명"** `226:185` (text `226:186`, one line per axis; pictures `226:187` START, `226:189` "?" + target, `226:190` chart + magnifier, `226:191` GOAL, crops of one sheet, image fill `a6c8d390…`). `205:154` is a screenshot of the page **as it was before** (402×4281, three tiles, TSVX sample) | `/result/explain` | — | Result Explanation, opened from 15 (HANDOVER §17): a strip of four cards swiped sideways, one per axis (title, the votes of the two poles, the section's description and picture, four dots; `src/content/explain.ts`, pictures in `public/explain/` built by `scripts/assets/build-explain.py`), and under it the questions that vote on the axis shown (story number, ×2 on the double ones, each choice with its pole of that axis, the player's pick in a box outlined in the type's deep colour, not labelled) |
| Type colours | label pill colour of each character on the sheet (`src/content/palette.ts`: soft, derived deep, pale page tint) | type code, buttons, highlights, chips, stat cards and the result background on 15 / 16 |
| Characters | Flow → "캐릭터" section: sheet `88:18101` (transparent 1774×887, 8×2), names/descriptions `88:18104` | `public/avatars/<code>.png` (cut out by connected components, label fragments and specks removed; drawn smoothly at one fixed scale per slot, `RESULT.avatarScale`, so all 16 characters are the same size) | | |

### Screenshots of the built pages (in 시나리오_게임결과, uploaded 2026-12-03; all of them made again after HANDOVER §19)

Frames whose only content is an image of the running app (402 wide, 2x), made
by `scripts/e2e/capture-card-flow.cjs` (TSVX sample "Eunchae Lee"; the server
is played by the script, so the stats and the people are sample data). The
design frames 1-1, 1-2 and 2-Result have real layers and were not touched.

| Frame | Node | File in `scripts/e2e/out/flow/` | Note |
| --- | --- | --- | --- |
| 1 (loading, built) | `205:150` | `1-loading.png` | new, under 1-2 |
| 2-Result (built) | `205:151` (tiles `205:152`, `205:153`) | `2-result.png` | new, under 2-Result; the card button with its glint and sparkles (HANDOVER §11) |
| 2-1 (result explanation) | `217:166` | — | **the owner's: leave it.** Their sketch of the page of HANDOVER §17 (frame `217:171`, the card's layout, on two crops of an older screenshot). The frame the built page used to be on (`205:154`) is no longer in the file |
| 2-1 (result explanation, built) | `240:150` | `2-1-result-explanation.png` | new after §19, right of 4-4: the first card ("Where to Start") and its questions, 1889 tall |
| 2-1 (result explanation, built: What to Aim for) | `240:151` | `2-1-result-explanation-aim.png` | new after §19, right of that, 1732 tall |
| 2-1 (result explanation, built: How to Argue) | `240:152` | `2-1-result-explanation-argue.png` | new after §19, under the first, 1912 tall |
| 2-1 (result explanation, built: Where to Contribute) | `240:153` | `2-1-result-explanation-contribute.png` | new after §19, right of that, 1687 tall |
| 3-card setting | `124:270` | `3-card-setting.png` | image replaced, frame 1157 → 1492 tall; again after §13 (no line under the button), 1484 tall; again after §15 (two answers, the new questions), 1338 tall; again after §19 (no hint, "submission", "pick a question"), 1287 tall |
| 3-card setting (empty) | `205:158` | `3-card-setting-empty.png` | new, under 3-card setting; again after §13, 1407 → 1399 tall; again after §15, 1338 tall; again after §19, 1287 tall |
| 3-card setting (question list: HCI research) | `222:150` | `3-card-setting-question-list.png` | new after §15: the list of the first slot; again after §19 (7 questions, nothing but the questions) |
| 3-card setting (question list: beyond conference) | `219:150` | `3-card-setting-question-list-2.png` | new after §15, under that: the list of the second slot, 5 sentences; again after §19 |
| 3-card setting (submission search) | `240:154` | `3-card-setting-submission-search.png` | new after §19, under the two question lists: the popup that looks "my CHI’27 submission" up in the programme (HANDOVER §16) |
| 4-1 (my card) | `124:271` | `4-1-my-card.png` | image replaced |
| 4-1 (my card, back) | `205:160` | `4-1-my-card-back.png` | new, right of 4-1; again after §13 (no subtitle, no footer) and §15 (two answers); again after §19 ("come to my session!" alone) |
| 4-2 (scan qr) | `124:272` | `4-2-scan-qr.png` | image replaced |
| 4-3 (scanned card) | `124:273` | `4-3-scanned-card.png` | image replaced |
| 4-3 (scanned card, back) | `205:161` | `4-3-scanned-card-back.png` | new, right of 4-3; again after §13 and §15 (the sample card has no submission) |
| 4-3 (scanned card, back: submission link) | `240:155` | `4-3-scanned-card-back-link.png` | new after §19, under 4-3 back: a card whose submission is in the programme, its title a link to the ACM Digital Library (underlined) under "come to my session!" |
| 4-4 (collection) | `124:274` | `4-4-collection.png` | image replaced |

To refresh them: run the capture script (e2e README), then the Figma MCP
`upload_assets` with `nodeIds` (one per file, raw PNG bytes so the layer names
stay) sets each image on its frame. **Look inside a frame before replacing its
image or resizing it** (`children.length`): the owner draws on these
screenshots, and a frame with their layers in it is theirs. Put the new
picture on a new frame beside it instead (HANDOVER §15). Figma keeps images up to 4096px a side: a
page taller than 2048 frame pixels is cut into equal tiles (the two "tiles"
rows; each tile is a rectangle inside the frame). If a page's height changed,
resize its frame (and its tiles) first. The section was made taller for them
(4521 → 5026). The owner moves and removes these frames (the first question
list, `205:159`, with their dots on it, and the first "2-1" frame are gone):
list the section's frames before a refresh and go by what is there.

Exports come from the Figma MCP `download_assets` tool; PNG exports of the
pixel groups fill the bounding box with the frame colour, which is keyed out
from the image border inwards.
