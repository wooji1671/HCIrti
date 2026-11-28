/**
 * Pixel geometry of the UI, taken from the Figma "Flow → 시나리오" frames.
 * All numbers are in the 402×874 frame coordinate space (see <Stage />).
 */

export const FRAME = { w: 402, h: 874 } as const;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BubbleSpec {
  /** File under /public/ui: a 2× PNG export of a pixel bubble, or the Figma SVG for the blurred ones. */
  asset: string;
  /** Where the art is drawn (the exports of the dark/call bubbles carry 8.4px of blur padding, already included). */
  art: Rect;
  /** Text block from the frame. */
  text: Rect;
  font: "jersey20" | "jersey25";
  color: string;
  lineHeight: number;
  /** Mirror the art horizontally (tail on the other side). */
  flip?: boolean;
  /** Text box wraps inside its width (only the big lab bubble); others are auto-width. */
  wrap?: boolean;
  /** Portrait drawn next to the bubble (e.g. the caller), under /public/sprites. */
  portrait?: { asset: string } & Rect;
  /** Where the pop-in animation grows from (CSS transform-origin), i.e. the tail. */
  origin?: string;
}

const LIGHT = { font: "jersey20", color: "#798ea5", lineHeight: 1.3 } as const;
const DARK = { font: "jersey20", color: "#ffffff", lineHeight: 1.3 } as const;

