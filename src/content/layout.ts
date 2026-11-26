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
  /** Image under /public/ui. */
  asset: string;
  box: Rect;
  text: Rect;
  color: string;
  lineHeight: number;
}

export const BUBBLES = {
  /** Frame 2-1 / 2-2: the labmate's bubble. */
  "lab-big": {
    asset: "bubble_306x174",
    box: { x: 46, y: 177, w: 306, h: 174 },
    text: { x: 76, y: 204, w: 263, h: 92 },
    color: "#798ea5",
    lineHeight: 1.3,
  },
} satisfies Record<string, BubbleSpec>;

export type PillColor = "orange" | "pink" | "blue" | "green";

/** Single-line choice pills: 345×50 at x=28 (frame 2-2). */
export const PILL = { x: 28, w: 345, h: 50 } as const;

export const CAPTION: Rect = { x: 26, y: 655, w: 349, h: 81 };
export const NEXT: Rect = { x: 269, y: 798, w: 102, h: 31 };
export const COUNTER: Rect = { x: 34, y: 23, w: 60, h: 27 };

/** Frame 0: account screen. */
export const START = {
  logo: { x: 27, y: 167.5, w: 355, h: 91 },
  hero: { x: 39, y: 302, w: 321, h: 351 },
  namePill: { x: 95, y: 623, w: 212, h: 49 },
  passwordPill: { x: 95, y: 695, w: 212, h: 49 },
  start: { x: 244, y: 787, w: 112, h: 41 },
} as const;
