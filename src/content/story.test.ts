import { describe, expect, it } from "vitest";
import { AXES } from "@/content/axes";
import { RETIRED_SCREENS, SCENARIO, lastChoiceId, nextScreenId, previousChoiceId, questionNumber } from "@/content/story";

describe("scenario integrity", () => {
  it("has unique screen ids", () => {
    const ids = SCENARIO.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every screen's background exists in public/scenes", async () => {
    const fs = await import("node:fs");
    for (const s of SCENARIO) {
      if (s.advance === "loading") continue;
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
    expect(questionNumber("9-1")).toBe(8);
    expect(questionNumber("10-1")).toBe(8);
    expect(questionNumber("11-2")).toBe(9);
    expect(questionNumber("12-0b")).toBe(10);
    expect(questionNumber("13-2")).toBe(11);
    expect(nextScreenId(SCENARIO[SCENARIO.length - 1].id)).toBeNull();
  });

  it("Back goes to the previous question screen", () => {
    expect(previousChoiceId("1")).toBeNull();
    expect(previousChoiceId("2-2")).toBeNull();
    expect(previousChoiceId("3-0")).toBe("2-2");
    expect(previousChoiceId("3-3")).toBe("2-2");
    expect(previousChoiceId("4-1")).toBe("3-3");
    expect(previousChoiceId("11-1")).toBe("10-2");
    expect(previousChoiceId("14-loading")).toBe("13-2");
    expect(lastChoiceId()).toBe("13-2");
  });

  it("washes to lavender on the 10-0 and 12-0 transition frames; 10-2 cross-fades straight into 11-1", () => {
    for (const id of ["10-0", "12-0a"]) {
      const s = SCENARIO.find((x) => x.id === id);
      expect(s && s.advance === "auto" && s.wash, id).toBeTruthy();
    }
    expect(nextScreenId("10-2")).toBe("11-1");
    expect(RETIRED_SCREENS["10-3"]).toBe("11-1");
    expect(SCENARIO.some((s) => s.id in RETIRED_SCREENS)).toBe(false);
  });

  it("fades out of 6-0 and into 6-1 (time passes)", () => {
    const a = SCENARIO.find((s) => s.id === "6-0a");
    const b = SCENARIO.find((s) => s.id === "6-1");
    expect(a && a.advance !== "loading" && a.exit).toBe("fade");
    expect(b && b.advance !== "loading" && b.enter).toBe("fade");
    expect(nextScreenId("6-0a")).toBe("6-1");
  });

  it("fades out after the last question into the loading screen", () => {
    const last = SCENARIO.find((s) => s.id === "13-2");
    expect(last?.advance === "choice" && last.exit).toBe("fade");
    expect(nextScreenId("13-2")).toBe("14-loading");
    expect(SCENARIO[SCENARIO.length - 1].advance).toBe("loading");
  });

  it("has unique question ids and one entry per built question", () => {
    const qids = SCENARIO.filter((s) => s.advance === "choice").map((s) => s.questionId);
    expect(new Set(qids).size).toBe(qids.length);
    expect(qids).toHaveLength(11);
  });
});
