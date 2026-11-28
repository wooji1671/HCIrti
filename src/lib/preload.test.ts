import { describe, expect, it } from "vitest";
import { gameImageUrls } from "./preload";

describe("preload list", () => {
  it("covers every background, sprite, bubble and pill of the scenario, and the files exist", async () => {
    const fs = await import("node:fs");
    const urls = gameImageUrls();
    for (const u of ["/scenes/bg1.webp", "/scenes/bg5.webp", "/sprites/walk.gif", "/sprites/plane.webp", "/sprites/caller.webp", "/ui/bubble_306x174.png", "/ui/bubble_thought_132.svg", "/ui/pill_green_50.png", "/ui/pill_green_65.png"])
      expect(urls).toContain(u);
    for (const u of urls) expect(fs.existsSync(`public${u}`), u).toBe(true);
  });
});
