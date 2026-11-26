import { describe, expect, it } from "vitest";
import { gameImageUrls } from "./preload";

describe("preload list", () => {
  it("covers every scenario background, bubble and pill, and the files exist", async () => {
    const fs = await import("node:fs");
    const urls = gameImageUrls();
    expect(urls).toContain("/scenes/lab_walk.png");
    expect(urls).toContain("/ui/bubble_306x174.png");
    expect(urls).toContain("/ui/bubble_call.svg");
    expect(urls).toContain("/ui/pill_green_50.png");
    expect(urls).toContain("/ui/pill_green_65.png");
    expect(urls).toContain("/sprites/caller.png");
    expect(urls).toContain("/scenes/chi_group.png");
    expect(urls).toContain("/ui/bubble_245x171_flip.png");
    for (const u of urls) expect(fs.existsSync(`public${u}`), u).toBe(true);
  });
});
