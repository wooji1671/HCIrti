import type { Pole } from "./axes";
import type { BubblePreset, CaptionStyle, PillColor, PillHeight } from "./layout";

/**
 * The HCIrti scenario, screen by screen — frames 1 … 8-3 of the Figma page
 * "Flow", section "시나리오". Frame 0 is the account screen (`/`).
 *
 * How a screen advances:
 *   - `choice`: tapping a choice records the answer and moves on
 *   - `next`:   the NEXT>> button moves on
 *   - `auto`:   no button; moves on after `durationMs`
 *
 * Transitions between screens:
 *   - default: cross-fade of the background (frames named "(transition)")
 *   - `exit: "fade"` on the screen being left: dip to black ("(fadeout)")
 *   - `enter: "fade"` on the screen arriving: fade up from black ("(fadein)")
 *
 * Screen ids, question ids and choice ids are persisted (localStorage + DB):
 * never rename them, only add new ones.
 */

/** The counter in the top-left corner reads "question/TOTAL_QUESTIONS". */
export const TOTAL_QUESTIONS = 11;

const BEAT = 1400; // ms for a "(transition)" screen: the scene alone, no text
const LINGER = 3000; // ms for a caption with no NEXT button

export interface Choice {
  id: string;
  text: string;
  /** Poles this choice adds a point to. One or two letters. */
  poles: readonly Pole[];
}

export interface Bubble {
  text: string;
  /** Which Figma bubble (art + position) to use; see content/layout.ts. */
  preset: BubblePreset;
}

interface ScreenBase {
  id: string;
  /** Figma frame name, for cross-referencing the design. */
  figma: string;
  /** File under /public/scenes (without .png). */
  background: string;
  bubbles?: readonly Bubble[];
  caption?: string;
  captionStyle?: CaptionStyle;
  /** Show the "Ring ring!" sound-effect text (layout.SFX). */
  sfx?: boolean;
  enter?: "fade";
  exit?: "fade";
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
  pillHeight: PillHeight;
  /** Pill colours top to bottom (Figma "Pixelated Group" per frame). */
  pillColors: readonly PillColor[];
  /** Pill y positions, top to bottom, from the frame. */
  pillYs: readonly number[];
}

export type Screen = NextScreen | AutoScreen | ChoiceScreen;

// Recurring lines ------------------------------------------------------------

const tabletsPrompt =
  "We got a project with a senior center. They received 10 tablets, \nbut no one uses them. \nWhat should we do?";
const juniorBubbles: readonly Bubble[] = [
  { preset: "junior-main", text: "Research is so hard... \nPlease be my mentor!" },
  { preset: "junior-small", text: "Me too!!" },
];
const coauthorCaption = "Whose family communication device study \nwould you co-author?";
const readingPrompt = "It's my turn to pick a paper for \nthis week's lab reading group. \nWhat should I share?";
const topicPrompt = "Technology keeps advancing. \nWhat direction should \nmy next research take?";
const aiPrompt = "I've picked my topic, \nbut AI solved it overnight! \nWhat's next?";
const callBubble: Bubble = { preset: "call", text: "“Hey, buddy... \nResearch life has been \nso hard lately...”" };
const dinnerPrompt = "Phew... I'm getting hungry.\nWhat should I have for dinner?";

// The scenario -----------------------------------------------------------------

