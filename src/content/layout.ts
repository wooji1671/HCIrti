/**
 * Pixel geometry of the UI, taken from the Figma "Flow → 시나리오_게임플레이"
 * frames (and 시나리오_게임결과 for the loading and result screens).
 * All numbers are in the 402×874 frame coordinate space (see <Stage />).
 */

export const FRAME = { w: 402, h: 874 } as const;

/**
 * How much of a scene shows beside the frame on the play screens (<Stage bleed>), in frame px.
 *  - `phoneW`: a phone shows the scene across its whole width however squat it
 *    is: up to 244 beside the frame on each side, which every background
 *    reaches on every screen (a test in story.test.ts holds them to it).
 *  - `maxW`: wider than a phone (tablets, desktops) the scene is a phone-shaped
 *    column, the frame plus 69 on each side, instead of the whole 1240–1672px
 *    background laid across the window.
 *  - `crop`: on screens narrower than the frame (taller than 402:874) at most
 *    this much of the frame is cut off at each side (nothing sits in its outer
 *    26px); beyond that the frame shrinks, leaving bars above and below.
 */
export const BLEED = { phoneW: 890, maxW: 540, crop: 16 } as const;

/** The 270×65 pixel button, and how far below its last button a page ends (pages scroll, see <Stage fit="page">). */
export const BUTTON_H = 65;
export const PAGE_END = 40;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The five wide backgrounds (Figma section "배경"). Each is far wider than the
 * frame: a screen shows it at some x (story.ts), the rest continues past the
 * frame's edges and fills the sides of phones squatter than 402:874.
 * Files are under /public/scenes, already cropped and at the opacity the
 * frames give them (scripts/assets/build-scenes.py). `w` is the node width;
 * all are drawn 874 high from y 0 (bg2's node is 875, bg3's 873).
 */
export const BACKGROUNDS = {
  /** bg1 (0~2): the lab corridor. */
  bg1: { file: "bg1.webp", w: 1240, h: 874 },
  /** bg2 (3~7): the lab, at the desk. */
  bg2: { file: "bg2.webp", w: 1376, h: 875 },
  /** bg3 (8): the sky on the way to CHI. */
  bg3: { file: "bg3.webp", w: 1552, h: 873 },
  /** bg4 (9~10): the poster hall. */
  bg4: { file: "bg4.webp", w: 1672, h: 874 },
  /** bg5 (11~12): the reception. */
  bg5: { file: "bg5.webp", w: 1671, h: 874 },
} as const;
export type BackgroundName = keyof typeof BACKGROUNDS;

/**
 * Character illustrations on top of the background (transparent, under
 * /public/sprites), with the box their Figma node has in the frame. Several
 * reach past the frame's edges on purpose (the juniors, the plane, the
 * posters): wider screens simply show more of them.
 */
