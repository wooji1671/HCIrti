import type { Pole } from "./axes";
import { PILL_YS, type BackgroundName, type BubblePreset, type CaptionStyle, type PillColor, type PillHeight, type SpriteName } from "./layout";

/**
 * The HCIrti scenario, screen by screen: the frames of the Figma page "Flow",
 * section "시나리오_게임플레이" (frame "시작화면" is the account screen, `/`;
 * the loading screen is in "시나리오_게임결과").
 *
 * Screen ids are the frame names; frames that share a name get a letter
 * (two "8-1", three "9-1"). A chapter is a question: 1 … 7 in the lab,
 * 8 is the flight to CHI (no question), 9 … 12 are questions 8 … 11.
 *
 * How a screen advances:
 *   - `choice`: tapping a choice records the answer and moves on
 *   - `next`:   the NEXT>> button moves on
 *   - `auto`:   no button in the frame; moves on after `durationMs`
 *
 * What changes between screens (see <Scene>):
 *   - the same background at another x: the camera slides (the walk in 0 … 2)
 *   - the same sprite somewhere else: it moves there (the plane in 8)
 *   - anything else cross-fades
 *   - `exit: "fade"` on the screen being left and `enter: "fade"` on the one
 *     arriving: the dip of the "(transition)" frames (3-1, 5-1, 7-3, 8-2, 12-3)
 *
 * Screen ids, question ids and choice ids are persisted (localStorage + DB).
 * Question and choice ids never change; screen ids were renumbered with this
 * scenario, so a saved screen id is checked against the answers on resume
 * (`resumeScreenId`).
 */

/** The counter in the top-left corner reads "question/TOTAL_QUESTIONS". */
export const TOTAL_QUESTIONS = 11;

/** A frame with nothing to read and no NEXT>> (the walk). */
const BEAT = 1400;

export interface Choice {
  id: string;
  text: string;
  /** Poles this choice adds a point to. One or two letters. */
  poles: readonly Pole[];
}

export interface Bubble {
  text: string;
  /** Who says or thinks it, for a screen reader, which cannot see whose bubble it is ("You think" → "You think: …"). */
  speaker: string;
  /** Which Figma bubble (art + position) to use; see content/layout.ts. */
  preset: BubblePreset;
}

