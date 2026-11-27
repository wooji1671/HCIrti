import { describe, expect, it } from "vitest";
import { COLLABORATION, PERSONALITY } from "./card";

describe("card expressions (Figma 명함 section)", () => {
  it("has the 36 personality words and 16 collaboration styles, English only, no duplicates", () => {
    expect(PERSONALITY).toHaveLength(36);
    expect(COLLABORATION).toHaveLength(16);
    for (const list of [PERSONALITY, COLLABORATION]) {
      expect(new Set(list).size).toBe(list.length);
      for (const s of list) expect(s).toMatch(/^[A-Za-z][A-Za-z' -]*$/);
    }
  });
});
