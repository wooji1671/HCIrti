import { describe, expect, it } from "vitest";
import { QUESTION_SCENES, SCENARIO } from "@/content/story";
import { TYPE_CODES } from "@/content/types";
import { AXES } from "@/content/axes";
import { complementOf, computeResult, isComplete, progress, tally } from "./scoring";

const pick = (choiceIndex: (sceneId: string) => number) =>
  Object.fromEntries(QUESTION_SCENES.map((s) => [s.id, s.choices[choiceIndex(s.id)].id]));

describe("storyline integrity", () => {
  it("has unique screen ids and question ids", () => {
    const ids = SCENARIO.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const qids = QUESTION_SCENES.map((q) => q.id);
    expect(new Set(qids).size).toBe(qids.length);
  });

  it("every screen with a background has its art in public/scenes", async () => {
    const fs = await import("node:fs");
    for (const s of SCENARIO) {
      if (s.advance === "loading") continue;
      expect(fs.existsSync(`public/scenes/${s.background}.png`), s.background).toBe(true);
    }
  });

  it("gives every axis an odd number of votes so ties cannot happen", () => {
    for (const axis of AXES) {
      const votes = QUESTION_SCENES.filter((s) =>
        s.choices.some((c) => c.poles.includes(axis.left.pole) || c.poles.includes(axis.right.pole)),
      ).length;
      expect(votes % 2, `axis ${axis.id}`).toBe(1);
    }
  });

  it("never lets one choice vote for both poles of an axis", () => {
    for (const s of QUESTION_SCENES) {
      for (const c of s.choices) {
        for (const axis of AXES) {
          expect(c.poles.includes(axis.left.pole) && c.poles.includes(axis.right.pole)).toBe(false);
        }
      }
    }
  });
});

describe("scoring", () => {
  it("picking the first choice everywhere yields TSVN-ish counts and a valid type", () => {
    const answers = pick(() => 0);
    expect(isComplete(answers)).toBe(true);
    const r = computeResult(answers);
    expect(TYPE_CODES).toContain(r.code);
    expect(r.axes).toHaveLength(4);
  });

  it("all-left choices produce the all-left type and complement is all-right", () => {
    // choose, per scene, the choice whose poles are all left poles when possible
    const leftPoles = new Set(AXES.map((a) => a.left.pole));
    const answers = Object.fromEntries(
      QUESTION_SCENES.map((s) => {
        const c = s.choices.find((ch) => ch.poles.every((p) => leftPoles.has(p))) ?? s.choices[0];
        return [s.id, c.id];
      }),
    );
    const r = computeResult(answers);
    expect(r.code).toBe("TSVX");
    expect(r.complement.code).toBe("PQIN");
    expect(complementOf("TSVX")).toBe("PQIN");
  });

  it("reports progress for partial answers and ignores unknown ids", () => {
    const first = QUESTION_SCENES[0];
    const answers = { [first.id]: first.choices[0].id, bogus: "nope" };
    expect(progress(answers)).toEqual({ answered: 1, total: QUESTION_SCENES.length });
    expect(isComplete(answers)).toBe(false);
    const counts = tally(answers);
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    expect(total).toBe(first.choices[0].poles.length);
  });
});
