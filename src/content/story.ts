import type { Pole } from "./axes";

/**
 * The HCIrti scenario, screen by screen.
 *
 * Source of truth: Figma page "Flow", section "시나리오" (frames 0 … 13-Result).
 * Columns are chapters, rows are the order inside a chapter. Frames named
 * "(transition)" / "(fadeout)" / "(fadein)" only connect scenes and carry no
 * text; "(loading)" frames show while the result is computed.
 *
 * How a screen advances (from the design brief):
 *   - `choice`: tapping a choice records the answer and moves on
 *   - `next`:   the NEXT>> button moves on
 *   - `auto`:   no button; moves on after `durationMs`
 *
 * Screen ids and choice ids are persisted (localStorage + DB): never rename
 * them, only add new ones.
 */
export interface Choice {
  id: string;
  text: string;
  /** Poles this choice adds a point to. One or two letters. */
  poles: readonly Pole[];
}

export interface Bubble {
  text: string;
  /** Dark bubble = the player's thoughts (desk scenes); light = spoken dialogue. */
  tone: "dark" | "light";
  /** Where the bubble floats over the scene. */
  placement: "top-left" | "top-right" | "top-center" | "mid-left";
  /** Optional portrait shown beside the bubble (e.g. the caller), under /public/sprites. */
  portrait?: string;
}

interface ScreenBase {
  id: string;
  /** Figma frame name, for cross-referencing the design. */
  figma: string;
  /** File under /public/scenes (without .png). */
  background: string;
  /** Fade from black when this screen appears. */
  fadeIn?: boolean;
  /** Fade to black before leaving this screen. */
  fadeOut?: boolean;
  bubbles?: readonly Bubble[];
  /** Narration / caption at the bottom of the screen (pixel font). */
  caption?: string;
  /** Large floating sound effect text ("Ring ring!"). */
  sfx?: string;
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
  /** Which question this screen answers; several screens never share one. */
  questionId: string;
  choices: readonly Choice[];
}

export interface LoadingScreen {
  id: string;
  figma: string;
  advance: "loading";
  durationMs: number;
}

export type Screen = NextScreen | AutoScreen | ChoiceScreen | LoadingScreen;

const BEAT = 1400; // ms for a "(transition)" frame: the scene alone, no text
const LINGER = 3000; // ms for a caption with no NEXT button

// Questions ----------------------------------------------------------------

const Q = {
  tablets: [
    { id: "tv", poles: ["T", "V"], text: "Build a voice interface and track usage." },
    { id: "ti", poles: ["T", "I"], text: "Turn tablets into something else and observe." },
    { id: "pv", poles: ["P", "V"], text: "Survey 100 seniors about non-use." },
    { id: "pi", poles: ["P", "I"], text: "Spend a month chatting with seniors." },
  ],
  coauthor: [
    { id: "i", poles: ["I"], text: "Study my own family closely and observe their stories over 3 years." },
    { id: "v", poles: ["V"], text: "Track device usage across 200 families for 3 weeks." },
  ],
  reading: [
    { id: "n", poles: ["N"], text: "A classic HCI essay that feels new every time" },
    { id: "x", poles: ["X"], text: "An interesting column by a famous scholar from another field" },
  ],
  topic: [
    { id: "t", poles: ["T"], text: "Study interactions between AI agents, without humans." },
    { id: "p", poles: ["P"], text: "Ask what people really need. Do we even need technology?" },
  ],
  ai: [
    { id: "s", poles: ["S"], text: "Use AI as a tool and tackle a bigger problem." },
    { id: "q", poles: ["Q"], text: "Ask what we lose when AI does research for us." },
  ],
  call: [
    { id: "sv", poles: ["S", "V"], text: "\"Have you tried exercising and sleeping well?\"" },
    { id: "si", poles: ["S", "I"], text: "\"I know someone you should grab coffee with!\"" },
    { id: "qv", poles: ["Q", "V"], text: "\"Let's look back on your day and find out why.\"" },
    { id: "qi", poles: ["Q", "I"], text: "\"What's being a researcher all about?\"" },
  ],
  badPaper: [
    { id: "s", poles: ["S"], text: "A paper that promises solutions but solves nothing." },
    { id: "q", poles: ["Q"], text: "A paper that solves everything but raises no new questions." },
  ],
  table: [
    { id: "tn", poles: ["T", "N"], text: "HCI researchers discussing new prototypes." },
    { id: "tx", poles: ["T", "X"], text: "Engineers showcasing new gadgets." },
    { id: "pn", poles: ["P", "N"], text: "HCI researchers sharing interview stories." },
    { id: "px", poles: ["P", "X"], text: "Practitioners sharing field stories." },
  ],
  goodPaper: [
    { id: "x", poles: ["X"], text: "Being widely cited outside HCI matters more." },
    { id: "n", poles: ["N"], text: "Being widely cited within HCI matters more." },
  ],
} as const satisfies Record<string, readonly Choice[]>;