export const BUBBLES = {
  /** 2-1 / 2-2: the labmate. */
  "lab-big": { ...LIGHT, asset: "bubble_306x174.png", art: { x: 46, y: 177, w: 306, h: 174 }, text: { x: 76, y: 204, w: 263, h: 92 }, wrap: true, origin: "68% 100%" },
  /** 3-2 / 3-3: junior A. */
  "junior-main": { ...LIGHT, asset: "bubble_185x150.png", art: { x: 195, y: 177, w: 185, h: 150 }, text: { x: 216, y: 205, w: 147, h: 46 }, origin: "45% 100%" },
  /** 3-2 / 3-3: junior B ("Me too!!"). */
  "junior-small": { ...LIGHT, asset: "bubble_106x73.png", art: { x: 169, y: 295, w: 106, h: 73 }, text: { x: 195, y: 310, w: 53, h: 23 }, origin: "30% 100%" },
  /** 4-1, 5-1, 6-1: the player's thoughts at the desk ("Rectangle 17", 274×132). */
  "desk-dark": { ...DARK, asset: "bubble_dark_132.svg", art: { x: 33 - 8.4, y: 138 - 8.4, w: 274 + 16.8, h: 132 + 16.8 }, text: { x: 57, y: 169, w: 242, h: 69 }, origin: "50% 100%" },
  /** 8-1: the shorter thought bubble (274×114). */
  "desk-dark-short": { ...DARK, asset: "bubble_dark_114.svg", art: { x: 33 - 8.4, y: 156 - 8.4, w: 274 + 16.8, h: 114 + 16.8 }, text: { x: 57, y: 187, w: 242, h: 46 }, origin: "50% 100%" },
  /** 10-1 / 10-2: at the posters, tail pointing right (Figma node is mirrored; export is pre-flipped). */
  "poster-right": { ...LIGHT, asset: "bubble_245x171_flip.png", art: { x: 96, y: 226, w: 245, h: 171 }, text: { x: 155, y: 257, w: 131, h: 69 }, origin: "60% 100%" },
  /** 11-1 / 11-2: at the posters, tail pointing left. */
  poster: { ...LIGHT, asset: "bubble_245x171.png", art: { x: 111, y: 229, w: 245, h: 171 }, text: { x: 143, y: 272, w: 164, h: 46 }, origin: "45% 100%" },
  /** 12-1 / 12-2: "Which table should I join?" */
  table: { ...LIGHT, asset: "bubble_230x98.png", art: { x: 79, y: 247, w: 230, h: 98 }, text: { x: 108, y: 270, w: 168, h: 23 }, origin: "50% 100%" },
  /** 13-1 / 13-2: the dinner question. */
  "dinner-main": { ...LIGHT, asset: "bubble_213x173.png", art: { x: 167, y: 160, w: 213, h: 173 }, text: { x: 191, y: 193.7, w: 169, h: 46 }, origin: "45% 100%" },
  /** 13-1 / 13-2: "I think..." (mirrored node; export is pre-flipped). */
  "dinner-small": { ...LIGHT, asset: "bubble_106x73_flip.png", art: { x: 61, y: 290, w: 106, h: 73 }, text: { x: 87, y: 305, w: 52, h: 23 }, origin: "70% 100%" },
  /** 7-1 / 7-2: the caller ("Union" 184×259.5 at 186,137 + image 90). */
  call: {
    font: "jersey25",
    color: "#393638",
    lineHeight: 1.2,
    asset: "bubble_call.svg",
    art: { x: 186 - 8.4, y: 137 - 8.4, w: 200.8, h: 276.3 },
    text: { x: 202, y: 181, w: 157, h: 66 },
    portrait: { asset: "caller", x: 293, y: 127, w: 102, h: 92 },
    origin: "45% 100%",
  },

  // Figma Flow → "시나리오_시안2" (simplified backgrounds, scene variant "simple").
  // Same bubble art unless noted; positions from the 시안2 frames. Files under ui/simple/
  // are 2× exports of the 시안2 nodes with the frame colour keyed out.
  /** 2-1 / 2-2 (시안2): 45px higher. */
  "s2-lab-big": { ...LIGHT, asset: "bubble_306x174.png", art: { x: 46, y: 132, w: 306, h: 174 }, text: { x: 76, y: 159, w: 263, h: 92 }, wrap: true, origin: "68% 100%" },
  "s2-junior-main": { ...LIGHT, asset: "bubble_185x150.png", art: { x: 195, y: 144, w: 185, h: 150 }, text: { x: 216, y: 172, w: 147, h: 46 }, origin: "45% 100%" },
  "s2-junior-small": { ...LIGHT, asset: "bubble_106x73.png", art: { x: 169, y: 255, w: 106, h: 73 }, text: { x: 195, y: 270, w: 53, h: 23 }, origin: "30% 100%" },
  /** 4-2, 5-2, 6-2, 8-2 (시안2): "Rectangle 17" in light lavender #e3d7fd with dark text. */
  "s2-desk": { font: "jersey20", color: "#393638", lineHeight: 1.3, asset: "simple/bubble_light_132.svg", art: { x: 33 - 8.4, y: 138 - 8.4, w: 274 + 16.8, h: 132 + 16.8 }, text: { x: 57, y: 169, w: 242, h: 69 }, origin: "50% 100%" },
  /** 7-2 (시안2): pixel call bubble (Pixelated Union 190×265) + image 90. */
  "s2-call": {
    font: "jersey25",
    color: "#393638",
    lineHeight: 1.2,
    asset: "simple/bubble_call_190x265.png",
    art: { x: 186, y: 137, w: 190, h: 265 },
    text: { x: 209, y: 186, w: 157, h: 66 },
    portrait: { asset: "caller", x: 293, y: 127, w: 102, h: 92 },
    origin: "45% 100%",
  },
  /** 10-2 (시안2): mirrored node spanning x31…276 (export already mirrored). */
  "s2-poster-left": { ...LIGHT, asset: "simple/bubble_245x171_left.png", art: { x: 31, y: 170, w: 245, h: 171 }, text: { x: 90, y: 201, w: 131, h: 69 }, origin: "53% 100%" },
  "s2-poster": { ...LIGHT, asset: "simple/bubble_245x171.png", art: { x: 129, y: 170, w: 245, h: 171 }, text: { x: 146, y: 213, w: 212, h: 46 }, origin: "43% 100%" },
  "s2-table": { ...LIGHT, asset: "bubble_230x98.png", art: { x: 136, y: 130, w: 230, h: 98 }, text: { x: 170, y: 141, w: 163, h: 46 }, origin: "50% 100%" },
  "s2-dinner-main": { ...LIGHT, asset: "simple/bubble_215x150.png", art: { x: 157, y: 175, w: 215, h: 150 }, text: { x: 181, y: 209, w: 169, h: 46 }, origin: "43% 100%" },
  "s2-dinner-small": { ...LIGHT, asset: "simple/bubble_106x73.png", art: { x: 46, y: 256, w: 106, h: 73 }, text: { x: 72, y: 271, w: 52, h: 23 }, origin: "23% 100%" },
} satisfies Record<string, BubbleSpec>;

