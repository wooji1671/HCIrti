import { describe, expect, it } from "vitest";
import { gameImageUrls } from "./preload";

describe("preload list", () => {
  it("covers every scenario background, bubble and pill, and the files exist", async () => {
    const fs = await import("node:fs");
    const urls = gameImageUrls();
    expect(urls).toContain("/scenes/lab_walk_empty.png");
    expect(urls).toContain("/sprites/walk.png");
    expect(urls).toContain("/ui/bubble_306x174.png");
    expect(urls).toContain("/ui/pill_green_50.png");
    for (const u of urls) expect(fs.existsSync(`public${u}`), u).toBe(true);
  });
});
