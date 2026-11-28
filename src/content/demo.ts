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

/** Made-up people for the test collection (expressions from the card lists). */
const DEMO_CARDS: readonly PublicCard[] = [
  { name: "Minji Park", affiliation: "KAIST DxD Lab", contact: "minji@example.org", about: "Let's talk about tangible interfaces!", personality: "Curious", collaboration: "Quick to riff on an idea", type: "TSVX" },
  { name: "Daniel Ortiz", affiliation: "Carnegie Mellon HCII", contact: "daniel@example.org", about: "Speculative design, coffee, repeat.", personality: "Dreamy", collaboration: "Delighted by wild ideas", type: "PQIN" },
  { name: "Sora Lee", affiliation: "Seoul National University", contact: "sora@example.org", about: "Ask me about design fiction.", personality: "Thoughtful", collaboration: "Quick to question assumptions", type: "PQIN" },
  { name: "Hannah Weber", affiliation: "TU Berlin", contact: "hannah@example.org", about: "I build odd tools for odd jobs.", personality: "Playful", collaboration: "Good at connecting unlikely dots", type: "TSIX" },
  { name: "Yuki Tanaka", affiliation: "University of Tokyo", contact: "yuki@example.org", about: "Fieldwork is my happy place.", personality: "Warm", collaboration: "Good at making room for others", type: "PSIX" },
  { name: "Amara Okafor", affiliation: "University of Washington", contact: "amara@example.org", about: "Usability tests all day.", personality: "Steady", collaboration: "Happily lost in the details", type: "PSVN" },
  { name: "Lucas Martin", affiliation: "Inria Paris-Saclay", contact: "lucas@example.org", about: "Theory first, then experiments.", personality: "Calm", collaboration: "Slow to settle on an answer", type: "TQVN" },
  { name: "Priya Nair", affiliation: "Georgia Tech", contact: "priya@example.org", about: "Here for the interview stories.", personality: "Cheerful", collaboration: "First to cheer others on", type: "PSIN" },
];

/** The test collection, newest first. Each card is self-contained (`/c#…`), so it opens without the server. */
export function demoCollection(now: number = Date.now()): CollectedCard[] {
  return DEMO_CARDS.map((card, i) => {
    const ref: CardRef = { kind: "hash", hash: encodeCard(card) };
    return { key: cardRefKey(ref), ref, card, at: now - i * 60_000 };
  });
}
