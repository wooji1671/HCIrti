import type { Pole } from "./axes";
import { cardRefKey, encodeCard, type CardRef, type CollectedCard, type PublicCard } from "./card";
import { SCENARIO } from "./story";
import type { TypeCode } from "./types";

/**
 * Test shortcut: five quick taps on START (while it is inactive) open the
 * result as if the game had been played, with a few cards already in the
 * collection. Everything stays on the device: the test player has no server
 * account, so nothing is saved and the CHI stats are not touched.
 */
export const DEMO_TAPS = 5;
/** Longest pause between two of those taps. */
export const DEMO_TAP_GAP_MS = 1000;
export const DEMO_NAME = "Tester";
/** The type the test result shows (the Figma frames' sample). */
export const DEMO_TYPE: TypeCode = "TSVX";

/** Answers that lead to `code`: on every question, the choice whose poles all belong to it. */
export function answersFor(code: TypeCode): Record<string, string> {
  const answers: Record<string, string> = {};
  for (const s of SCENARIO) {
    if (s.advance !== "choice") continue;
    const pick = s.choices.find((c) => c.poles.every((p: Pole) => code.includes(p)));
    if (pick) answers[s.questionId] = pick.id;
  }
  return answers;
}

/** Made-up people for the test collection: some with "2 truths and a lie" (in the question list's order), some with a paper. */
const DEMO_CARDS: readonly PublicCard[] = [
  {
    name: "Minji Park",
    affiliation: "KAIST DxD Lab",
    contact: "minji@example.org",
    about: "Let's talk about tangible interfaces!",
    prompts: [
      { q: "place", a: "A fish market at 5 a.m.", lie: false },
      { q: "material", a: "Tofu. It did not survive the demo.", lie: true },
      { q: "food", a: "Tteokbokki, extra spicy", lie: false },
    ],
    paper: "Squishy Bits: Tangible Controls Cast from Kitchen Silicone",
    type: "TSVX",
  },
  {
    name: "Daniel Ortiz",
    affiliation: "Carnegie Mellon HCII",
    contact: "daniel@example.org",
    about: "Speculative design, coffee, repeat.",
    prompts: [
      { q: "longest", a: "A diary study that ran for 14 months", lie: false },
      { q: "big-n", a: "N = 3. They were all my labmates.", lie: false },
      { q: "after-chi", a: "Slept for 16 hours straight", lie: true },
    ],
    paper: "",
    type: "PQIN",
  },
  { name: "Sora Lee", affiliation: "Seoul National University", contact: "sora@example.org", about: "Ask me about design fiction.", prompts: [], paper: "Tomorrow's Manual: Design Fiction as a Way into Unfamiliar Technology", type: "PQIN" },
  {
    name: "Hannah Weber",
    affiliation: "TU Berlin",
    contact: "hannah@example.org",
    about: "I build odd tools for odd jobs.",
    prompts: [
      { q: "recruit", a: "Left-handed accordion players", lie: true },
      { q: "material", a: "Bicycle inner tubes", lie: false },
      { q: "method", a: "Wizard of Oz, every single time", lie: false },
    ],
    paper: "",
    type: "TSIX",
  },
  { name: "Yuki Tanaka", affiliation: "University of Tokyo", contact: "yuki@example.org", about: "Fieldwork is my happy place.", prompts: [], paper: "", type: "PSIX" },
  {
    name: "Amara Okafor",
    affiliation: "University of Washington",
    contact: "amara@example.org",
    about: "Usability tests all day.",
    prompts: [
      { q: "big-n", a: "N = 12,480 (thank you, app store)", lie: false },
      { q: "place", a: "The back of a moving bus", lie: true },
      { q: "food", a: "Jollof rice, no debate", lie: false },
    ],
    paper: "Five Users Are Not Enough for This: Remote Usability Testing at Scale",
    type: "PSVN",
  },
  { name: "Lucas Martin", affiliation: "Inria Paris-Saclay", contact: "lucas@example.org", about: "Theory first, then experiments.", prompts: [], paper: "", type: "TQVN" },
  {
    name: "Priya Nair",
    affiliation: "Georgia Tech",
    contact: "priya@example.org",
    about: "Here for the interview stories.",
    prompts: [
      { q: "longest", a: "Two years with one family, on and off", lie: false },
      { q: "recruit", a: "Night-shift nurses, in flu season", lie: false },
      { q: "food", a: "Instant noodles at 2 a.m.", lie: true },
    ],
    paper: "",
    type: "PSIN",
  },
];

/** The test collection, newest first. Each card is self-contained (`/c#…`), so it opens without the server. */
export function demoCollection(now: number = Date.now()): CollectedCard[] {
  return DEMO_CARDS.map((card, i) => {
    const ref: CardRef = { kind: "hash", hash: encodeCard(card) };
    return { key: cardRefKey(ref), ref, card, at: now - i * 60_000 };
  });
}
