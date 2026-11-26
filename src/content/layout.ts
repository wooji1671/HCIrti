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
} satisfies Record<string, BubbleSpec>;

export type BubblePreset = keyof typeof BUBBLES;

export type PillColor = "orange" | "pink" | "blue" | "green";

/** Choice pills: 345 wide; 50px single-line (x=28) or 65px two-line (x=29). */
export const PILL = { 50: { x: 28, w: 345, h: 50 }, 65: { x: 29, w: 345, h: 65 } } as const;
export type PillHeight = keyof typeof PILL;

export const CAPTION: Rect = { x: 26, y: 655, w: 349, h: 81 };
export type CaptionStyle = "silk-white" | "silk-black" | "jersey-center-624";
export const CAPTION_STYLES: Record<CaptionStyle, { box: Rect; font: "silk" | "jersey25"; align: "left" | "center"; lineHeight: number; color: string }> = {
  "silk-white": { box: CAPTION, font: "silk", align: "left", lineHeight: 1.5, color: "#ffffff" },
  /** CHI scenes (9-1, 9-2, 12-0): black on the bright floor. */
  "silk-black": { box: CAPTION, font: "silk", align: "left", lineHeight: 1.5, color: "#000000" },
  /** 3-2 / 3-3: Jersey 25, centred, just above the two pills. */
  "jersey-center-624": { box: { x: 27, y: 624, w: 349, h: 44 }, font: "jersey25", align: "center", lineHeight: 1.2, color: "#ffffff" },
};

export const NEXT: Rect = { x: 269, y: 798, w: 102, h: 31 };
export const COUNTER: Rect = { x: 34, y: 23, w: 60, h: 27 };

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