export const SPRITES = {
  /** 0, 2-1: the walk cycle (GIF). */
  walk: { asset: "walk.gif", x: 58, y: 291, w: 286, h: 286 },
  /** 1-1 … 1-3: with the labmate. */
  pair: { asset: "pair.webp", x: 20, y: 278, w: 355, h: 282 },
  /** 2-2 … 2-4: the two juniors and their robot. */
  juniors: { asset: "juniors.webp", x: -97, y: 269, w: 596, h: 298 },
  // The five desk sprites are one character in one place (`who`): a new pose replaces the old one on the spot.
  /** 3-x, 4-3: at the desk, pleased. */
  "desk-happy": { asset: "desk_happy.webp", x: 59, y: 240, w: 285, h: 304, who: "desk" },
  /** 4-1, 4-2, 7-x: thinking. */
  "desk-thinking": { asset: "desk_thinking.webp", x: 59, y: 240, w: 285, h: 304, who: "desk" },
  /** 5-2, 5-3: head on the desk. */
  "desk-frustrated": { asset: "desk_frustrated.webp", x: 44, y: 240, w: 310, h: 304, who: "desk" },
  /** 6-1: the phone rings. */
  "desk-phone": { asset: "desk_phone.webp", x: 42, y: 275, w: 308.2, h: 288, who: "desk" },
  /** 6-2, 6-3: on the phone. */
  "desk-call": { asset: "desk_call.webp", x: 43, y: 275, w: 306, h: 286, who: "desk" },
  /** 8-1 … 8-2: the plane flies in, pauses, flies on. */
  "plane-in": { asset: "plane.webp", x: -174, y: 278, w: 478, h: 319 },
  plane: { asset: "plane.webp", x: -38, y: 278, w: 478, h: 319 },
  "plane-out": { asset: "plane.webp", x: 106, y: 278, w: 478, h: 319 },
  /** 9-1: at a poster with its author. */
  posters: { asset: "posters.webp", x: -31, y: 236, w: 460.8, h: 307.2 },
  /** 10-x: the other poster (the Figma node is mirrored; the file is already flipped). */
  posters2: { asset: "posters2.webp", x: -31, y: 236, w: 460.8, h: 307.2 },
  /** 11-x: me, and the group to join. */
  "reception-me": { asset: "reception_me.webp", x: 4, y: 227, w: 200, h: 299 },
  "reception-group": { asset: "reception_group.webp", x: 181, y: 252, w: 221, h: 265 },
  /** 12-x: around the table. */
  dinner: { asset: "dinner.webp", x: -38, y: 267, w: 514, h: 342 },
} as const;
export type SpriteName = keyof typeof SPRITES;

export interface BubbleSpec {
  /** File under /public/ui: a 2× PNG export of a pixel bubble, or the Figma SVG for the blurred one. */
  asset: string;
  /** Where the art is drawn (the SVG carries 8.4px of blur padding, already included). */
  art: Rect;
  /** Text block from the frame. */
  text: Rect;
  font: "jersey20" | "jersey25";
  color: string;
  lineHeight: number;
  /** Text box wraps inside its width; others are auto-width. */
  wrap?: boolean;
  /** Portrait drawn next to the bubble (the caller), under /public/sprites. */
  portrait?: { asset: string } & Rect;
  /** Where the pop-in animation grows from (CSS transform-origin), i.e. the tail. */
  origin?: string;
}

/** Pixel speech bubbles: Jersey 20 18px #798ea5. */
const LIGHT = { font: "jersey20", color: "#798ea5", lineHeight: 1.3 } as const;