export type BubblePreset = keyof typeof BUBBLES;

export type PillColor = "orange" | "pink" | "blue" | "green";

/** Choice pills: 345 wide; 50px single-line (x=28) or 65px two-line (x=29). */
export const PILL = { 50: { x: 28, w: 345, h: 50 }, 65: { x: 29, w: 345, h: 65 } } as const;
export type PillHeight = keyof typeof PILL;

export const CAPTION: Rect = { x: 26, y: 655, w: 349, h: 81 };
export type CaptionStyle = "silk-white" | "silk-black" | "jersey-center-624" | "s2-narration" | "s2-chi" | "s2-question";
export const CAPTION_STYLES: Record<CaptionStyle, { box: Rect; font: "silk" | "jersey25"; align: "left" | "center"; lineHeight: number; color: string; size?: number }> = {
  "silk-white": { box: CAPTION, font: "silk", align: "left", lineHeight: 1.5, color: "#ffffff" },
  /** CHI scenes (9-1, 9-2, 12-0): black on the bright floor. */
  "silk-black": { box: CAPTION, font: "silk", align: "left", lineHeight: 1.5, color: "#000000" },
  /** 3-2 / 3-3: Jersey 25, centred, just above the two pills. */
  "jersey-center-624": { box: { x: 27, y: 624, w: 349, h: 44 }, font: "jersey25", align: "center", lineHeight: 1.2, color: "#ffffff" },
  /** 시안2 frame "7" (1): Jersey 25 24px, dark, centred under the illustration. */
  "s2-narration": { box: { x: 27, y: 601, w: 349, h: 87 }, font: "jersey25", align: "center", lineHeight: 1.2, color: "#393638", size: 24 },
  /** 시안2 CHI frame (9-1): Jersey 25 24px under the plane. */
  "s2-chi": { box: { x: 80, y: 621, w: 242, h: 62 }, font: "jersey25", align: "center", lineHeight: 1.3, color: "#393638", size: 24 },
  /** 시안2 3-3: the question above the two pills. */
  "s2-question": { box: { x: 27, y: 567, w: 349, h: 44 }, font: "jersey25", align: "center", lineHeight: 1.2, color: "#393638" },
};

export const NEXT: Rect = { x: 269, y: 798, w: 102, h: 31 };
export const COUNTER: Rect = { x: 34, y: 23, w: 60, h: 27 };

/** Counter and NEXT>> per scene variant: 시안2 centres the counter at the bottom and draws both in purple. */
export const CHROME = {
  original: {
    counter: { box: COUNTER, align: "left", color: "#ffffff" },
    next: { box: NEXT, font: "silk", size: 24, color: "#ffffff" },
  },
  simple: {
    counter: { box: { x: 0, y: 804, w: 402, h: 27 }, align: "center", color: "#785ce2" },
    next: { box: { x: 269, y: 802, w: 96, h: 32 }, font: "jersey25", size: 32, color: "#785ce2" },
  },
} as const;

/** "Ring" / "ring!" on frame 7-0 (Silkscreen Bold 20, #f9d782). */
export const SFX = [
  { text: "Ring", box: { x: 285, y: 390, w: 70, h: 42 } },
  { text: "ring!", box: { x: 316, y: 414, w: 75, h: 30 } },
] as const;

