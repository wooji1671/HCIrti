import type { Pole } from "./axes";
import type { BubblePreset, CaptionStyle, PillColor, PillHeight } from "./layout";

/**
 * The HCIrti scenario, screen by screen — frames 1 … 14 of the Figma page
 * "Flow", section "시나리오". Frame 0 is the account screen (`/`).
 *
 * How a screen advances:
 *   - `choice`: tapping a choice records the answer and moves on
 *   - `next`:   the NEXT>> button moves on
 *   - `auto`:   no button; moves on after `durationMs`
 *
 * Transitions between screens:
 *   - default: cross-fade of the background (bare "(transition)" frames are
 *     `auto` beats)
 *   - `exit: "fade"` on the screen being left: dip to black ("(fadeout)")
 *   - `enter: "fade"` on the screen arriving: fade up from black ("(fadein)")
 *   - both together = a chapter break that reads as time passing
 *
 * Screen ids, question ids and choice ids are persisted (localStorage + DB):
 * never rename them, only add new ones.
 */

/** The counter in the top-left corner reads "question/TOTAL_QUESTIONS". */
export const TOTAL_QUESTIONS = 11;

const BEAT = 1400; // ms for a "(transition)" screen: the scene alone, no text
/** Figma 10-0 (transition) colour, used opaque: the screen turns lavender while the scene changes underneath. */
const LAVENDER_WASH = "rgb(195, 190, 227)";
/** How long a wash screen (10-0, 12-0) lasts, including its 200 ms flood-in. */
const WASH_BEAT = 600;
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
  /** Tint laid over the scene while this screen shows; fades in on entry and out
   *  as the next screen (and its scene) arrives. Figma "Rectangle 50" on 10-0. */
  wash?: string;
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

/** Frames 14-1 / 14-2: the result is computed and saved while the bar fills, then /result opens. */
export interface LoadingScreen {
  id: string;
  figma: string;
  advance: "loading";
  durationMs: number;
}