export const BUBBLES = {
  /** 1-2, 1-3: the labmate. */
  "lab-big": { ...LIGHT, asset: "bubble_306x174.png", art: { x: 46, y: 132, w: 306, h: 174 }, text: { x: 76, y: 159, w: 263, h: 92 }, wrap: true, origin: "68% 100%" },
  /** 2-3, 2-4: junior A. */
  "junior-main": { ...LIGHT, asset: "bubble_185x150.png", art: { x: 195, y: 144, w: 185, h: 150 }, text: { x: 216, y: 172, w: 147, h: 46 }, origin: "45% 100%" },
  /** 2-3, 2-4: junior B ("Me too!!"). */
  "junior-small": { ...LIGHT, asset: "bubble_106x73.png", art: { x: 169, y: 255, w: 106, h: 73 }, text: { x: 195, y: 270, w: 53, h: 23 }, origin: "30% 100%" },
  /** 3-x, 4-x, 5-x, 7-x: my thoughts at the desk ("Rectangle 17": white, radius 66, rough blurred edge). */
  desk: { font: "jersey20", color: "#393638", lineHeight: 1.3, asset: "bubble_thought_132.svg", art: { x: 33 - 8.4, y: 138 - 8.4, w: 274 + 16.8, h: 132 + 16.8 }, text: { x: 57, y: 169, w: 242, h: 69 }, wrap: true, origin: "50% 100%" },
  /** 6-2, 6-3: the caller (Pixelated Union 190×265 + image 90). */
  call: {
    font: "jersey25",
    color: "#393638",
    lineHeight: 1.2,
    asset: "bubble_call_190x265.png",
    art: { x: 186, y: 137, w: 190, h: 265 },
    text: { x: 209, y: 186, w: 157, h: 66 },
    portrait: { asset: "caller.webp", x: 293, y: 127, w: 102, h: 92 },
    origin: "45% 100%",
  },
  /** 9-1: at the poster (mirrored node spanning x31…276; the export is already mirrored). */
  "poster-left": { ...LIGHT, asset: "bubble_245x171_left.png", art: { x: 31, y: 170, w: 245, h: 171 }, text: { x: 90, y: 201, w: 131, h: 69 }, origin: "53% 100%" },
  /** 10-x */
  poster: { ...LIGHT, asset: "bubble_245x171.png", art: { x: 129, y: 170, w: 245, h: 171 }, text: { x: 146, y: 213, w: 212, h: 46 }, origin: "43% 100%" },
  /** 11-x */
  table: { ...LIGHT, asset: "bubble_230x98.png", art: { x: 136, y: 189, w: 230, h: 98 }, text: { x: 170, y: 200, w: 163, h: 46 }, origin: "50% 100%" },
  /** 12-x: the question at the table. */
  "dinner-main": { ...LIGHT, asset: "bubble_215x150.png", art: { x: 157.36, y: 181, w: 215, h: 150 }, text: { x: 181.36, y: 214.7, w: 169, h: 46 }, origin: "43% 100%" },
  /** 12-2: "I think..." */
  "dinner-small": { ...LIGHT, asset: "bubble_106x73_think.png", art: { x: 46.36, y: 256, w: 106, h: 73 }, text: { x: 72.36, y: 271, w: 52, h: 23 }, origin: "23% 100%" },
} satisfies Record<string, BubbleSpec>;

export type BubblePreset = keyof typeof BUBBLES;

export type PillColor = "orange" | "pink" | "blue" | "green";

/** Choice pills: 345 wide; 50px single-line (x=28) or 65px two-line (x=29). */
export const PILL = { 50: { x: 28, w: 345, h: 50 }, 65: { x: 29, w: 345, h: 65 } } as const;
export type PillHeight = keyof typeof PILL;
/** Pill y's: four 50px choices, or two 65px ones (the same on every frame but 1-3, whose four sit 26px lower). */
export const PILL_YS = { 4: [557, 616, 675, 734], 2: [632, 715] } as const;

/** Narration and prompts: Jersey 25, black, centred. */
export type CaptionStyle = "intro" | "narration" | "narration-low" | "chi" | "question";
export const CAPTION_STYLES: Record<CaptionStyle, { box: Rect; lineHeight: number; size: number }> = {
  /** 0: as "narration", its box 1px to the right. */
  intro: { box: { x: 27, y: 601, w: 349, h: 87 }, lineHeight: 1.2, size: 24 },
  /** 1-1, 2-2, 6-1: 24px under the characters. */
  narration: { box: { x: 26, y: 601, w: 349, h: 87 }, lineHeight: 1.2, size: 24 },
  /** 9-1 (first): the same, lower (y 655). */
  "narration-low": { box: { x: 26, y: 655, w: 349, h: 29 }, lineHeight: 1.2, size: 24 },
  /** 8-1: under the plane. */
  chi: { box: { x: 80, y: 621, w: 242, h: 62 }, lineHeight: 1.3, size: 24 },
  /** 2-4: the question above the two choices, 20px. */
  question: { box: { x: 27, y: 567, w: 349, h: 48 }, lineHeight: 1.2, size: 20 },
};
export const CAPTION_COLOR = "#000000";