/** Frame 0: account screen. */
export const START = {
  logo: { x: 27, y: 167.5, w: 355, h: 91 },
  hero: { x: 39, y: 302, w: 321, h: 351 },
  namePill: { x: 95, y: 623, w: 212, h: 49 },
  passwordPill: { x: 95, y: 695, w: 212, h: 49 },
  start: { x: 244, y: 787, w: 112, h: 41 },
} as const;

/** Frames 14-1 / 14-2 (loading). */
export const LOADING = {
  logo: { x: 27, y: 121.5, w: 355, h: 91 },
  hero: { x: 39, y: 241, w: 321, h: 351 },
  text: { x: 29, y: 619, w: 345, h: 24 },
  blocks: { x: 54, y: 691, size: 24, h: 27, gap: 6, count: 10 },
} as const;

/** Frame 15-Result (402×1507). */
export const RESULT = {
  /** Frame 15-Result is 402×1801; the stage scrolls. */
  h: 1801,
  title: { x: 0, y: 34, w: 402, h: 24 },
  code: { x: 0, y: 58, w: 402, h: 66 },
  name: { x: 0, y: 117, w: 402, h: 24 },
  avatar: { x: 15, y: 176, w: 182, h: 186 },
  /** Sheet-pixel → frame-pixel scale per slot, measured on the Figma frame:
   *  TSVX (227px tall) renders 171px in the main slot, PQIN (209px) 144px in
   *  the complement slot, TSVX 96px on a stats card. Avatars are bottom-centred
   *  and may overflow their slot upward by `room`; a cut-out taller than that
   *  (the four ~280px ones) is shrunk to fit so it never touches the text above. */
  avatarScale: { main: 0.75, complement: 0.69, card: 0.42 },
  /** The complement slot sits right under its title, so no overflow there. */
  /** Complement: −16 keeps the character's top at or below the description's
   *  top (y989), so it never crowds the "Find Your Complementary" title. */
  avatarRoom: { main: 30, complement: -16, card: 20 },
  /** Gap between the character's feet and the slot bottom in the Figma frame. */
  avatarInset: { main: 9, complement: 2, card: 5 },
  /** Widest an avatar may be drawn, so wide characters keep a gap to the text
   *  column beside them (main: ≥ 12px before the description at x198;
   *  complement: ≥ 25px after the description column, which ends at x214). */
  avatarMaxW: { main: 158, complement: 135, card: 118 },
  /** Right edge 382 = the right pole labels' right edge; the block slides right so its longest line ends there. */
  description: { x: 198, y: 191, w: 184, h: 162 },
  /** The character and the description are both centred on this line: the centre
   *  of the frame's 6-line description (191 + 162 / 2), so shorter texts and
   *  smaller characters do not leave a gap above one of them. */
  introCenterY: 272,
  /** One row per axis, in AXES order: VT323 question centred over the bar,
   *  10-cell bar, pole names (Jersey 25 20px; left at x20, right ends at x382). */
  axes: [
    // Figma Group 63–67: the pole names sit on the same 30px line as their bar.
    { label: { y: 415 }, bar: { x: 108, y: 437, w: 185, h: 30 }, left: { x: 20, y: 437 }, right: { x: 382, y: 437 } },
    { label: { y: 476 }, bar: { x: 108, y: 498, w: 185, h: 30 }, left: { x: 20, y: 498 }, right: { x: 382, y: 498 } },
    { label: { y: 537 }, bar: { x: 108, y: 559, w: 185, h: 30 }, left: { x: 20, y: 559 }, right: { x: 382, y: 559 } },
    { label: { y: 598 }, bar: { x: 108, y: 620, w: 185, h: 30 }, left: { x: 20, y: 620 }, right: { x: 382, y: 620 } },
  ],
  /** 10 cells of 12×18 at bar.x+14+i·16, bar.y+6: five per pole, one per vote. */
  cell: { dx: 14, dy: 6, w: 12, h: 18, step: 16, count: 10 },
  cardButton: { x: 66, y: 710, w: 270, h: 65 },
  explainButton: { x: 66, y: 803, w: 270, h: 65 },
  complementTitle: { x: 0, y: 935, w: 402, h: 30 },
  /** Complementary type (Figma Group 53): description at (24, 989) 190 wide;
   *  character + code as one group in the 145-wide slot at x234, Figma scale
   *  0.69 capped by the slot, centred on the description, never above y975
   *  (title ends at 965) nor below y1166 (the frame's code bottom). */
  complement: {
    text: { x: 24, y: 989, w: 190, h: 162 },
    avatar: { x: 234, w: 145, maxH: 154 },
    scale: 0.69,
    code: { h: 33 },
    codeGap: 4,
    minTop: 975,
    maxBottom: 1166,
  },
  statsTitle: { x: 27, y: 1216, w: 213, h: 24 },
  cards: { x: 20, y: 1253, w: 135, h: 180, gap: 15 },
  card: { avatar: { x: 17, y: 20, w: 102, h: 104 }, code: { x: 20, y: 128 }, pct: { x: 90, y: 129 }, name: { x: 22, y: 148, w: 93 } },
  /** "N people at CHI 2027 / have discovered their type!" (two centred lines). */
  statsTotal: { x: 0, y: 1451, w: 402, h: 42 },
  shareButton: { x: 66, y: 1538, w: 270, h: 65 },
  againButton: { x: 66, y: 1631, w: 270, h: 65 },
} as const;

