import type { Pole } from "./axes";
import type { PillColor } from "./layout";

/**
 * The HCIrti scenario, screen by screen — currently frames 1 … 2-2 of the
 * Figma page "Flow", section "시나리오". Frame 0 is the account screen (`/`).
 *
 * How a screen advances:
 *   - `choice`: tapping a choice records the answer and moves on
 *   - `next`:   the NEXT>> button moves on
 *   - `auto`:   no button; moves on after `durationMs`
 *
 * Screen ids, question ids and choice ids are persisted (localStorage + DB):
 * never rename them, only add new ones.
 */

/** The counter in the top-left corner reads "answered/TOTAL_QUESTIONS". */
export const TOTAL_QUESTIONS = 11;

export interface Choice {
  id: string;
  text: string;
  /** Poles this choice adds a point to. One or two letters. */
  poles: readonly Pole[];
}

export interface Bubble {
  text: string;
  /** Which Figma bubble (art + position) to use; see content/layout.ts. */
  preset: "lab-big";
}

/** A sprite drawn over the background (e.g. the player, cut out so it can move). */
export interface Actor {
  /** File under /public/sprites (without .png). */
  asset: string;
  box: { x: number; y: number; w: number; h: number };
}

interface ScreenBase {
  id: string;
  /** Figma frame name, for cross-referencing the design. */
  figma: string;
  /** File under /public/scenes (without .png). */
  background: string;
  actor?: Actor;
  /** Animation played when leaving the screen, before the next one appears. */
  exit?: "walk-right";
  bubbles?: readonly Bubble[];
  /** Narration at the bottom of the screen (Silkscreen, white). */
  caption?: string;
}

export interface NextScreen extends ScreenBase {
  advance: "next";
}

export interface AutoScreen extends ScreenBase {
  advance: "auto";
  durationMs: number;
}

export interface ChoiceScreen extends ScreenBase {
  advance: "choice";
  /** Which question this screen answers. */
  questionId: string;
  choices: readonly Choice[];
  /** Pill colours top to bottom (Figma "Pixelated Group" per frame). */
  pillColors: readonly PillColor[];
  /** Pill y positions, top to bottom, from the frame. */
  pillYs: readonly number[];
}

export type Screen = NextScreen | AutoScreen | ChoiceScreen;

const tabletsPrompt =
  "We got a project with a senior center. They received 10 tablets, \nbut no one uses them. \nWhat should we do?";

export const SCENARIO: readonly Screen[] = [
  {
    id: "1",
    figma: "1",
    // The player is cut out of the frame's art so they can walk off on NEXT.
    background: "lab_walk_empty",
    actor: { asset: "walk", box: { x: 133, y: 365.5, w: 141.5, h: 225 } },
    exit: "walk-right",
    advance: "next",
    caption: "{name}, an HCI researcher, \nheads to the lab \nfor another day of research.",
  },
  {
    id: "2-1a",
    figma: "2-1 (top)",
    background: "lab_colleague",
    advance: "next",
    caption: "hmm... something tells you today’s going to be busy day...",
  },
  {
    id: "2-1b",
    figma: "2-1",
    background: "lab_colleague",
    advance: "next",
    bubbles: [{ preset: "lab-big", text: tabletsPrompt }],
  },
  {
    id: "2-2",
    figma: "2-2",
    background: "lab_colleague",
    advance: "choice",
    questionId: "q-tablets",
    bubbles: [{ preset: "lab-big", text: tabletsPrompt }],
    pillColors: ["orange", "pink", "blue", "green"],
    pillYs: [590, 649, 708, 767],
    choices: [
      { id: "tv", poles: ["T", "V"], text: "Build a voice interface and track usage." },
      { id: "ti", poles: ["T", "I"], text: "Turn tablets into something else and observe." },
      { id: "pv", poles: ["P", "V"], text: "Survey 100 seniors about non-use." },
      { id: "pi", poles: ["P", "I"], text: "Spend a month chatting with seniors." },
    ],
  },
];

export const FIRST_SCREEN_ID = SCENARIO[0].id;

export function screenIndex(id: string): number {
  return SCENARIO.findIndex((s) => s.id === id);
}

export function getScreen(id: string): Screen | undefined {
  return SCENARIO[screenIndex(id)];
}

export function nextScreenId(id: string): string | null {
  const i = screenIndex(id);
  if (i < 0 || i + 1 >= SCENARIO.length) return null;
  return SCENARIO[i + 1].id;
}

/** "N/11": the number of the question on screen, or questions answered so far. */
export function questionNumber(id: string): number {
  const i = screenIndex(id);
  return SCENARIO.slice(0, i + 1).filter((s) => s.advance === "choice").length;
}

/** Replace `{name}` placeholders in storyline text. */
export function fill(text: string, name: string): string {
  return text.replaceAll("{name}", name || "You");
}
