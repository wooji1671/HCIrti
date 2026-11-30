import { describe, expect, it } from "vitest";
import { TRACKS, trackFor } from "./music";

describe("background music", () => {
  it("has one track per part of the game, and the files exist", async () => {
    const fs = await import("node:fs");
    for (const url of Object.values(TRACKS)) expect(fs.existsSync(`public${url}`), url).toBe(true);
  });

  it("start screen, play, and result onwards", () => {
    expect(trackFor("/")).toBe("start");
    expect(trackFor("/play")).toBe("play");
    for (const p of ["/result", "/result/explain", "/card", "/card/mine", "/scan", "/cards", "/c"]) expect(trackFor(p), p).toBe("result");
  });
});