/** NEXT>>: Jersey 25 32px #785ce2 at x269; y802 on chapters 0–7, y798 from chapter 8 on (story.ts). */
export const NEXT = { x: 269, w: 96, h: 32, size: 32, color: "#785ce2" } as const;
/** "N/11": Silkscreen 18px #785ce2 on a #fef4ff chip (5px padding) at the top left (Figma 1-1, `161:3990`). */
export const COUNTER = { x: 18, y: 27, pad: 5, color: "#785ce2", background: "#fef4ff" } as const;

/** Sound on / off: a 32px chip like the counter's, mirrored to the top right (its right edge 18px from the frame's). */
export const MUTE = { x: 352, y: 29, size: 32, color: "#785ce2", background: "#fef4ff" } as const;
/** On pages whose first line carries the player's name across the whole width (result, card settings): a 24px chip above that line. */
export const MUTE_COMPACT = { x: 366, y: 2, size: 24 } as const;

/** The dip between chapters (Figma "Rectangle 50" on the (transition) frames: #43344d at 73 %). */
export const DIP = { color: "#43344d", opacity: 0.73 } as const;
/** Colour beside the scene where even the wide background ends (very wide windows). */
export const STAGE_EDGE = "#ece6f5";

/** Frame "시작화면": account screen on the flat #fef4ff page. */
export const START = {
  background: "#fef4ff",
  /** Frames 시작화면-1 … -3 (2026-12-03): the logo 75px higher than before, a line under it, the hero 13px lower. */
  logo: { x: 27, y: 91.5, w: 355, h: 91 },
  /** The line that changes (content/start.ts): Pixelify Sans 24 / 36, centred; its number in `strong`. */
  tagline: { x: 0, y: 219, w: 402, h: 72, color: "#a595ca", strong: "#8f5ffd" },
  hero: { x: 39, y: 264, w: 321, h: 351 },
  namePill: { x: 95, y: 590, w: 212, h: 49 },
  passwordPill: { x: 95, y: 662, w: 212, h: 49 },
  /** Silkscreen 32px #5d359d */
  start: { x: 145, y: 787, w: 112, h: 41, color: "#5d359d" },
} as const;

/** Frames 14-1 / 14-2 (loading). */
export const LOADING = {
  logo: { x: 27, y: 121.5, w: 355, h: 91 },
  hero: { x: 39, y: 241, w: 321, h: 351 },
  text: { x: 29, y: 619, w: 345, h: 24 },
  blocks: { x: 54, y: 691, size: 24, h: 27, gap: 6, count: 10 },
} as const;

