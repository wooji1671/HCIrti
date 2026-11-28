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
| 3-0   | `53:44138` | `3-0`     | auto    | bare scene (cross-fade beat)                        |
| 3-1   | `50:40650` | `3-1`     | NEXT    | caption                                             |
| 3-2   | `48:7099`  | `3-2`     | NEXT    | two junior bubbles, Jersey caption at y=624         |
| 3-3   | `48:35410` | `3-3`     | choice  | 2 pills (65px) at 686/769; then 4-0 fadeout         |
| 4-0 / 4-1 | `53:45909` / `48:10822` | `4-1` | NEXT | fade in from black; dark thought bubble        |
| 4-2   | `53:44147` | `4-2`     | choice  | 2 pills at 632/715                                  |
| 5-0 (transition) | `53:49453` | `5-0` | auto | cross-fade beat                                   |
| 5-1 / 5-2 | `48:12584` / `53:45916` | `5-1`, `5-2` | NEXT, choice |                              |
| 6-0 / 6-0 (transition) | `53:47678` / `53:47682` | `6-0a`     | NEXT    | fades out; 6-1 fades in (time passes)             |
| 6-1 / 6-2 | `48:14346` / `53:47691` | `6-1`, `6-2` | NEXT, choice |                              |
| 7-0   | `48:16108` | `7-0`     | NEXT    | "Ring ring!"                                        |
| 7-1 / 7-2 | `61:161` / `48:156` | `7-1`, `7-2` | NEXT, choice | caller bubble (SVG) + portrait  |
| 7-3   | `61:2885`  | `7-3`     | NEXT    | caption                                             |
| 8-1 / 8-2 | `75:7203` / `75:4485` | `8-1`, `8-2` | NEXT, choice | short thought bubble; dinner question |
| 8-3   | `75:9925`  | `8-3`     | NEXT    | caption, then fade out (9-0 fadeout)                |
| 9-0 (fadein) / 9-1 / 9-2 | `62:2898` / `48:16113` / `62:2908` | `9-1`, `9-2` | NEXT | fade in; black captions |
| 10-0 (transition) / 10-1 / 10-2 | `62:2912` / `75:13543` / `75:9930` | `10-0`, `10-1`, `10-2` | auto, NEXT, choice | 10-0 = the screen floods opaque lavender rgb(195,190,227) (Figma colour, `wash`), the scene changes under it, then it clears; poster bubble (mirrored); poster question, 4 pills at 597/656/715/774 |
| 11-1 / 11-2 | `48:16116` / `62:2920` | `11-1`, `11-2` | NEXT, choice | 2 pills at 632/715 |
| 12-0 (transition) / 12-0 / "10-1" / "10-2" (x=5639) | `62:5581` / `62:13497` / `48:18774` / `62:9540` | `12-0a`, `12-0b`, `12-1`, `12-2` | auto, NEXT, NEXT, choice | 12-0 (transition) = the same lavender wash as 10-0 (floods over the poster hall, clears on the reception); reception; table question, 4 pills at 557/616/675/734 |
| 13-0 (transition) / 13-1 / 13-1 / 13-2 | `63:18473` / `63:20444` / `48:22731` / `63:14752` | `13-0`, `13-1a`, `13-1b`, `13-2` | auto, NEXT, auto, choice | then fade out (14-0 transition) |
| 14-1 / 14-2 (loading) | `63:23128` / `63:23156` | `14-loading` | auto | computes + saves the result while the bar fills |
| 15-Result | `48:26452` (402×2090; enlarged type, re-read 2026-11-28) | route `/result` | — | type, avatar + description (purple highlights per type), 4 × 10-cell axis meters (one cell per vote, filled from the winning pole), Create Shareable Card / Result Explanation (→ `/result/explain`), complement, CHI 2027 stats (all 16 types, share %, total players), share test link, Test again |
| 16-card setting | `96:4842` (402×1131, cream background) + "명함" section `93:230` (expression lists `93:225` / `93:226`) | route `/card` | — | name / contact / about pills, "my personality" (36) and "my collaboration style" (16) chips, one each; create my card (y1022) publishes the card and opens `/card/mine` |
| 명함 이미지 (card) | `93:214` (369×431) in section "명함" `93:230` | `/card/mine` (my card hub), `/c` (what the QR opens), thumbnails in `/cards` | — | `src/components/MyCard.tsx`: name; character on a soft tile; code, type name, collaboration + personality chips; greeting; "Tag me" QR (`qrcode.react`); contact in the footer band; pixel frame in the type colour. Save image = `html-to-image` 3× PNG. `/scan` and `/cards` were built without a design; frames 16-1 … 16-4 (`124:271` … `124:274`; 16-4 = collection) are screenshots of them. On 16-4 a selected type filter shows that type's description under the filters |
| 15-1 (result explanation) | `131:150` (402×4259, screenshot of the built page, TSVX sample) | `/result/explain` | — | Result Explanation, opened from 15: vote totals per axis with an "i" button that opens a popup explaining the four axes (`AXES` questions and pole descriptions), then the 11 questions in story order (×2 on the double ones), each choice with its pole tags (axis colours) and the player's pick outlined in the type's deep colour. Built plain on purpose; the owner had no design for it |
| Type colours | label pill colour of each character on the sheet (`src/content/palette.ts`: soft, derived deep, pale page tint) | type code, buttons, highlights, chips, stat cards and the result background on 15 / 16 |
| Characters | Flow → "캐릭터" section: sheet `88:18101` (transparent 1774×887, 8×2), names/descriptions `88:18104` | `public/avatars/<code>.png` (cut out by connected components, label fragments and specks removed; drawn smoothly at one fixed scale per slot, `RESULT.avatarScale`, so all 16 characters are the same size) | | |

