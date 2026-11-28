import { describe, expect, it } from "vitest";
import { BUBBLES } from "@/content/layout";
import { SCENARIO } from "@/content/story";
import { SIMPLE_SCREENS, forVariant, parseVariant, sceneUrl, type PlayScreen } from "@/content/variants";

const play = SCENARIO.filter((s): s is PlayScreen => s.advance !== "loading");

describe("scene variants", () => {
  it("parses ?bg=", () => {
    expect(parseVariant("1")).toBe("original");
    expect(parseVariant("2")).toBe("simple");
    expect(parseVariant(" Simple ")).toBe("simple");
    expect(parseVariant("3")).toBeNull();
    expect(parseVariant(null)).toBeNull();
  });

  it("gives every play screen a 시안2 scene that exists, and nothing else", async () => {
    const fs = await import("node:fs");
    expect(Object.keys(SIMPLE_SCREENS).sort()).toEqual(play.map((s) => s.id).sort());
    for (const s of play) {
      const url = sceneUrl(s, "simple");
      expect(url.startsWith("/scenes/simple/"), s.id).toBe(true);
      expect(fs.existsSync(`public${url}`), url).toBe(true);
    }
  });

  it("keeps ids, questions and choices, and only uses known bubbles with existing art", async () => {
    const fs = await import("node:fs");
    for (const s of play) {
      const v = forVariant(s, "simple");
      expect(v.id).toBe(s.id);
      expect(v.advance).toBe(s.advance);
      expect(Boolean(v.caption)).toBe(Boolean(s.caption));
      expect(v.bubbles?.length ?? 0, s.id).toBe(s.bubbles?.length ?? 0);
      for (const b of v.bubbles ?? []) {
        expect(BUBBLES[b.preset], b.preset).toBeDefined();
        expect(fs.existsSync(`public/ui/${BUBBLES[b.preset].asset}`), BUBBLES[b.preset].asset).toBe(true);
      }
      if (s.advance === "choice" && v.advance === "choice") {
        expect(v.questionId).toBe(s.questionId);
        expect(v.choices).toBe(s.choices);
        expect(v.pillYs).toHaveLength(s.choices.length);
      }
    }
  });

  it("leaves the original variant untouched", () => {
    for (const s of play) {
      expect(forVariant(s, "original")).toBe(s);
      expect(sceneUrl(s, "original")).toBe(`/scenes/${s.background}.png`);
    }
  });
});