/** Frame 15-Result (402×2090; re-read 2026-11-28 after the designer enlarged the type). */
export const RESULT = {
  /** Frame 15-Result is 402×2090; the stage scrolls. */
  h: 2090,
  title: { x: 0, y: 28, w: 402, h: 27 },
  code: { x: 0, y: 58, w: 402, h: 66 },
  name: { x: 0, y: 117, w: 402, h: 30 },
  avatar: { x: 15, y: 244, w: 182, h: 186 },
  /** Sheet-pixel → frame-pixel scale per slot, measured on the Figma frame:
   *  TSVX (227px tall) renders 171px in the main slot, PQIN (209px) 144px in
   *  the complement slot, TSVX 96px on a stats card. Avatars are bottom-centred
   *  and may overflow their slot upward by `room`; a cut-out taller than that
   *  (the four ~280px ones) is shrunk to fit so it never touches the text above. */
  avatarScale: { main: 0.75, complement: 0.69, card: 0.42 },
  /** Complement: −16 keeps the character's top at or below the description's top. */
  avatarRoom: { main: 30, complement: -16, card: 20 },
  /** Gap between the character's feet and the slot bottom in the Figma frame. */
  avatarInset: { main: 9, complement: 2, card: 5 },
  /** Widest an avatar may be drawn, so wide characters keep a gap to the text
   *  column beside them (main: ≥ 12px before the description at x198;
   *  complement: ≥ 25px after the description column, which ends at x214). */
  avatarMaxW: { main: 158, complement: 135, card: 118 },
  /** Jersey 25 24px, 8 lines × 36 in the frame (x198 w190, right edge 388); the
   *  block slides right so its longest line ends at 388. */
  description: { x: 198, y: 193, w: 190, h: 288 },
  /** The character and the description are both centred on this line (193 + 288 / 2). */
  introCenterY: 337,
  /** One row per axis, in AXES order, 80 apart: VT323 20px question centred on
   *  the frame 34px above the bar, 10-cell bar, pole names on the bar's line
   *  (Jersey 25 20px; left at x20, right ends at x382). */
  axes: [561, 641, 721, 801].map((y) => ({ label: { y: y - 34 }, bar: { x: 108, y, w: 185, h: 30 }, left: { x: 20, y }, right: { x: 382, y } })),
  /** 10 cells of 12×18 at bar.x+14+i·16, bar.y+6: five per pole, one per vote. */
  cell: { dx: 14, dy: 6, w: 12, h: 18, step: 16, count: 10 },
  cardButton: { x: 66, y: 916, w: 270, h: 65 },
  explainButton: { x: 66, y: 997, w: 270, h: 65 },
  /** Once the card exists a third button ("my card collection") sits between the two, and everything from
   *  "Result Explanation" down moves by one button step (the frame has only the two). */
  buttonStep: 81,
  complementTitle: { x: 0, y: 1135, w: 402, h: 30 },
  /** Complementary type (Figma Group 53): description (Jersey 25 20px) at
   *  (24, 1189) 190 wide; character + code as one group in the 145-wide slot at
   *  x234, Figma scale 0.69 capped by the slot, centred on the description,
   *  never above y1175 (title ends at 1165) nor below y1391 (the frame's code bottom). */
  complement: {
    text: { x: 24, y: 1189, w: 190, h: 210 },
    avatar: { x: 234, w: 145, maxH: 158 },
    scale: 0.69,
    code: { h: 33 },
    codeGap: 2,
    minTop: 1175,
    maxBottom: 1391,
  },
  statsTitle: { x: 27, y: 1457, w: 266, h: 30 },
  cards: { x: 20, y: 1511, w: 135, h: 180, gap: 15 },
  card: { avatar: { x: 17, y: 20, w: 102, h: 104 }, code: { x: 20, y: 128 }, pct: { x: 90, y: 129 }, name: { x: 22, y: 148, w: 93 } },
  /** "N people at CHI’27 / have discovered their type!" (two centred lines, Silkscreen 20px). */
  statsTotal: { x: 27, y: 1709, w: 352, h: 60 },
  shareButton: { x: 66, y: 1854, w: 270, h: 65 },
  againButton: { x: 66, y: 1947, w: 270, h: 65 },
} as const;

/** Axis cell colours, in AXES order (T/P, S/Q, V/I, X/N). */
export const AXIS_COLORS = ["#fd995f", "#e85ffd", "#68ed7e", "#8f5ffd"] as const;
export const AXIS_EMPTY = "#d9d9d9";
/** The same four as text on white (the result explanation's titles and vote counts): the cell colours, deep enough to read. */
export const AXIS_TEXT = ["#f58437", "#d94af2", "#2fb551", "#8f5ffd"] as const;

/**
 * /result/explain (402 wide; it scrolls): under the header a strip of four
 * cards, one per axis, swiped sideways, then the questions of the axis shown.
 * One column for everything: the card and the outline of a picked choice are
 * `side` from the frame's edges, and what is written in them (the card's
 * description and picture, the choices) another `inset` in. Laid out in code
 * from the owner's sketch; there is no frame.
 */
export const EXPLAIN = {
  top: 86,
  side: 25,
  inset: 15,
  /** The row of a card that holds the description and the picture: as tall as the tallest picture, so the four cards are one height. */
  art: { w: 86, h: 84 },
  /** Between two questions, and from the card to the first. */
  gap: 26,
} as const;

