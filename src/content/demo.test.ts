import { describe, expect, it } from "vitest";
import { parseCard, promptKind } from "./card";
import { DEMO_TYPE, answersFor, demoCollection } from "./demo";
import { TYPE_CODES, isTypeCode } from "./types";
import { computeResult, isComplete } from "@/lib/scoring";

describe("test shortcut data", () => {
  it("answersFor gives a complete play-through that scores as that type, for all 16", () => {
    for (const code of TYPE_CODES) {
      const answers = answersFor(code);
      expect(isComplete(answers), code).toBe(true);
      expect(computeResult(answers).code, code).toBe(code);
    }
    expect(isTypeCode(DEMO_TYPE)).toBe(true);
  });

  it("the test collection holds valid, distinct cards: most with answers, some with a paper, some from before the questions", () => {
    const cards = demoCollection(1_000_000);
    expect(cards.length).toBeGreaterThanOrEqual(5);
    expect(new Set(cards.map((c) => c.key)).size).toBe(cards.length);
    for (const c of cards) {
      expect(parseCard(c.card), c.card.name).toEqual(c.card);
      expect(isTypeCode(c.card.type)).toBe(true);
      // answered as the settings screen has it: a research question, an icebreaker, then one more from either list
      if (c.card.prompts.length) expect(c.card.prompts.slice(0, 2).map((p) => promptKind(p.q)), c.card.name).toEqual(["research", "icebreaker"]);
    }
    expect(cards.filter((c) => c.card.prompts.length === 2).length).toBeGreaterThanOrEqual(2);
    expect(cards.filter((c) => c.card.prompts.length === 3).length).toBeGreaterThanOrEqual(2);
    expect(cards.some((c) => c.card.prompts.length === 0 && !c.card.paper)).toBe(true);
    expect(cards.some((c) => c.card.prompts.length === 0 && c.card.paper)).toBe(true);
    expect(cards.some((c) => c.card.prompts.length > 0 && c.card.paper)).toBe(true);
  });
});