interface ScreenBase {
  id: string;
  /** Figma frame name (and node id where names repeat), for cross-referencing the design. */
  figma: string;
  /** The wide background and where it sits (x of the image in frame coordinates). */
  background: { image: BackgroundName; x: number };
  /** Character illustrations on top of it (layout.SPRITES). */
  sprites: readonly SpriteName[];
  bubbles?: readonly Bubble[];
  caption?: string;
  captionStyle?: CaptionStyle;
  /** Chapters 0 and 8 have no question counter. */
  counter?: false;
  /** y of NEXT>> in the frame: 802, or 798 from chapter 8 on. */
  nextY?: number;
  enter?: "fade";
  exit?: "fade";
  /**
   * For screen readers, which get none of the pictures (see `spoken`): where the
   * scene is, on the screen where the place changes…
   */
  place?: string;
  /** …and what the picture shows, on the screen where it changes. On a screen that moves on by itself it is told with the next screen. */
  picture?: string;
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

/** Frames "1-1 / 1-2 (loading)" of 시나리오_게임결과: the result is computed and saved while the bar fills, then /result opens. */
export interface LoadingScreen {
  id: string;
  figma: string;
  advance: "loading";
  durationMs: number;
}

export type Screen = NextScreen | AutoScreen | ChoiceScreen | LoadingScreen;
/** Every screen but the loading one. */
export type PlayScreen = Exclude<Screen, LoadingScreen>;

// Backgrounds as the frames place them ------------------------------------------

const CORRIDOR_0 = { image: "bg1", x: -351 } as const;
const CORRIDOR_1 = { image: "bg1", x: -487 } as const;
const CORRIDOR_2 = { image: "bg1", x: -594 } as const;
const LAB = { image: "bg2", x: -486 } as const;
const SKY = { image: "bg3", x: -737 } as const;
const POSTERS = { image: "bg4", x: -536 } as const;
const RECEPTION = { image: "bg5", x: -619 } as const;

const FOUR = { pillHeight: 50, pillColors: ["orange", "pink", "blue", "green"], pillYs: PILL_YS[4] } as const;
const two = (a: PillColor, b: PillColor) => ({ pillHeight: 65, pillColors: [a, b], pillYs: PILL_YS[2] }) as const;
/** NEXT>> sits 4px higher from chapter 8 on. */
const NEXT_HIGH = 798;

// Recurring lines ------------------------------------------------------------

const tablets: Bubble = { preset: "lab-big", speaker: "The lab member says", text: "We got a project with a senior center. They received 10 tablets, \nbut no one uses them. \nWhat should we do?" };
const juniors: readonly Bubble[] = [
  { preset: "junior-main", speaker: "The junior with the goggles says", text: "Research is so hard... \nPlease be my mentor!" },
  { preset: "junior-small", speaker: "The junior in the beanie says", text: "Me too!!" },
];
const reading: Bubble = { preset: "desk", speaker: "You think", text: "It's my turn to pick a paper for \nthis week's lab reading group. \nWhat should I share?" };
const topic: Bubble = { preset: "desk", speaker: "You think", text: "Technology keeps advancing. \nWhat direction should \nmy next research take?" };
const ai: Bubble = { preset: "desk", speaker: "You think", text: "I've picked my topic, \nbut AI solved it overnight! \nWhat's next?" };
const call: Bubble = { preset: "call", speaker: "Your friend, in tears, says on the phone", text: "“Hey, buddy... \nResearch life has been \nso hard lately...”" };
const dinner: Bubble = { preset: "desk", speaker: "You think", text: "Ugh, life's tough for everyone...\nWhatever. Let's just get dinner.\nWhat should I eat?" };
// 9-1 (146:56513) and 10-1 word these two differently from their choice frames
// (147:98227 "Wow, great work!", 10-2 "…still a bit skeptical about some parts of
// this paper."); the bubble stays up across both, so one wording is used: the
// first frame's, which is the newer edit.
const poster: Bubble = { preset: "poster-left", speaker: "You think", text: "What a great work! \nIs that the author? \nI should go say....." };
const badPaper: Bubble = { preset: "poster", speaker: "You think", text: "Though I'm a bit skeptical about\n some parts of this paper..." };
const table: Bubble = { preset: "table", speaker: "You think", text: "So many people here, \nwho do I chat with first?" };
const goodPaper: Bubble = { preset: "dinner-main", speaker: "One of them asks", text: "What do you think makes \nan HCI paper meaningful?" };
const iThink: Bubble = { preset: "dinner-small", speaker: "You answer", text: "I think..." };

// The scenario -----------------------------------------------------------------

export const SCENARIO: readonly Screen[] = [
  // 0 · On the way to the lab
  { id: "0", figma: "0", background: CORRIDOR_0, sprites: ["walk"], advance: "next", counter: false,
    place: "A bright corridor, outside the glass wall of the HCI Lab.",
    picture: "A researcher with wavy brown hair and a cream hoodie walks along, phone in hand.",
    caption: "{name}, an HCI researcher, \nheads to the lab \nfor another day of research.", captionStyle: "intro" },

  // 1 · The senior-center tablets
  { id: "1-1", figma: "1-1", background: CORRIDOR_1, sprites: ["pair"], advance: "next",
    picture: "A lab member with round glasses, headphones around the neck and a mug in hand stops you in the corridor.",
    caption: "Hmm... Something tells you today’s going to be busy day..." },
  { id: "1-2", figma: "1-2", background: CORRIDOR_1, sprites: ["pair"], advance: "next", bubbles: [tablets] },
  { id: "1-3", figma: "1-3", background: CORRIDOR_1, sprites: ["pair"], advance: "choice", questionId: "q-tablets",
    // Below the pair, which stands lower here than the characters of the other four-choice frames.
    bubbles: [tablets], ...FOUR, pillYs: [583, 642, 701, 760],
    choices: [
      { id: "tv", poles: ["T", "V"], text: "Build a senior-friendly version and compare" },
      { id: "ti", poles: ["T", "I"], text: "Tinker with playful prototypes and reflect." },
      { id: "pv", poles: ["P", "V"], text: "Match tablet logs to life at the center." },
      { id: "pi", poles: ["P", "I"], text: "Read seniors' sketches of their dream tablet." },
    ] },

  // 2 · The juniors (2-1: walking on, no text and no NEXT>> in the frame)
  { id: "2-1", figma: "2-1", background: CORRIDOR_1, sprites: ["walk"], advance: "auto", durationMs: BEAT,
    picture: "You walk on down the corridor." },
  { id: "2-2", figma: "2-2", background: CORRIDOR_2, sprites: ["juniors"], advance: "next",
    picture: "Two people come toward you: one in a purple beanie holding a notepad, one with goggles on their head holding a tablet, and a small white robot beside them.",
    caption: "OH? You spot two junior lab members heading your way." },
  { id: "2-3", figma: "2-3", background: CORRIDOR_2, sprites: ["juniors"], advance: "next", bubbles: juniors },
  { id: "2-4", figma: "2-4", background: CORRIDOR_2, sprites: ["juniors"], advance: "choice", questionId: "q-coauthor", exit: "fade",
    bubbles: juniors, caption: "Whose dating app study \nwould you co-author?", captionStyle: "question",
    ...two("orange", "blue"),
    // Since the frame's rewording (2026-12-04) the study that tests is on top and the one that interviews under it:
    // the other way round from before. The ids keep their poles ("v" validates, "i" interprets), only the order changed.
    choices: [
      { id: "v", poles: ["V"], text: "Test if couples who reply faster \nare more likely to meet." },
      { id: "i", poles: ["I"], text: "Interview couples about \nwhen they first clicked." },
    ] },

  // 3 · Paper reading day (3-1 transition: the dip into the lab)
  { id: "3-2", figma: "3-1 (transition) / 3-2", background: LAB, sprites: ["desk-happy"], advance: "next", enter: "fade", bubbles: [reading],
    place: "Later, at your desk in the lab, by a wide window with trees outside.",
    picture: "You sit behind your laptop, next to a lamp, a pile of books and a mug, with a contented smile." },
  { id: "3-3", figma: "3-3", background: LAB, sprites: ["desk-happy"], advance: "choice", questionId: "q-reading-group",
    bubbles: [reading], ...two("orange", "blue"),
    choices: [
      { id: "n", poles: ["N"], text: "A classic HCI paper, still full of insight" },
      { id: "x", poles: ["X"], text: "An interesting column \nby a famous scholar from another field" },
    ] },

  // 4 · My next research topic
  { id: "4-1", figma: "4-1", background: LAB, sprites: ["desk-thinking"], advance: "next", bubbles: [topic],
    picture: "You rest your chin on your hand, thinking." },
  { id: "4-2", figma: "4-2", background: LAB, sprites: ["desk-thinking"], advance: "choice", questionId: "q-next-topic",
    bubbles: [topic], ...two("green", "pink"),
    choices: [
      { id: "t", poles: ["T"], text: "Study interactions between AI agents, \nwithout humans." },
      { id: "p", poles: ["P"], text: "Ask what people really need. \nDo we even need technology?" },
    ] },
  { id: "4-3", figma: "4-3", background: LAB, sprites: ["desk-happy"], advance: "next", exit: "fade",
    picture: "You sit up with a smile.",
    bubbles: [{ preset: "desk", speaker: "You think", text: "This could be an exciting new direction.\nLet’s see where it takes me!" }] },

  // 5 · AI stole my idea (5-1 transition: time passes)
  { id: "5-2", figma: "5-1 (transition) / 5-2", background: LAB, sprites: ["desk-frustrated"], advance: "next", enter: "fade", bubbles: [ai],
    picture: "Some time later. You have slumped over your desk, face down on the laptop." },
  { id: "5-3", figma: "5-3", background: LAB, sprites: ["desk-frustrated"], advance: "choice", questionId: "q-ai",
    bubbles: [ai], ...two("pink", "green"),
    choices: [
      { id: "s", poles: ["S"], text: "Use AI as a tool and \ntackle a bigger problem." },
      { id: "q", poles: ["Q"], text: "Ask what we lose \nwhen AI does research for us." },
    ] },

  // 6 · A call from a fellow researcher
  { id: "6-1", figma: "6-1", background: LAB, sprites: ["desk-phone"], advance: "next",
    picture: "You look up, startled, your phone in your hand.",
    caption: "Suddenly, the phone rings. \nIt's a fellow researcher." },
  { id: "6-2", figma: "6-2", background: LAB, sprites: ["desk-call"], advance: "next", bubbles: [call],
    picture: "You hold the phone to your ear, with an awkward smile." },
  { id: "6-3", figma: "6-3", background: LAB, sprites: ["desk-call"], advance: "choice", questionId: "q-call",
    bubbles: [call], ...FOUR,
    choices: [
      { id: "sv", poles: ["S", "V"], text: "\"Have you tried exercising and sleeping well?\"" },
      { id: "si", poles: ["S", "I"], text: "\"I know someone you should grab coffee with!\"" },
      { id: "qv", poles: ["Q", "V"], text: "\"Let's look back on your day and find out why.\"" },
      { id: "qi", poles: ["Q", "I"], text: "\"Hmm... what is being a researcher, really?\"" },
    ] },

  // 7 · Dinner (7-1 has no NEXT>> in the frame: the choices follow the bubble; 7-3 transition)
  { id: "7-1", figma: "7-1", background: LAB, sprites: ["desk-thinking"], advance: "next", bubbles: [dinner],
    picture: "The call is over. You rest your chin on your hand again." },
  // Dinner question: N/X × V/I, confirmed by the designer.
  { id: "7-2", figma: "7-2", background: LAB, sprites: ["desk-thinking"], advance: "choice", questionId: "q-dinner", exit: "fade",
    bubbles: [dinner], ...FOUR,
    choices: [
      { id: "nv", poles: ["N", "V"], text: "A restaurant that fits my criteria." },
      { id: "xv", poles: ["X", "V"], text: "The spot with 4.8 stars and 1,000 reviews." },
      { id: "ni", poles: ["N", "I"], text: "A place that fits my mood tonight." },
      { id: "xi", poles: ["X", "I"], text: "That little place where locals line up." },
    ] },

  // 8 · Off to CHI: the plane flies in (8-1, first frame), pauses for the line (8-1, second), flies on into the dip (8-2 transition)
  // The plane is seen flying in: it moves on as soon as the dip has cleared (the owner found a full beat here too long).
  { id: "8-1a", figma: "7-3 (transition) / 8-1 (147:98222)", background: SKY, sprites: ["plane-in"], advance: "auto", durationMs: 600, enter: "fade", counter: false },
  { id: "8-1b", figma: "8-2 (147:98215; the frame was called 8-1 until 2026-12-03)", background: SKY, sprites: ["plane"], advance: "next", counter: false, nextY: NEXT_HIGH,
    place: "Up in a blue sky, among the clouds.",
    picture: "You ride on top of a small airplane, backpack on, one fist raised in a cheer.",
    caption: "Finally, it’s CHI time !\nPittsburgh, here i come !!", captionStyle: "chi" },
  { id: "8-2", figma: "8-3 (transition) (146:53847; the frame was called 8-2 until 2026-12-03)", background: SKY, sprites: ["plane-out"], advance: "auto", durationMs: 250, exit: "fade", counter: false,
    picture: "The plane flies on." },

  // 9 · The poster session (question 8; the second 9-1 has no NEXT>>)
  { id: "9-1a", figma: "9-1 (147:101838)", background: POSTERS, sprites: ["posters"], advance: "next", enter: "fade", nextY: NEXT_HIGH,
    place: "The poster session at CHI: a bright hall with the city behind its glass walls.",
    picture: "You stand at a poster, backpack on and a badge around your neck. Its presenter, with round glasses and hair in a bun, stands on the other side of it.",
    caption: "Wow, there’s so much to see! ", captionStyle: "narration-low" },
  { id: "9-1b", figma: "9-1 (146:56513)", background: POSTERS, sprites: ["posters"], advance: "next", nextY: NEXT_HIGH, bubbles: [poster] },
  // Axis tags for the poster question are not in the Figma storyline; T/P × S/Q assumed (see README).
  { id: "9-1c", figma: "9-1 (147:98227)", background: POSTERS, sprites: ["posters"], advance: "choice", questionId: "q-poster",
    bubbles: [poster], ...FOUR,
    choices: [
      { id: "ts", poles: ["T", "S"], text: "\"You really brought out the tech’s potential!\"" },
      { id: "tq", poles: ["T", "Q"], text: "\"Your demo changed how I see this tech.\"" },
      // The frame's own quotation marks: curly on this answer, straight on the other three.
      { id: "ps", poles: ["P", "S"], text: "“This could really help so many people!”" },
      { id: "pq", poles: ["P", "Q"], text: "\"It made me wonder what people really need.\"" },
    ] },

  // 10 · A paper I am not convinced by (question 9)
  { id: "10-1", figma: "10-1", background: POSTERS, sprites: ["posters2"], advance: "next", nextY: NEXT_HIGH, bubbles: [badPaper],
    picture: "You are at another poster. Its presenter, goggles pushed up on their head, explains it with open arms." },
  { id: "10-2", figma: "10-2", background: POSTERS, sprites: ["posters2"], advance: "choice", questionId: "q-bad-paper",
    bubbles: [badPaper], ...two("pink", "orange"),
    choices: [
      { id: "s", poles: ["S"], text: "A paper that promises solutions \nbut solves nothing." },
      { id: "q", poles: ["Q"], text: "A paper that solves everything \nbut raises no new questions." },
    ] },

  // 11 · The reception (question 10)
  { id: "11-1", figma: "11-1", background: RECEPTION, sprites: ["reception-me", "reception-group"], advance: "next", nextY: NEXT_HIGH, bubbles: [table],
    place: "The conference reception, in a ballroom under a big chandelier.",
    picture: "You stand alone with a hand on your chin. Nearby, two people chat over drinks." },
  { id: "11-2", figma: "11-2", background: RECEPTION, sprites: ["reception-me", "reception-group"], advance: "choice", questionId: "q-dinner-table",
    bubbles: [table], ...FOUR,
    choices: [
      { id: "tn", poles: ["T", "N"], text: "HCI researchers discussing new prototypes." },
      { id: "tx", poles: ["T", "X"], text: "Engineers showcasing new gadgets." },
      { id: "pn", poles: ["P", "N"], text: "HCI researchers sharing interview stories." },
      { id: "px", poles: ["P", "X"], text: "Practitioners sharing field stories." },
    ] },

  // 12 · What makes a good HCI paper? (question 11; 12-3 transition: the dip into the loading screen)
  { id: "12-1", figma: "12-1", background: RECEPTION, sprites: ["dinner"], advance: "next", nextY: NEXT_HIGH, bubbles: [goodPaper],
    picture: "You have joined two researchers at a small round table with flowers and drinks. All three of you are smiling." },
  { id: "12-2", figma: "12-2 / 12-3 (transition)", background: RECEPTION, sprites: ["dinner"], advance: "choice", questionId: "q-good-paper", exit: "fade",
    bubbles: [goodPaper, iThink], ...two("pink", "orange"),
    choices: [
      { id: "x", poles: ["X"], text: "Being widely cited outside HCI matters more." },
      { id: "n", poles: ["N"], text: "Being widely cited within HCI matters more." },
    ] },

  // Loading (시나리오_게임결과 "1-1 / 1-2 (loading)"); the id is kept from the earlier scenario
  { id: "14-loading", figma: "게임결과 1-1 / 1-2 (loading)", advance: "loading", durationMs: 3200 },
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

/** The loading screen (the last entry). */
export const LOADING_SCREEN_ID = SCENARIO[SCENARIO.length - 1].id;

/** The first screen of the chapter a screen belongs to. */
export function chapterStartId(id: string): string {
  const chapter = chapterOf(id);
  return SCENARIO.find((s) => chapterOf(s.id) === chapter)?.id ?? FIRST_SCREEN_ID;
}

/**
 * Where a saved game continues. A save may name a screen that no longer
 * exists, or (the ids were renumbered) one that now lies beyond a question
 * the player has not answered. The player never skips a question: if one
 * before the saved screen is unanswered, or the screen is unknown, the game
 * continues at the start of the first unanswered question's chapter (the
 * loading screen when everything is answered).
 */
export function resumeScreenId(id: string, answers: Readonly<Record<string, string>>): string {
  const at = screenIndex(id);
  const firstOpen = SCENARIO.findIndex((s) => s.advance === "choice" && !(s.questionId in answers));
  if (at >= 0 && (firstOpen < 0 || at <= firstOpen)) return id;
  if (firstOpen < 0) return LOADING_SCREEN_ID;
  // Nothing answered and an unknown screen: from the very beginning.
  return Object.keys(answers).length === 0 && at < 0 ? FIRST_SCREEN_ID : chapterStartId(SCENARIO[firstOpen].id);
}

/** The last question screen (Back from the result returns here). */
export function lastChoiceId(): string {
  return previousChoiceId(SCENARIO[SCENARIO.length - 1].id) ?? SCENARIO[0].id;
}

/** Chapter of a screen id: "7-2" → "7", "9-1b" → "9", "0" → "0". */
export function chapterOf(id: string): string {
  return id.split("-")[0];
}

/**
 * The "N/11" counter, as on the frames. Every screen of a chapter shows that
 * chapter's question number (2-1 … 2-4 → 2; chapters 9 … 12 → 8 … 11, as the
 * flight in chapter 8 has no question). Chapters 0 and 8 show no counter
 * (`counter: false`); for them this gives the number of the next question.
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

/** A frame's text as one line (the frames break lines for the eye). */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Did the player come to `id` from `from` by playing on (and not by Back, or by taking the game up again)? */
export function follows(from: string, id: string): boolean {
  return nextScreenId(from) === id;
}

/**
 * A play screen as a screen reader tells it: what a sighted player takes from
 * the frame, in one paragraph. In this order:
 *   - "Question N of 11." when the counter shows a new number
 *   - what happened on the screens that moved on by themselves just before (the walk, the plane)
 *   - the place and the picture, where they change
 *   - every bubble with who says it, then the caption
 *   - "Choose one of N answers." on a question
 * `fresh`: the player did not come from the screen before (the game taken up
 * again, Back): the question number, the place and the picture are told
 * whether they changed or not. A screen that moves on by itself says nothing.
 */
export function spoken(id: string, name: string, fresh = false): string {
  const at = screenIndex(id);
  const screen = SCENARIO[at];
  if (!screen || screen.advance === "loading" || screen.advance === "auto") return "";
  const play = (i: number) => SCENARIO[i] as PlayScreen;

  // The screens that passed by themselves, and the last one that was told before them.
  const passed: string[] = [];
  let before = at - 1;
  for (; before >= 0 && play(before).advance === "auto"; before--) {
    const p = play(before).picture;
    if (p) passed.unshift(p);
  }
  const previous = before >= 0 ? play(before) : null;
  /** The newest `place` / `picture` up to this screen (not those of the screens that pass by themselves). */
  const latest = (key: "place" | "picture") => {
    for (let i = at; i >= 0; i--) if (play(i).advance !== "auto" && play(i)[key]) return play(i)[key];
    return undefined;
  };

  const parts: (string | undefined)[] = [];
  const number = screen.counter === false ? 0 : questionNumber(screen.id);
  const numberBefore = !previous || previous.counter === false ? 0 : questionNumber(previous.id);
  if (number && (fresh || number !== numberBefore)) parts.push(`Question ${number} of ${TOTAL_QUESTIONS}.`);
  if (!fresh) parts.push(...passed);
  parts.push(fresh ? latest("place") : screen.place, fresh ? latest("picture") : screen.picture);
  for (const b of screen.bubbles ?? []) parts.push(`${b.speaker}: ${oneLine(b.text)}`);
  if (screen.caption) parts.push(oneLine(fill(screen.caption, name)));
  if (screen.advance === "choice") parts.push(`Choose one of ${screen.choices.length} answers.`);
  return parts.filter(Boolean).join(" ");
}
