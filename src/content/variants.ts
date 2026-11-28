import type { CaptionStyle } from "./layout";
import type { Bubble, Screen } from "./story";

/**
 * Visual variants of the play screens (frames 1 … 13-2), for testing which
 * style reads better. Story order, questions, choices, timings and
 * transitions (pop-ins, rises, fades, washes) are shared; a variant only
 * swaps the scene art and moves things to match its frames.
 *
 *   - "original": Figma Flow → section "시나리오" (public/scenes/*.png)
 *   - "simple":   Figma Flow → section "시나리오_시안2" (`141:150`): one spot
 *                 illustration on flat #FEF4FF per chapter, dark text, the
 *                 counter at the bottom centre (public/scenes/simple/*.png)
 *
 * The loading screen and everything from the result (15) on are the same in both.
 */
export const SCENE_VARIANTS = ["original", "simple"] as const;
export type SceneVariant = (typeof SCENE_VARIANTS)[number];
export const DEFAULT_SCENE_VARIANT: SceneVariant = "original";

/** Short labels for the switch on the start screen and the `?bg=` URL parameter. */
export const VARIANT_LABEL: Readonly<Record<SceneVariant, string>> = { original: "1", simple: "2" };

/** `?bg=1` / `?bg=2` (also `original` / `simple`) → variant; anything else → null. */
export function parseVariant(value: string | null | undefined): SceneVariant | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  for (const variant of SCENE_VARIANTS) if (v === variant || v === VARIANT_LABEL[variant]) return variant;
  return null;
}

/** What a 시안2 screen changes; anything left out is the original screen's. */
export interface SimpleOverride {
  /** File under public/scenes/simple (without .png). */
  scene: string;
  bubbles?: readonly Bubble[];
  caption?: string;
  captionStyle?: CaptionStyle;
  pillYs?: readonly number[];
  /** The 시안2 frame has no question counter (frame "7" = 1, and the CHI arrival). */
  noCounter?: boolean;
}

// 시안2 frames: "7" (1), "8" (2-2), "9" (3-3), then one 시작화면 frame per
// question (3/11 … 11/11) and the CHI arrival. Screens without a frame of their
// own (captions, transition beats) use their chapter's illustration and the
// frame-"7" narration style.
const N = "s2-narration" as const;
/** 4-option questions sit at the reception layout in every 시안2 frame. */
const FOUR_PILLS = [557, 616, 675, 734] as const;
/** 2-option questions (3-3 moved up from 686/769; the others were already here). */
const TWO_PILLS = [632, 715] as const;

const tablets: Bubble = { preset: "s2-lab-big", text: "We got a project with a senior center. They received 10 tablets, \nbut no one uses them. \nWhat should we do?" };
const juniors: readonly Bubble[] = [
  { preset: "s2-junior-main", text: "Research is so hard... \nPlease be my mentor!" },
  { preset: "s2-junior-small", text: "Me too!!" },
];
const reading: Bubble = { preset: "s2-desk", text: "It's my turn to pick a paper for \nthis week's lab reading group. \nWhat should I share?" };
const topic: Bubble = { preset: "s2-desk", text: "Technology keeps advancing. \nWhat direction should \nmy next research take?" };
const ai: Bubble = { preset: "s2-desk", text: "I've picked my topic, \nbut AI solved it overnight! \nWhat's next?" };
const call: Bubble = { preset: "s2-call", text: "“Hey, buddy... \nResearch life has been \nso hard lately...”" };
// Copy below differs from 시나리오: it is the 시안2 frames' text.
const dinner: Bubble = { preset: "s2-desk", text: "Ugh, life's tough for everyone...\nWhatever. Let's just get dinner.\nWhat should I eat?" };
const poster: Bubble = { preset: "s2-poster-left", text: "Wow, great work! \nIs that the author? \nI should go say....." };
const badPaper: Bubble = { preset: "s2-poster", text: "Though I'm still a bit skeptical \nabout some parts of this paper." };
const table: Bubble = { preset: "s2-table", text: "So many people here, \nwho do I chat with first?" };
const goodPaper: Bubble = { preset: "s2-dinner-main", text: "What do you think makes \nan HCI paper meaningful?" };
const iThink: Bubble = { preset: "s2-dinner-small", text: "I think..." };

