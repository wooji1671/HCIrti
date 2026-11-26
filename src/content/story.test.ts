import { describe, expect, it } from "vitest";
import { AXES } from "@/content/axes";
import { SCENARIO, nextScreenId, questionNumber } from "@/content/story";

describe("scenario integrity", () => {
  it("has unique screen ids", () => {
    const ids = SCENARIO.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every screen's background exists in public/scenes", async () => {
    const fs = await import("node:fs");
    for (const s of SCENARIO) {
      expect(fs.existsSync(`public/scenes/${s.background}.png`), s.background).toBe(true);
    }
  });

  it("choice screens have one pill colour and y per choice, and never vote for both poles of an axis", () => {
    for (const s of SCENARIO) {
      if (s.advance !== "choice") continue;
      expect(s.pillColors).toHaveLength(s.choices.length);
      expect(s.pillYs).toHaveLength(s.choices.length);
      for (const c of s.choices)
        for (const axis of AXES)
          expect(c.poles.includes(axis.left.pole) && c.poles.includes(axis.right.pole)).toBe(false);
    }
  });

  it("walks screens in order and counts questions like the frames", () => {
    expect(nextScreenId("1")).toBe("2-1a");
    expect(questionNumber("1")).toBe(0);
    expect(questionNumber("2-2")).toBe(1);
    expect(questionNumber("3-0")).toBe(2);
    expect(questionNumber("3-3")).toBe(2);
    expect(questionNumber("4-1")).toBe(3);
    expect(questionNumber("7-3")).toBe(6);
    expect(questionNumber("8-1")).toBe(7);
    expect(questionNumber("8-3")).toBe(7);
    expect(nextScreenId(SCENARIO[SCENARIO.length - 1].id)).toBeNull();
  });

  it("fades out of 6-0 and into 6-1 (time passes)", () => {
    expect(SCENARIO.find((s) => s.id === "6-0a")?.exit).toBe("fade");
    expect(SCENARIO.find((s) => s.id === "6-1")?.enter).toBe("fade");
    expect(nextScreenId("6-0a")).toBe("6-1");
  });

  it("has unique question ids and one entry per built question", () => {
    const qids = SCENARIO.filter((s) => s.advance === "choice").map((s) => s.questionId);
    expect(new Set(qids).size).toBe(qids.length);
    expect(qids).toHaveLength(7);
  });
});
