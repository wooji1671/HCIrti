import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TYPE_CODES, TYPES } from "./types";

/** Width/height from a PNG's IHDR chunk. */
function pngSize(path: string): { w: number; h: number } {
  const buf = readFileSync(path);
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

describe("character avatars", () => {
  it("stores the real pixel size of every cut-out (drawn at one fixed scale on the result screen)", () => {
    for (const code of TYPE_CODES) {
      const t = TYPES[code];
      expect(pngSize(join(process.cwd(), "public", t.avatar)), code).toEqual(t.avatarSize);
    }
  });
});