// Recurring lines ------------------------------------------------------------

const tabletsPrompt = "We got a project with a senior center. They received 10 tablets, but no one uses them. What should we do?";
const juniorBubbles: readonly Bubble[] = [
  { tone: "light", placement: "top-right", text: "Research is so hard... Please be my mentor!" },
  { tone: "light", placement: "mid-left", text: "Me too!!" },
];
const coauthorCaption = "Whose family communication device study would you co-author?";
const readingPrompt = "It's my turn to pick a paper for this week's lab reading group. What should I share?";
const topicPrompt = "Technology keeps advancing. What direction should my next research take?";
const aiPrompt = "I've picked my topic, but AI solved it overnight! What's next?";
const callBubble: Bubble = {
  tone: "light",
  placement: "top-right",
  portrait: "caller",
  text: "“Hey, buddy... Research life has been so hard lately...”",
};
const badPaperBubble: Bubble = { tone: "light", placement: "top-left", text: "Hmm... I'm not quite convinced by this paper." };
const tableBubble: Bubble = { tone: "light", placement: "top-center", text: "Which table should I join?" };
const goodPaperBubble: Bubble = { tone: "light", placement: "top-right", text: "What do you think makes an HCI paper meaningful?" };

// The scenario -----------------------------------------------------------------

export const SCENARIO: readonly Screen[] = [
  // 1 · A day at the lab
  { id: "1", figma: "1", background: "lab_walk", advance: "next",
    caption: "{name}, an HCI researcher, heads to the lab for another day of research." },

  // 2 · The senior-center tablets
  { id: "2-1a", figma: "2-1", background: "lab_colleague", advance: "auto", durationMs: LINGER,
    caption: "hmm... something tells you today's going to be busy day..." },
  { id: "2-1b", figma: "2-1", background: "lab_colleague", advance: "next",
    bubbles: [{ tone: "light", placement: "top-left", text: tabletsPrompt }] },
  { id: "2-2", figma: "2-2", background: "lab_colleague", advance: "choice", questionId: "q-tablets",
    bubbles: [{ tone: "light", placement: "top-left", text: tabletsPrompt }], choices: Q.tablets },

  // 3 · The juniors
  { id: "3-0", figma: "3-0", background: "lab_walk", advance: "auto", durationMs: BEAT },
  { id: "3-1", figma: "3-1", background: "lab_juniors", advance: "next",
    caption: "OH? You spot two junior lab members heading your way." },
  { id: "3-2", figma: "3-2", background: "lab_juniors", advance: "next", bubbles: juniorBubbles, caption: coauthorCaption },
  { id: "3-3", figma: "3-3", background: "lab_juniors", advance: "choice", questionId: "q-coauthor",
    bubbles: juniorBubbles, caption: coauthorCaption, choices: Q.coauthor },

  // 4 · Paper reading day
  { id: "4-0", figma: "4-0 (fadeout/fadein)", background: "desk_happy", advance: "auto", durationMs: BEAT, fadeIn: true },
  { id: "4-1", figma: "4-1", background: "desk_happy", advance: "next",
    bubbles: [{ tone: "dark", placement: "top-left", text: readingPrompt }] },
  { id: "4-2", figma: "4-2", background: "desk_happy", advance: "choice", questionId: "q-reading-group",
    bubbles: [{ tone: "dark", placement: "top-left", text: readingPrompt }], choices: Q.reading },

  // 5 · My next research topic
  { id: "5-0", figma: "5-0 (transition)", background: "desk_thinking", advance: "auto", durationMs: BEAT },
  { id: "5-1", figma: "5-1", background: "desk_thinking", advance: "next",
    bubbles: [{ tone: "dark", placement: "top-left", text: topicPrompt }] },
  { id: "5-2", figma: "5-2", background: "desk_thinking", advance: "choice", questionId: "q-next-topic",
    bubbles: [{ tone: "dark", placement: "top-left", text: topicPrompt }], choices: Q.topic },

  // 6 · AI stole my idea
  { id: "6-0a", figma: "6-0", background: "desk_happy", advance: "next",
    caption: "this could be an exciting new direction. let's see where it takes me!" },
  { id: "6-0b", figma: "6-0 (transition)", background: "desk_happy", advance: "auto", durationMs: BEAT },
  { id: "6-1", figma: "6-1", background: "desk_frustrated", advance: "next",
    bubbles: [{ tone: "dark", placement: "top-left", text: aiPrompt }] },
  { id: "6-2", figma: "6-2", background: "desk_frustrated", advance: "choice", questionId: "q-ai",
    bubbles: [{ tone: "dark", placement: "top-left", text: aiPrompt }], choices: Q.ai },

  // 7 · A late-night call
  { id: "7-0", figma: "7-0", background: "desk_phone_ringing", advance: "next", sfx: "Ring ring!" },
  { id: "7-1", figma: "7-1", background: "desk_phone_call", advance: "next", bubbles: [callBubble] },
  { id: "7-2", figma: "7-2", background: "desk_phone_call", advance: "choice", questionId: "q-call",
    bubbles: [callBubble], choices: Q.call },
  { id: "7-3", figma: "7-3", background: "desk_phone_call", advance: "next", fadeOut: true,
    caption: "Research is tough... but I'm glad we're in this together!" },

  // 8 · Off to CHI
  { id: "8-0", figma: "8-0 (fadein)", background: "chi_01_arrival", advance: "auto", durationMs: BEAT, fadeIn: true },
  { id: "8-1", figma: "8-1", background: "chi_01_arrival", advance: "next",
    caption: "yay! it's chi time! pittsburgh, here i come!" },
  { id: "8-2", figma: "8-2", background: "chi_01_arrival", advance: "next",
    caption: "So much to see! Where should I start?" },

  // 9 · A paper I hate
  { id: "9-0", figma: "9-0 (transition)", background: "chi_01_arrival", advance: "auto", durationMs: BEAT },
  { id: "9-1", figma: "9-1", background: "chi_02_posters", advance: "next", bubbles: [badPaperBubble] },
  { id: "9-2", figma: "9-2", background: "chi_02_posters", advance: "choice", questionId: "q-bad-paper",
    bubbles: [badPaperBubble], choices: Q.badPaper },

  // 10 · Conference dinner
  { id: "10-0a", figma: "10-0 (transition)", background: "chi_03_reception", advance: "auto", durationMs: BEAT },
  { id: "10-0b", figma: "10-0", background: "chi_03_reception", advance: "next",
    caption: "Wow! The room is buzzing with researchers!" },
  { id: "10-1", figma: "10-1", background: "chi_03_reception", advance: "next", bubbles: [tableBubble] },
  { id: "10-2", figma: "10-2", background: "chi_03_reception", advance: "choice", questionId: "q-dinner-table",
    bubbles: [tableBubble], choices: Q.table },

  // 11 · What makes a good HCI paper?
  { id: "11-0", figma: "11-0 (transition)", background: "chi_04_networking", advance: "auto", durationMs: BEAT },
  { id: "11-1a", figma: "11-1", background: "chi_04_networking", advance: "next", bubbles: [goodPaperBubble] },
  { id: "11-1b", figma: "11-1", background: "chi_04_networking", advance: "auto", durationMs: LINGER,
    bubbles: [goodPaperBubble, { tone: "light", placement: "mid-left", text: "I think..." }] },
  { id: "11-2", figma: "11-2", background: "chi_04_networking", advance: "choice", questionId: "q-good-paper",
    bubbles: [goodPaperBubble, { tone: "light", placement: "mid-left", text: "I think..." }], choices: Q.goodPaper },

  // 12 · Loading
  { id: "12-0", figma: "12-0 (transition)", background: "chi_04_networking", advance: "auto", durationMs: BEAT, fadeOut: true },
  { id: "12-loading", figma: "12-1 / 12-2 (loading)", advance: "loading", durationMs: 3200 },
];

// Helpers -------------------------------------------------------------------------

export interface QuestionScene {
  id: string;
  choices: readonly Choice[];
}

/** One entry per question, in play order. Used by the scoring engine. */
export const QUESTION_SCENES: readonly QuestionScene[] = SCENARIO.filter(
  (s): s is ChoiceScreen => s.advance === "choice",
).map((s) => ({ id: s.questionId, choices: s.choices }));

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

export const FIRST_SCREEN_ID = SCENARIO[0].id;

/** Replace `{name}` placeholders in storyline text. */
export function fill(text: string, name: string): string {
  return text.replaceAll("{name}", name || "You");
}