export const SIMPLE_SCREENS: Readonly<Record<string, SimpleOverride>> = {
  "1": { scene: "walk", captionStyle: N, noCounter: true },

  "2-1a": { scene: "colleague", captionStyle: N },
  "2-1b": { scene: "colleague", bubbles: [tablets] },
  "2-2": { scene: "colleague", bubbles: [tablets], pillYs: FOUR_PILLS },

  "3-0": { scene: "walk" },
  "3-1": { scene: "juniors", captionStyle: N },
  "3-2": { scene: "juniors", bubbles: juniors, captionStyle: "s2-question" },
  "3-3": { scene: "juniors", bubbles: juniors, captionStyle: "s2-question", pillYs: TWO_PILLS },

  "4-1": { scene: "desk_happy", bubbles: [reading] },
  "4-2": { scene: "desk_happy", bubbles: [reading] },

  "5-0": { scene: "desk_thinking" },
  "5-1": { scene: "desk_thinking", bubbles: [topic] },
  "5-2": { scene: "desk_thinking", bubbles: [topic] },

  "6-0a": { scene: "desk_happy", captionStyle: N },
  "6-1": { scene: "desk_frustrated", bubbles: [ai] },
  "6-2": { scene: "desk_frustrated", bubbles: [ai] },

  "7-0": { scene: "desk_thinking" },
  "7-1": { scene: "desk_call", bubbles: [call] },
  "7-2": { scene: "desk_call", bubbles: [call], pillYs: FOUR_PILLS },
  "7-3": { scene: "desk_call", captionStyle: N },

  "8-1": { scene: "desk_thinking", bubbles: [dinner] },
  "8-2": { scene: "desk_thinking", bubbles: [dinner], pillYs: FOUR_PILLS },
  "8-3": { scene: "desk_happy", captionStyle: N },

  "9-1": { scene: "flight", caption: "Heading to CHI 2027 \nin Pittsburgh!!", captionStyle: "s2-chi", noCounter: true },
  "9-2": { scene: "flight", captionStyle: "s2-chi", noCounter: true },

  "10-0": { scene: "flight" },
  "10-1": { scene: "posters", bubbles: [poster] },
  "10-2": { scene: "posters", bubbles: [poster], pillYs: FOUR_PILLS },

  "11-1": { scene: "poster2", bubbles: [badPaper] },
  "11-2": { scene: "poster2", bubbles: [badPaper] },

  "12-0a": { scene: "poster2" },
  "12-0b": { scene: "reception", captionStyle: N },
  "12-1": { scene: "reception", bubbles: [table] },
  "12-2": { scene: "reception", bubbles: [table], pillYs: FOUR_PILLS },

  "13-0": { scene: "group" },
  "13-1a": { scene: "group", bubbles: [goodPaper] },
  "13-1b": { scene: "group", bubbles: [goodPaper, iThink] },
  "13-2": { scene: "group", bubbles: [goodPaper, iThink], pillYs: TWO_PILLS },
};

export type PlayScreen = Exclude<Screen, { advance: "loading" }>;

/** The screen as the variant draws it: same id, question and choices, moved and restyled. */
export function forVariant<S extends PlayScreen>(screen: S, variant: SceneVariant): S {
  if (variant !== "simple") return screen;
  const o = SIMPLE_SCREENS[screen.id];
  if (!o) return screen;
  const out = { ...screen } as S;
  if (o.bubbles) out.bubbles = o.bubbles;
  if (o.caption && screen.caption) out.caption = o.caption;
  if (o.captionStyle) out.captionStyle = o.captionStyle;
  if (o.pillYs && out.advance === "choice") (out as Extract<PlayScreen, { advance: "choice" }>).pillYs = o.pillYs;
  return out;
}

/** Whether the question counter shows on this screen in the given variant. */
export function showsCounter(screen: PlayScreen, variant: SceneVariant): boolean {
  return !(variant === "simple" && SIMPLE_SCREENS[screen.id]?.noCounter);
}

/** URL of the scene image a screen shows in the given variant. */
export function sceneUrl(screen: PlayScreen, variant: SceneVariant): string {
  if (variant === "simple") {
    const o = SIMPLE_SCREENS[screen.id];
    if (o) return `/scenes/simple/${o.scene}.png`;
  }
  return `/scenes/${screen.background}.png`;
}