Text styles come from the text nodes (Silkscreen 18 white captions and
counter; Jersey 20 18 `#798ea5` bubble text; Jersey 25 18 `#393638` pill labels;
Silkscreen 16 `#545454` field placeholders; Silkscreen 32 white START).

## Scene variant 2 — section "시나리오_시안2" (`143:68021`; was `141:150` before the owner rebuilt it)

A test version of the play screens (1 … 13-2) with simplified art: one spot
illustration per chapter on flat `#FEF4FF`, dark text, the counter top-left
at (27, 37) in purple Silkscreen and NEXT>> in purple Jersey 25 32px. The
player picks it on the start screen (`BG 1 / 2`) or with `?bg=2` on `/` or
`/play`; it is a device setting (`sceneVariant` in the store). The result and
later screens are the same in both.

| 시안2 frame (node ids of the rebuilt section) | Node | Screens | Scene (`public/scenes/simple/`) |
| --- | --- | --- | --- |
| "22" | `143:34102` | 1, 3-0 | `walk` (image 50) |
| "23" | `143:34117` | 2-1a … 2-2 | `colleague` (image 53) |
| "24" | `143:38343` | 3-1 … 3-3 | `juniors` (image 54) |
| 3/11 | `143:48577` | 4-1, 4-2, 6-0a, 8-3 | `desk_happy` |
| 4/11, 7/11 | `143:50343`, `143:45864` | 5-x, 7-0, 8-1, 8-2 | `desk_thinking` (same image) |
| 5/11 | `143:52107` | 6-1, 6-2 | `desk_frustrated` |
| 6/11 | `143:42068` | 7-1 … 7-3 | `desk_call` (+ pixel call bubble, `ui/simple/bubble_call_190x265.png`) |
| CHI | `143:53871` | 9-1, 9-2, 10-0 | `flight` (cloud tile + plane) |
| 8/11 | `143:56537` | 10-1, 10-2 | `posters` |
| 9/11 | `143:53876` | 11-1, 11-2, 12-0a | `poster2` |
| 10/11 | `143:60147` | 12-0b … 12-2 | `reception` (images 116–118) |
| 11/11 | `143:64110` | 13-x | `group` |

Scenes are pre-composed at 2× (804×1748) from the 2× layer exports, clipped to
the frame; layers that overlap (plane over clouds, the reception groups) are
keyed from the frame colour first. The per-screen data (bubble presets
`s2-*`, caption styles `s2-*`, pill y's) is `SIMPLE_SCREENS` in
`src/content/variants.ts`. 4-option pills all sit at 557/616/675/734 and 3-3's
at 632/715, as in the frames. Copy that differs in 시안2 is used there: 8-2
"Ugh, life's tough for everyone…", 9-1 "Heading to CHI 2027 in Pittsburgh!!",
11-2 "Though I'm still a bit skeptical…", 12-2 "So many people here, who do I
chat with first?". Screens with no 시안2 frame (captions, beats) reuse their
chapter's illustration and the frame-"22" narration style (Jersey 25 24px
#393638, centred at y601). The 시안2 start frame is not used (the start screen
is shared).

## Assets in `public/`

| Asset                | Figma                     | File                               |
| -------------------- | ------------------------- | ---------------------------------- |
| Start room (blurred) | image 55                  | `scenes/start_room.png`            |
| Logo chips           | frame 12-1 render, keyed  | `ui/logo.png`                      |
| Hero                 | image 49                  | `start-hero.png`                   |
| Name / password pill | image 65 / image 66       | `ui/name_pill.png`, `ui/password_pill.png` |
| Lab walk / colleague | scene_04 / scene_03 (up50px) | `scenes/lab_walk.png`, `scenes/lab_colleague.png` |
| Labmate bubble       | Pixelated Union 306×174   | `ui/bubble_306x174.png`            |
| Pills (50px)         | Pixelated Group 5/9/6/10  | `ui/pill_{orange,pink,blue,green}_50.png` |

Scene fills that Figma crops (image fill scaled and offset inside the frame)
are pre-composed into `public/scenes/*.png` at 2× (804×1748), exactly as the
frame shows them: `lab_walk` (frames 1, 3-0) 121.05 % at (−10.28 %, −10.53 %),
`lab_colleague` (2-1, 2-2) 108.47 % at (−4.23 %, −8.47 %), `lab_juniors`
(3-1 … 3-3) 108.12 % at (−1.33 %, −8.12 %); `lab_phone_call` (7-3) is
likewise pre-composited. All other scenes fill the frame at 100 %. Check the
fill transform with `get_design_context` on the image node whenever a scene
changes.

Exports come from the Figma MCP `download_assets` tool; PNG exports of the
pixel groups fill the bounding box with white, which is keyed out from the
image border inwards.
