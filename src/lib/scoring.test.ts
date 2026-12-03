import { describe, expect, it } from "vitest";
import { AXES } from "@/content/axes";
import { TYPE_CODES } from "@/content/types";
import { QUESTIONS, answersForType, axisVoteTotal, complementOf, computeResult, isComplete, poleOn, questionsOn, tally, weightOf } from "./scoring";

describe("scoring", () => {
  it("has 11 questions", () => {
    expect(QUESTIONS).toHaveLength(11);
  });

  it("gives every axis an odd number of votes (5) with the weights applied", () => {
    for (const axis of AXES) expect(axisVoteTotal(axis), axis.id).toBe(5);
  });

  it("never ties: every combination of answers resolves every axis", () => {
    // 4^5 × 2^6 = 65,536 combinations
    const lists = QUESTIONS.map((q) => q.choices.map((c) => c.id));
    const idx = new Array(QUESTIONS.length).fill(0);
    let n = 0;
    for (;;) {
      const answers = Object.fromEntries(QUESTIONS.map((q, i) => [q.questionId, lists[i][idx[i]]]));
      const counts = tally(answers);
      for (const axis of AXES) {
        expect(counts[axis.left.pole] + counts[axis.right.pole]).toBe(5);
        expect(counts[axis.left.pole]).not.toBe(counts[axis.right.pole]);
      }
      n++;
      let k = idx.length - 1;
      while (k >= 0 && ++idx[k] === lists[k].length) idx[k--] = 0;
      if (k < 0) break;
    }
    expect(n).toBe(65536);
  });

  it("reaches all 16 types and the complement flips every axis", () => {
    for (const code of TYPE_CODES) {
      const answers = answersForType(code);
      expect(isComplete(answers)).toBe(true);
      const r = computeResult(answers);
      expect(r.code).toBe(code);
      expect(r.complement.code).toBe(complementOf(code));
      expect(r.axes.every((a) => a.winnerVotes === 5)).toBe(true);
    }
    expect(complementOf("TSVX")).toBe("PQIN");
  });

  it("lists the questions of an axis: those that vote on it, with their number in the story", () => {
    expect(AXES.map((a) => questionsOn(a).map(({ n }) => n))).toEqual([
      [1, 4, 8, 10],
      [5, 6, 8, 9],
      [1, 2, 6, 7],
      [3, 7, 10, 11],
    ]);
    const listed = new Set<string>();
    for (const axis of AXES) {
      for (const { n, q } of questionsOn(axis)) {
        expect(QUESTIONS[n - 1]).toBe(q);
        listed.add(q.questionId);
        // Whatever is picked in a question of an axis is a vote on it: the votes of the list add up to the axis's five.
        for (const c of q.choices) expect([axis.left.pole, axis.right.pole], `${q.questionId} ${c.id}`).toContain(poleOn(axis, c));
      }
      expect(questionsOn(axis).reduce((sum, { q }) => sum + weightOf(q.questionId), 0), axis.id).toBe(5);
    }
    expect(listed.size).toBe(QUESTIONS.length);
  });

  it("matches the worked example from the Figma scoring section", () => {
    const answers = {
      "q-tablets": "pi", "q-coauthor": "v", "q-reading-group": "n", "q-next-topic": "p", "q-ai": "s",
      "q-call": "qv", "q-dinner": "xv", "q-poster": "ps", "q-bad-paper": "q", "q-dinner-table": "px", "q-good-paper": "x",
    };
    const r = computeResult(answers);
    expect(r.code).toBe("PSVX");
    expect(r.axes.map((a) => `${a.pole}${a.winnerVotes}`)).toEqual(["P5", "S3", "V3", "X3"]);
  });
});