export const SCENARIO: readonly Screen[] = [
  // 1 · A day at the lab
  { id: "1", figma: "1", background: "lab_walk", advance: "next",
    caption: "{name}, an HCI researcher, \nheads to the lab \nfor another day of research." },

  // 2 · The senior-center tablets
  { id: "2-1a", figma: "2-1 (top)", background: "lab_colleague", advance: "next",
    caption: "hmm... something tells you today’s going to be busy day..." },
  { id: "2-1b", figma: "2-1", background: "lab_colleague", advance: "next",
    bubbles: [{ preset: "lab-big", text: tabletsPrompt }] },
  { id: "2-2", figma: "2-2", background: "lab_colleague", advance: "choice", questionId: "q-tablets",
    bubbles: [{ preset: "lab-big", text: tabletsPrompt }],
    pillHeight: 50, pillColors: ["orange", "pink", "blue", "green"], pillYs: [590, 649, 708, 767],
    choices: [
      { id: "tv", poles: ["T", "V"], text: "Build a voice interface and track usage." },
      { id: "ti", poles: ["T", "I"], text: "Turn tablets into something else and observe." },
      { id: "pv", poles: ["P", "V"], text: "Survey 100 seniors about non-use." },
      { id: "pi", poles: ["P", "I"], text: "Spend a month chatting with seniors." },
    ] },

  // 3 · The juniors
  { id: "3-0", figma: "3-0", background: "lab_walk", advance: "auto", durationMs: BEAT },
  { id: "3-1", figma: "3-1", background: "lab_juniors", advance: "next",
    caption: "OH? You spot two junior lab members heading your way." },
  { id: "3-2", figma: "3-2", background: "lab_juniors", advance: "next",
    bubbles: juniorBubbles, caption: coauthorCaption, captionStyle: "jersey-center-624" },
  { id: "3-3", figma: "3-3", background: "lab_juniors", advance: "choice", questionId: "q-coauthor", exit: "fade",
    bubbles: juniorBubbles, caption: coauthorCaption, captionStyle: "jersey-center-624",
    pillHeight: 65, pillColors: ["orange", "blue"], pillYs: [686, 769],
    choices: [
      { id: "i", poles: ["I"], text: "Study one family closely \nand observe their stories over 3 years." },
      { id: "v", poles: ["V"], text: "Track device usage \nacross 1000 families for 3 weeks." },
    ] },

  // 4 · Paper reading day (4-0 fadeout → fadein)
  { id: "4-1", figma: "4-0 (fadein) / 4-1", background: "desk_happy", advance: "next", enter: "fade",
    bubbles: [{ preset: "desk-dark", text: readingPrompt }] },
  { id: "4-2", figma: "4-2", background: "desk_happy", advance: "choice", questionId: "q-reading-group",
    bubbles: [{ preset: "desk-dark", text: readingPrompt }],
    pillHeight: 65, pillColors: ["orange", "blue"], pillYs: [632, 715],
    choices: [
      { id: "n", poles: ["N"], text: "A classic HCI paper, still full of insight" },
      { id: "x", poles: ["X"], text: "An interesting column \nby a famous scholar from another field" },
    ] },

  // 5 · My next research topic
  { id: "5-0", figma: "5-0 (transition)", background: "desk_thinking", advance: "auto", durationMs: BEAT },
  { id: "5-1", figma: "5-1", background: "desk_thinking", advance: "next",
    bubbles: [{ preset: "desk-dark", text: topicPrompt }] },
  { id: "5-2", figma: "5-2", background: "desk_thinking", advance: "choice", questionId: "q-next-topic",
    bubbles: [{ preset: "desk-dark", text: topicPrompt }],
    pillHeight: 65, pillColors: ["green", "pink"], pillYs: [632, 715],
    choices: [
      { id: "t", poles: ["T"], text: "Study interactions between AI agents, \nwithout humans." },
      { id: "p", poles: ["P"], text: "Ask what people really need. \nDo we even need technology?" },
    ] },

  // 6 · AI stole my idea
  { id: "6-0a", figma: "6-0", background: "desk_happy", advance: "next",
    caption: "this could be an exciting new direction.\nlet’s see where it takes me!" },
  { id: "6-0b", figma: "6-0 (transition)", background: "desk_happy", advance: "auto", durationMs: BEAT },
  { id: "6-1", figma: "6-1", background: "desk_frustrated", advance: "next",
    bubbles: [{ preset: "desk-dark", text: aiPrompt }] },
  { id: "6-2", figma: "6-2", background: "desk_frustrated", advance: "choice", questionId: "q-ai",
    bubbles: [{ preset: "desk-dark", text: aiPrompt }],
    pillHeight: 65, pillColors: ["pink", "green"], pillYs: [632, 715],
    choices: [
      { id: "s", poles: ["S"], text: "Use AI as a tool and \ntackle a bigger problem." },
      { id: "q", poles: ["Q"], text: "Ask what we lose \nwhen AI does research for us." },
    ] },

  // 7 · A late-night call
  { id: "7-0", figma: "7-0", background: "desk_phone_ringing", advance: "next", sfx: true },
  { id: "7-1", figma: "7-1", background: "desk_phone_call", advance: "next", bubbles: [callBubble] },
  { id: "7-2", figma: "7-2", background: "desk_phone_call", advance: "choice", questionId: "q-call",
    bubbles: [callBubble],
    pillHeight: 50, pillColors: ["orange", "pink", "blue", "green"], pillYs: [588, 647, 706, 765],
    choices: [
      { id: "sv", poles: ["S", "V"], text: "\"Have you tried exercising and sleeping well?\"" },
      { id: "si", poles: ["S", "I"], text: "\"I know someone you should grab coffee with!\"" },
      { id: "qv", poles: ["Q", "V"], text: "\"Let's look back on your day and find out why.\"" },
      { id: "qi", poles: ["Q", "I"], text: "\"Hmm... what is being a researcher, really?\"" },
    ] },
  { id: "7-3", figma: "7-3", background: "lab_phone_call", advance: "next",
    caption: "Research is tough... but I'm glad we're in this together!" },

  // 8 · Dinner
  { id: "8-1", figma: "8-1", background: "desk_thinking", advance: "next",
    bubbles: [{ preset: "desk-dark-short", text: dinnerPrompt }] },
  // Axis tags for the dinner question are not in the Figma storyline yet; the
  // pairs below (N/X × V/I) follow the pattern of the other 4-choice questions.
  { id: "8-2", figma: "8-2", background: "desk_thinking", advance: "choice", questionId: "q-dinner",
    bubbles: [{ preset: "desk-dark-short", text: dinnerPrompt }],
    pillHeight: 50, pillColors: ["orange", "pink", "blue", "green"], pillYs: [586, 645, 704, 763],
    choices: [
      { id: "nv", poles: ["N", "V"], text: "My usual spot, my usual dish" },
      { id: "xv", poles: ["X", "V"], text: "A new place with 10,000 reviews" },
      { id: "ni", poles: ["N", "I"], text: "My usual spot, whatever feels right today" },
      { id: "xi", poles: ["X", "I"], text: "A no-name alley spot, on gut feeling" },
    ] },
  { id: "8-3", figma: "8-3", background: "desk_happy", advance: "auto", durationMs: LINGER, exit: "fade",
    caption: "Another day in the lab, complete!\nLet's keep going until CHI 2027!" },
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

/** Chapter of a screen id: "7-3" → "7", "2-1a" → "2". */
export function chapterOf(id: string): string {
  return id.split("-")[0];
}

/**
 * The "N/11" counter, as on the frames. Every screen of a chapter shows that
 * chapter's question number (3-0 … 3-3 → 2, 7-0 … 7-3 → 6). A chapter without
 * a question shows the next question's number, and screens before the first
 * question show 0.
 */
export function questionNumber(id: string): number {
  const chapter = chapterOf(id);
  const choices = SCENARIO.filter((s) => s.advance === "choice");
  const own = choices.findIndex((s) => chapterOf(s.id) === chapter);
  if (own >= 0) return own + 1;
  const i = screenIndex(id);
  const answered = SCENARIO.slice(0, i).filter((s) => s.advance === "choice").length;
  return answered === 0 ? 0 : answered + 1;
}

/** Replace `{name}` placeholders in storyline text. */
export function fill(text: string, name: string): string {
  return text.replaceAll("{name}", name || "You");
}
