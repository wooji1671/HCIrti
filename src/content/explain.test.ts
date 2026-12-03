import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AXES } from "@/content/axes";
import { EXPLAINERS } from "@/content/explain";
import { EXPLAIN } from "@/content/layout";

/** Figma Flow → section "결과 설명", text 226:186. */
const FIGMA = [
  "T/P: Where to start. from a new capability, or a human need.",
  "S/Q: What to Aim for. a solution, or a deeper question.",
  "V/I: How to Argue. through evidence, or interpretation.",
  "X/N: Where to Contribute. across other fields, or HCI itself.",
];

describe("result explanation: the axis cards", () => {
  it("says what the Figma section says, axis by axis", () => {
    const lines = AXES.map((a) => {
      const e = EXPLAINERS[a.id];
      return `${a.left.pole}/${a.right.pole}: ${e.title}. ${e.lines.join(" ")}`;
    });
    // "Where to Start" is capitalised like the other three titles (the owner's sketch of the card).
    expect(lines.map((l) => l.toLowerCase())).toEqual(FIGMA.map((l) => l.toLowerCase()));
    expect(lines.slice(1)).toEqual(FIGMA.slice(1));
  });

  it("breaks each description at its comma: the left pole's half, then the right's", () => {
    for (const a of AXES) {
      const [first, second] = EXPLAINERS[a.id].lines;
      expect(first.endsWith(","), a.id).toBe(true);
      expect(second.startsWith("or "), a.id).toBe(true);
    }
  });

  it("has a picture for every axis that fits the card's row", () => {
    const seen = new Set<string>();
    for (const a of AXES) {
      const { src, w, h } = EXPLAINERS[a.id].picture;
      expect(existsSync(path.join(process.cwd(), "public", src)), src).toBe(true);
      expect(w, src).toBeLessThanOrEqual(EXPLAIN.art.w);
      expect(h, src).toBeLessThanOrEqual(EXPLAIN.art.h);
      seen.add(src);
    }
    expect(seen.size).toBe(AXES.length);
  });
});
