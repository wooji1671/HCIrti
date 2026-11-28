import { describe, expect, it } from "vitest";
import { COLLABORATION, PERSONALITY, parseCard } from "./card";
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

  it("the test collection holds valid, distinct cards that use the card expressions", () => {
    const cards = demoCollection(1_000_000);
    expect(cards.length).toBeGreaterThanOrEqual(5);
    expect(new Set(cards.map((c) => c.key)).size).toBe(cards.length);
    for (const c of cards) {
      expect(parseCard(c.card), c.card.name).toEqual(c.card);
      expect(isTypeCode(c.card.type)).toBe(true);
      expect(PERSONALITY as readonly string[]).toContain(c.card.personality);
      expect(COLLABORATION as readonly string[]).toContain(c.card.collaboration);
    }
  });
});