/**
 * Frame "3-card setting" (402 wide; it scrolls): the result header, a bigger
 * avatar, four pill inputs, "get to know me" (a research question and one
 * from "beyond conference", each with its answer), the paper title
 * and the create button. The header, avatar and pills are the
 * frame's; the text labels in the frame (name 392, contact 445, about 505)
 * are the vertical centres of the 49px pills. Everything under the pills was
 * laid out in code (the owner asked for it without a design).
 */
export const CARD = {
  /** The page's height: the create button and PAGE_END under it. */
  h: 1287,
  title: { x: 0, y: 34, w: 402, h: 24 },
  code: { x: 0, y: 58, w: 402, h: 66 },
  name: { x: 0, y: 117, w: 402, h: 24 },
  avatar: { x: 107, y: 157, w: 203, h: 207 },
  avatarScale: 0.835,
  avatarRoom: 20,
  avatarInset: 10,
  /** name, affiliation, contact, a little about me: 49px pills 4px apart. */
  pills: { x: 25, w: 352, h: 49, ys: [380, 433, 486, 539] },
  /** Section titles (and the one hint) start at x31 like the frame's text. "get to know me" has no hint: the owner took it out, so its first slot's line follows 10px under the title. */
  prompts: {
    label: { x: 31, y: 623 },
    /** The 20px line over each slot that names its list ("HCI research", "beyond conference"). */
    kind: { x: 31, w: 340, h: 20 },
    /** Two slots as wide as the pills, the second 12px under the first with its line: the question row (two lines of text fit) over the answer field. */
    slot: { x: 25, w: 352, h: 114, ys: [677, 823] },
    question: { h: 62 },
    answer: { x: 10, y: 62, w: 332, h: 42 },
  },
  /** "my CHI’27 submission" (the stored field is still `paper`), 35px under the second slot, like "get to know me" under the pills. Its hint is two 24px lines. */
  paper: {
    label: { x: 31, y: 972 },
    hint: { x: 31, y: 1001, w: 340 },
    /** Three 22px lines of the title; a longer one is cut with "…" here (the card shows all of it). */
    box: { x: 25, y: 1061, w: 352, h: 86 },
  },
  button: { x: 66, y: 1182, w: 270, h: 65 },
} as const;

/**
 * The finished card (/card/mine) and the page its QR opens (/c): a heading,
 * the 369×431 card centred, then buttons. Same 402-wide stage as the game.
 */
export const MYCARD = {
  title: { x: 0, y: 30, w: 402, h: 24 },
  subtitle: { x: 0, y: 54, w: 402, h: 18 },
  card: { x: 16, y: 86 },
  /** Four 65px buttons 10px apart under the card (the card ends at y517). */
  buttons: { x: 66, ys: [533, 608, 683, 758] },
  /** /card/mine: the "long-press to save" hint (20px) between the card and its buttons, which start lower for it. */
  hint: { x: 0, y: 527, w: 402, h: 30 },
  hubButtons: { x: 66, ys: [569, 644, 719] },
} as const;

/** /scan: the camera viewfinder (a 330px square) under the heading. */
export const SCAN = {
  view: { x: 36, y: 92, size: 330 },
  status: { x: 0, y: 440, w: 402 },
  buttons: { x: 66, ys: [533, 608, 683] },
} as const;

/** /cards: search pill, a sideways strip of type filters, the selected type's description, then 2-column thumbnails of the 369×431 card. */
export const COLLECTION = {
  search: { x: 25, y: 84, w: 352, h: 49 },
  filters: { x: 25, y: 144, h: 34, gap: 8 },
  top: 196,
  /** Description of the selected type filter: a panel at `top`, the cards start `gap` below it. */
  info: { x: 25, w: 352, gap: 16 },
  emptyTop: 92,
  scale: 0.47,
  cols: [19, 210],
  gapY: 18,
} as const;