export type Screen = NextScreen | AutoScreen | ChoiceScreen | LoadingScreen;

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
const posterBubble: Bubble = { preset: "poster-right", text: "Wow, great work! \nIs that the author? \nI should go say....." };
const badPaperBubble: Bubble = { preset: "poster", text: "Hmm... I'm not quite \nconvinced by this paper." };
const tableBubble: Bubble = { preset: "table", text: "Which table should I join?" };
const goodPaperBubble: Bubble = { preset: "dinner-main", text: "What do you think makes \nan HCI paper meaningful?" };
const iThinkBubble: Bubble = { preset: "dinner-small", text: "I think..." };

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
  // 6-0 → 6-1: time passes (fade out, fade in), per the designer.
  { id: "6-0a", figma: "6-0", background: "desk_happy", advance: "next", exit: "fade",
    caption: "this could be an exciting new direction.\nlet’s see where it takes me!" },
  { id: "6-1", figma: "6-0 (transition) / 6-1", background: "desk_frustrated", advance: "next", enter: "fade",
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
  // Dinner question: N/X × V/I, confirmed by the designer.
  { id: "8-2", figma: "8-2", background: "desk_thinking", advance: "choice", questionId: "q-dinner",
    bubbles: [{ preset: "desk-dark-short", text: dinnerPrompt }],
    pillHeight: 50, pillColors: ["orange", "pink", "blue", "green"], pillYs: [586, 645, 704, 763],
    choices: [
      { id: "nv", poles: ["N", "V"], text: "My usual spot, my usual dish" },
      { id: "xv", poles: ["X", "V"], text: "A new place with 10,000 reviews" },
      { id: "ni", poles: ["N", "I"], text: "My usual spot, whatever feels right today" },
      { id: "xi", poles: ["X", "I"], text: "A no-name alley spot, on gut feeling" },
    ] },
  { id: "8-3", figma: "8-3", background: "desk_happy", advance: "next", exit: "fade",
    caption: "Another day in the lab, complete!\nLet's keep going until CHI 2027!" },

  // 9 · Off to CHI (9-0 fadeout → fadein)
  { id: "9-1", figma: "9-0 (fadein) / 9-1", background: "chi_arrival", advance: "next", enter: "fade",
    caption: "yay! it’s chi time!\npittsburgh, here i come!", captionStyle: "silk-black" },
  { id: "9-2", figma: "9-2", background: "chi_arrival", advance: "next",
    caption: "So much to see! Where should I start?", captionStyle: "silk-black" },

  // 10 · The poster session
  { id: "10-0", figma: "10-0 (transition)", background: "chi_arrival", advance: "auto", durationMs: WASH_BEAT, wash: LAVENDER_WASH },
  { id: "10-1", figma: "10-1", background: "chi_posters", advance: "next", bubbles: [posterBubble] },
  // Axis tags for the poster question are not in the Figma storyline; T/P × S/Q assumed (see README).
  { id: "10-2", figma: "10-2", background: "chi_posters", advance: "choice", questionId: "q-poster",
    bubbles: [posterBubble],
    pillHeight: 50, pillColors: ["orange", "pink", "blue", "green"], pillYs: [597, 656, 715, 774],
    choices: [
      { id: "ts", poles: ["T", "S"], text: "\"I wanna use what you built in my own project!\"" },
      { id: "tq", poles: ["T", "Q"], text: "\"Your demo changed how I see this tech.\"" },
      { id: "ps", poles: ["P", "S"], text: "\"This would really help my grandma!\"" },
      { id: "pq", poles: ["P", "Q"], text: "\"It made me wonder what people really need.\"" },
    ] },

  // 11 · A paper I hate
  { id: "11-1", figma: "11-1", background: "chi_poster2", advance: "next", bubbles: [badPaperBubble] },
  { id: "11-2", figma: "11-2", background: "chi_poster2", advance: "choice", questionId: "q-bad-paper",
    bubbles: [badPaperBubble],
    pillHeight: 65, pillColors: ["pink", "orange"], pillYs: [632, 715],
    choices: [
      { id: "s", poles: ["S"], text: "A paper that promises solutions \nbut solves nothing." },
      { id: "q", poles: ["Q"], text: "A paper that solves everything \nbut raises no new questions." },
    ] },

  // 12 · The reception (Figma names these frames 12-0, 10-1, 10-2)
  // Figma 12-0 (transition) is the same lavender wash as 10-0; it floods over the
  // poster hall and clears on the reception (the scene swaps under it).
  { id: "12-0a", figma: "12-0 (transition)", background: "chi_poster2", advance: "auto", durationMs: WASH_BEAT, wash: LAVENDER_WASH },
  { id: "12-0b", figma: "12-0", background: "chi_crowd", advance: "next",
    caption: "Wow! The room is buzzing with researchers!", captionStyle: "silk-black" },
  { id: "12-1", figma: "10-1 (reception)", background: "chi_crowd", advance: "next", bubbles: [tableBubble] },
  { id: "12-2", figma: "10-2 (reception)", background: "chi_crowd", advance: "choice", questionId: "q-dinner-table",
    bubbles: [tableBubble],
    pillHeight: 50, pillColors: ["orange", "pink", "blue", "green"], pillYs: [557, 616, 675, 734],
    choices: [
      { id: "tn", poles: ["T", "N"], text: "HCI researchers discussing new prototypes." },
      { id: "tx", poles: ["T", "X"], text: "Engineers showcasing new gadgets." },
      { id: "pn", poles: ["P", "N"], text: "HCI researchers sharing interview stories." },
      { id: "px", poles: ["P", "X"], text: "Practitioners sharing field stories." },
    ] },

  // 13 · What makes a good HCI paper?
  { id: "13-0", figma: "13-0 (transition)", background: "chi_group", advance: "auto", durationMs: BEAT },
  { id: "13-1a", figma: "13-1", background: "chi_group", advance: "next", bubbles: [goodPaperBubble] },
  { id: "13-1b", figma: "13-1 (I think...)", background: "chi_group", advance: "auto", durationMs: LINGER / 2,
    bubbles: [goodPaperBubble, iThinkBubble] },
  { id: "13-2", figma: "13-2", background: "chi_group", advance: "choice", questionId: "q-good-paper", exit: "fade",
    bubbles: [goodPaperBubble, iThinkBubble],
    pillHeight: 65, pillColors: ["pink", "orange"], pillYs: [632, 715],
    choices: [
      { id: "x", poles: ["X"], text: "Being widely cited outside HCI matters more." },
      { id: "n", poles: ["N"], text: "Being widely cited within HCI matters more." },
    ] },

  // 14 · Loading (14-0 transition is the fade-out of 13-2)
  { id: "14-loading", figma: "14-1 / 14-2 (loading)", advance: "loading", durationMs: 3200 },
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

/**
 * The question screen before `id` (not `id` itself), or null before the first
 * question. Back on a phone returns here so the player can answer again.
 */
export function previousChoiceId(id: string): string | null {
  for (let i = screenIndex(id) - 1; i >= 0; i--) if (SCENARIO[i].advance === "choice") return SCENARIO[i].id;
  return null;
}

/** Screens removed from the story, mapped to where a save that stopped on them resumes. */
export const RETIRED_SCREENS: Readonly<Record<string, string>> = {
  "10-3": "11-1", // code-only wash between 10-2 and 11-1, dropped for a plain cross-fade
};

/** The last question screen (Back from the result returns here). */
export function lastChoiceId(): string {
  return previousChoiceId(SCENARIO[SCENARIO.length - 1].id) ?? SCENARIO[0].id;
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
