import { describe, expect, it } from "vitest";
import { AXES } from "@/content/axes";
import { BACKGROUNDS, BLEED, BUBBLES, FRAME, SPRITES } from "@/content/layout";
import { FIRST_SCREEN_ID, LOADING_SCREEN_ID, SCENARIO, chapterStartId, lastChoiceId, nextScreenId, previousChoiceId, questionNumber, resumeScreenId } from "@/content/story";

const play = SCENARIO.filter((s) => s.advance !== "loading");

describe("scenario integrity", () => {
  it("has unique screen ids", () => {
    const ids = SCENARIO.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every screen's background, sprites and bubble art exist", async () => {
    const fs = await import("node:fs");
    for (const s of play) {
      expect(fs.existsSync(`public/scenes/${BACKGROUNDS[s.background.image].file}`), s.id).toBe(true);
      for (const name of s.sprites) expect(fs.existsSync(`public/sprites/${SPRITES[name].asset}`), name).toBe(true);
      for (const b of s.bubbles ?? []) expect(fs.existsSync(`public/ui/${BUBBLES[b.preset].asset}`), b.preset).toBe(true);
    }
  });

  it("every background reaches as far beside the frame as a phone may show (BLEED.phoneW), wherever a screen places it", () => {
    const beside = (BLEED.phoneW - FRAME.w) / 2;
    for (const s of play) {
      const { x } = s.background;
      const w = BACKGROUNDS[s.background.image].w;
      expect(-x, s.id).toBeGreaterThanOrEqual(beside);
      expect(x + w - FRAME.w, s.id).toBeGreaterThanOrEqual(beside);
    }
    // The column on tablets and desktops is narrower than what a phone may show.
    expect(BLEED.maxW).toBeLessThanOrEqual(BLEED.phoneW);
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
    expect(FIRST_SCREEN_ID).toBe("0");
    expect(nextScreenId("0")).toBe("1-1");
    expect(questionNumber("1-1")).toBe(1);
    expect(questionNumber("1-3")).toBe(1);
    expect(questionNumber("2-1")).toBe(2);
    expect(questionNumber("4-3")).toBe(4);
    expect(questionNumber("7-2")).toBe(7);
    expect(questionNumber("9-1a")).toBe(8);
    expect(questionNumber("10-2")).toBe(9);
    expect(questionNumber("11-1")).toBe(10);
    expect(questionNumber("12-2")).toBe(11);
    expect(nextScreenId(SCENARIO[SCENARIO.length - 1].id)).toBeNull();
  });

  it("shows no counter on the walk in and on the flight, as in the frames", () => {
    const without = play.filter((s) => s.counter === false).map((s) => s.id);
    expect(without).toEqual(["0", "8-1a", "8-1b", "8-2"]);
  });

  it("Back goes to the previous question screen", () => {
    expect(previousChoiceId("0")).toBeNull();
    expect(previousChoiceId("1-3")).toBeNull();
    expect(previousChoiceId("2-1")).toBe("1-3");
    expect(previousChoiceId("2-4")).toBe("1-3");
    expect(previousChoiceId("3-2")).toBe("2-4");
    expect(previousChoiceId("9-1a")).toBe("7-2");
    expect(previousChoiceId("14-loading")).toBe("12-2");
    expect(lastChoiceId()).toBe("12-2");
  });

  it("dips between chapters where the frames have a (transition): 2→3, 4→5, 7→8, 8→9, 12→loading", () => {
    const fades = (id: string) => {
      const s = play.find((x) => x.id === id);
      return [s?.enter ?? null, s?.exit ?? null];
    };
    expect(fades("2-4")[1]).toBe("fade");
    expect(fades("3-2")[0]).toBe("fade");
    expect(fades("4-3")[1]).toBe("fade");
    expect(fades("5-2")[0]).toBe("fade");
    expect(fades("7-2")[1]).toBe("fade");
    expect(fades("8-1a")[0]).toBe("fade");
    expect(fades("8-2")[1]).toBe("fade");
    expect(fades("9-1a")[0]).toBe("fade");
    expect(fades("12-2")[1]).toBe("fade");
    expect(nextScreenId("12-2")).toBe("14-loading");
    expect(SCENARIO[SCENARIO.length - 1].advance).toBe("loading");
  });

  it("the plane keeps one sprite file through chapter 8, so it moves instead of cross-fading", () => {
    const assets = ["8-1a", "8-1b", "8-2"].map((id) => SPRITES[play.find((s) => s.id === id)!.sprites[0]]);
    expect(new Set(assets.map((a) => a.asset)).size).toBe(1);
    expect(assets.map((a) => a.x)).toEqual([-174, -38, 106]);
  });

  it("has unique question ids and one entry per built question", () => {
    const qids = SCENARIO.filter((s) => s.advance === "choice").map((s) => s.questionId);
    expect(new Set(qids).size).toBe(qids.length);
    expect(qids).toHaveLength(11);
  });
});

describe("resuming a saved game", () => {
  const first3 = { "q-tablets": "tv", "q-coauthor": "i", "q-reading-group": "n" };
  it("keeps a valid place", () => {
    expect(resumeScreenId("0", {})).toBe("0");
    expect(resumeScreenId("1-3", {})).toBe("1-3");
    expect(resumeScreenId("4-1", first3)).toBe("4-1");
    expect(resumeScreenId("4-2", first3)).toBe("4-2");
  });
  it("never skips a question: a place past an unanswered one goes back to that question's chapter", () => {
    expect(resumeScreenId("6-2", first3)).toBe(chapterStartId("4-2"));
    expect(resumeScreenId("12-2", { "q-tablets": "tv" })).toBe("2-1");
    expect(resumeScreenId("14-loading", first3)).toBe("4-1");
  });
  it("places a screen id from the earlier scenario by the answers", () => {
    expect(resumeScreenId("2-1a", {})).toBe("0");
    expect(resumeScreenId("13-1b", first3)).toBe("4-1");
    expect(resumeScreenId("7-0", { ...first3, "q-next-topic": "t", "q-ai": "s" })).toBe("6-1");
  });
  it("goes to the loading screen when everything is answered", () => {
    const all = Object.fromEntries(SCENARIO.flatMap((s) => (s.advance === "choice" ? [[s.questionId, s.choices[0].id]] : [])));
    expect(resumeScreenId("nope", all)).toBe(LOADING_SCREEN_ID);
    expect(resumeScreenId("12-2", all)).toBe("12-2");
  });
});