/** Axis cell colours, in AXES order (T/P, S/Q, V/I, X/N). */
export const AXIS_COLORS = ["#fd995f", "#e85ffd", "#68ed7e", "#8f5ffd"] as const;
export const AXIS_EMPTY = "#d9d9d9";

/**
 * Frame 16-card setting (402×1131): the result header, a bigger avatar,
 * three pill inputs, two chip strips and the create button. Coordinates are
 * the frame's; the text labels in the frame (name 392, contact 445, about
 * 505) are the vertical centres of the 49px pills.
 */
export const CARD = {
  h: 1157,
  title: { x: 0, y: 34, w: 402, h: 24 },
  code: { x: 0, y: 58, w: 402, h: 66 },
  name: { x: 0, y: 117, w: 402, h: 24 },
  avatar: { x: 107, y: 157, w: 203, h: 207 },
  avatarScale: 0.835,
  avatarRoom: 20,
  avatarInset: 10,
  /** name, affiliation, contact, a little about me: 49px pills 4px apart. */
  pills: { x: 25, w: 352, h: 49, ys: [380, 433, 486, 539] },
  /** Section titles and chip strips start at x31 like the frame's text. */
  personality: { label: { x: 31, y: 623 }, chips: { x: 31, y: 664 } },
  collaboration: { label: { x: 31, y: 834 }, chips: { x: 31, y: 874 } },
  /** Chips sit in 3 rows that scroll sideways (3 × 34 + 2 × 9 = 120 tall). */
  chip: { h: 34, gap: 9, px: 10, rows: 3 },
  /** The frame's button slot (y1037) nudged up 20px, then down 46px for the affiliation pill. */
  button: { x: 66, y: 1068, w: 270, h: 65 },
  note: { y: 1138 },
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
} as const;

/** /scan: the camera viewfinder (a 330px square) under the heading. */
export const SCAN = {
  view: { x: 36, y: 92, size: 330 },
  status: { x: 0, y: 440, w: 402 },
  buttons: { x: 66, ys: [533, 608, 683] },
} as const;

/** /cards: search pill, a sideways strip of type filters, then 2-column thumbnails of the 369×431 card. */
export const COLLECTION = {
  search: { x: 25, y: 84, w: 352, h: 49 },
  filters: { x: 25, y: 144, h: 34, gap: 8 },
  top: 196,
  emptyTop: 92,
  scale: 0.47,
  cols: [19, 210],
  gapY: 18,
} as const;
