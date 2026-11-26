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

export type BubblePreset =
  | "lab-big"
  | "junior-main"
  | "junior-small"
  | "desk-dark"
  | "call"
  | "poster"
  | "table"
  | "dinner-main"
  | "dinner-small";

export interface BubbleSpec {
  /** Image under /public/ui (pixel bubbles) or "dark" / "call" for the SVG ones. */
  kind: "image" | "dark" | "call";
  asset?: string;
  box: Rect;
  text: Rect;
  /** Mirror the bubble art horizontally (tail on the other side). */
  flip?: boolean;
  font: "jersey20" | "jersey25";
  color: string;
  lineHeight: number;
  align?: "left" | "center";
  /** Figma text box wraps inside its width (only the big lab bubble); others are auto-width. */
  wrap?: boolean;
  portrait?: Rect;
}

export const BUBBLES: Record<BubblePreset, BubbleSpec> = {
  "lab-big": { kind: "image", asset: "bubble_306x174", box: { x: 46, y: 177, w: 306, h: 174 }, text: { x: 76, y: 204, w: 263, h: 92 }, font: "jersey20", color: "#798ea5", lineHeight: 1.3, wrap: true },
  "junior-main": { kind: "image", asset: "bubble_185x150", box: { x: 195, y: 177, w: 185, h: 150 }, text: { x: 216, y: 205, w: 147, h: 46 }, font: "jersey20", color: "#798ea5", lineHeight: 1.3 },
  "junior-small": { kind: "image", asset: "bubble_106x73", box: { x: 169, y: 295, w: 106, h: 73 }, text: { x: 195, y: 310, w: 53, h: 23 }, font: "jersey20", color: "#798ea5", lineHeight: 1.3 },
  "desk-dark": { kind: "dark", box: { x: 33, y: 138, w: 274, h: 132 }, text: { x: 57, y: 169, w: 242, h: 69 }, font: "jersey20", color: "#ffffff", lineHeight: 1.3 },
  call: { kind: "call", box: { x: 182, y: 138, w: 184, h: 152 }, text: { x: 202, y: 181, w: 157, h: 66 }, font: "jersey25", color: "#393638", lineHeight: 1.2, portrait: { x: 293, y: 127, w: 102, h: 92 } },
  poster: { kind: "image", asset: "bubble_245x171", box: { x: 27, y: 279, w: 245, h: 171 }, text: { x: 59, y: 322, w: 164, h: 46 }, font: "jersey20", color: "#798ea5", lineHeight: 1.3 },
  table: { kind: "image", asset: "bubble_230x98", box: { x: 79, y: 247, w: 230, h: 98 }, text: { x: 108, y: 270, w: 168, h: 23 }, font: "jersey20", color: "#798ea5", lineHeight: 1.3 },
  "dinner-main": { kind: "image", asset: "bubble_213x173", box: { x: 167, y: 160, w: 213, h: 173 }, text: { x: 191, y: 194, w: 169, h: 46 }, font: "jersey20", color: "#798ea5", lineHeight: 1.3 },
  "dinner-small": { kind: "image", asset: "bubble_106x73", box: { x: 61, y: 290, w: 106, h: 73 }, text: { x: 87, y: 305, w: 52, h: 23 }, flip: true, font: "jersey20", color: "#798ea5", lineHeight: 1.3 },
};

export type PillColor = "orange" | "pink" | "blue" | "green";

export interface PillRow {
  color: PillColor;
  box: Rect;
}

/** Four single-line choices (frames 2-2, 7-2, 10-2). */
export const PILLS_4: readonly PillRow[] = [557, 616, 675, 734].map((y, i) => ({
  color: (["orange", "pink", "blue", "green"] as const)[i],
  box: { x: 28, y, w: 345, h: 50 },
}));

/** Two two-line choices. Colors differ per frame, so pass them in. */
export function pills2(colors: [PillColor, PillColor], ys: [number, number] = [632, 715]): PillRow[] {
  return ys.map((y, i) => ({ color: colors[i], box: { x: 29, y, w: 345, h: 65 } }));
}

export const CAPTION: Rect = { x: 26, y: 655, w: 349, h: 81 };

export type CaptionStyle = "silk-white" | "silk-black" | "jersey-center-624";

export const CAPTION_STYLES: Record<CaptionStyle, { box: Rect; font: "silk" | "jersey25"; color: string; align: "left" | "center"; lineHeight: number }> = {
  "silk-white": { box: CAPTION, font: "silk", color: "#ffffff", align: "left", lineHeight: 1.5 },
  "silk-black": { box: CAPTION, font: "silk", color: "#000000", align: "left", lineHeight: 1.5 },
  // Frames 3-2 / 3-3: Jersey 25, centred, sitting above the two pills.
  "jersey-center-624": { box: { x: 27, y: 624, w: 349, h: 44 }, font: "jersey25", color: "#ffffff", align: "center", lineHeight: 1.2 },
};
export const NEXT: Rect = { x: 269, y: 798, w: 102, h: 31 };

/** "Ring" / "ring!" on frame 7-0. */
export const SFX = [
  { text: "Ring", box: { x: 285, y: 390, w: 70, h: 42 } },
  { text: "ring!", box: { x: 316, y: 414, w: 75, h: 30 } },
] as const;

export const START = {
  logo: { x: 27, y: 167.5, w: 355, h: 91 },
  hero: { x: 39, y: 302, w: 321, h: 351 },
  namePill: { x: 95, y: 623, w: 212, h: 49 },
  nameText: { x: 116, y: 635, w: 170, h: 24 },
  start: { x: 244, y: 787, w: 112, h: 41 },
} as const;

export const LOADING = {
  logo: { x: 27, y: 121.5, w: 355, h: 91 },
  hero: { x: 39, y: 241, w: 321, h: 351 },
  text: { x: 29, y: 619, w: 345, h: 24 },
  blocks: { x: 54, y: 691, size: 24, h: 27, gap: 6, count: 10 },
} as const;

export const RESULT = {
  h: 1345,
  title: { x: 79, y: 34, w: 244, h: 24 },
  code: { x: 113, y: 58, w: 175, h: 66 },
  name: { x: 107, y: 117, w: 188, h: 24 },
  avatar: { x: 20, y: 158, w: 182, h: 186 },
  description: { x: 203, y: 173, w: 190, h: 162 },
  axes: [392, 456, 516, 576].map((y, i) => ({
    label: { x: 60, y: [369, 434, 493, 557][i], w: 282, h: 18 },
    bar: { x: 108, y, w: 185, h: 30 },
    left: { x: 20, y: y + 6, w: 80, h: 24 },
    right: { x: 302, y: y + 6, w: 80, h: 24 },
  })),
  complementTitle: { x: 27, y: 648, w: 332, h: 30 },
  complementDescription: { x: 28, y: 702, w: 190, h: 162 },
  complementAvatar: { x: 238, y: 686, w: 145, h: 158 },
  complementCode: { x: 238, y: 846, w: 145, h: 33 },
  statsTitle: { x: 27, y: 929, w: 213, h: 24 },
  cards: { x: 20, y: 966, w: 135, h: 180, gap: 15 },
  card: { avatar: { x: 17, y: 20, w: 102, h: 104 }, code: { x: 20, y: 128 }, pct: { x: 90, y: 129 }, name: { x: 22, y: 148, w: 93 } },
  button: { x: 69, y: 1246, w: 270, h: 65 },
} as const;

export const AXIS_COLORS = ["#fd995f", "#e85ffd", "#68ed7e", "#8f5ffd"] as const;
