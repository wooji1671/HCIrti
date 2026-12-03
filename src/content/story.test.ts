import { describe, expect, it } from "vitest";
import { AXES } from "@/content/axes";
import { BACKGROUNDS, BLEED, BUBBLES, FRAME, SPRITES } from "@/content/layout";
import { FIRST_SCREEN_ID, LOADING_SCREEN_ID, SCENARIO, TOTAL_QUESTIONS, chapterStartId, follows, lastChoiceId, nextScreenId, previousChoiceId, questionNumber, resumeScreenId, spoken } from "@/content/story";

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

describe("the story as told to a screen reader", () => {
  const told = play.filter((s) => s.advance !== "auto");
  const text = (id: string, fresh = false) => spoken(id, "Jane", fresh);

  it("every screen with something to press has something to say; one that passes by itself says nothing", () => {
    for (const s of told) expect(text(s.id), s.id).not.toBe("");
    for (const s of play.filter((x) => x.advance === "auto")) expect(text(s.id), s.id).toBe("");
    expect(text(LOADING_SCREEN_ID)).toBe("");
  });

  it("says who speaks every bubble, and all of what the frame says, on one line", () => {
    for (const s of told) {
      const t = text(s.id);
      expect(t, s.id).not.toMatch(/\n|\s{2}|\{name\}/);
      for (const b of s.bubbles ?? []) {
        expect(b.speaker.trim(), s.id).not.toBe("");
        expect(t, s.id).toContain(`${b.speaker}: ${b.text.replace(/\s+/g, " ").trim()}`);
      }
      if (s.caption) expect(t, s.id).toContain(s.caption.replace("{name}", "Jane").replace(/\s+/g, " ").trim());
    }
  });

  it("tells the place and the picture where they change, and not again on the next screen", () => {
    expect(text("0")).toBe(
      "A bright corridor, outside the glass wall of the HCI Lab. A researcher with wavy brown hair and a cream hoodie walks along, phone in hand. Jane, an HCI researcher, heads to the lab for another day of research.",
    );
    expect(text("1-2")).toBe("The lab member says: We got a project with a senior center. They received 10 tablets, but no one uses them. What should we do?");
    // every background and every set of characters is described on the first screen that shows it
    let shown = "";
    for (const s of play) {
      const now = `${s.background.image}|${s.sprites.join("+")}`;
      if (now !== shown && s.id !== "8-1a") expect(s.picture, `${s.id}: a new picture`).toBeTruthy();
      shown = now;
    }
    const places = new Set<string>();
    for (const s of told) {
      if (!places.has(s.background.image)) expect(s.place, `${s.id}: a new place`).toBeTruthy();
      places.add(s.background.image);
    }
  });

  it("tells what passed by itself with the next screen (the walk, the plane)", () => {
    expect(text("2-2")).toMatch(/^Question 2 of 11\. You walk on down the corridor\. Two people come toward you/);
    expect(text("9-1a")).toMatch(/^Question 8 of 11\. The plane flies on\. The poster session at CHI/);
  });

  it("says the question number once, when the counter changes", () => {
    const numbered = told.filter((s) => /^Question \d+ of 11\./.test(text(s.id)));
    expect(numbered.map((s) => text(s.id).match(/^Question (\d+)/)![1])).toEqual(Array.from({ length: TOTAL_QUESTIONS }, (_, i) => String(i + 1)));
    expect(text("0")).not.toMatch(/Question/);
    expect(text("8-1b")).not.toMatch(/Question/);
  });

  it("ends a question with how many answers there are", () => {
    for (const s of told) {
      if (s.advance === "choice") expect(text(s.id), s.id).toMatch(new RegExp(`Choose one of ${s.choices.length} answers\\.$`));
      else expect(text(s.id), s.id).not.toMatch(/Choose one of/);
    }
  });

  it("taken up in the middle (or after Back), it says where the player is", () => {
    expect(text("4-2", true)).toBe(
      "Question 4 of 11. Later, at your desk in the lab, by a wide window with trees outside. You rest your chin on your hand, thinking. You think: Technology keeps advancing. What direction should my next research take? Choose one of 2 answers.",
    );
    expect(text("2-2", true)).not.toMatch(/You walk on/);
    expect(follows("1-3", "2-1")).toBe(true);
    expect(follows("2-1", "2-2")).toBe(true);
    expect(follows("2-4", "1-3")).toBe(false);
  });
});
