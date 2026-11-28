"use client";

/**
 * Preload everything the play screens need (scene art, UI art, fonts) so
 * screen changes never wait on the network. The list is derived from the
 * scenario, so new frames are covered automatically.
 */
import { BUBBLES } from "@/content/layout";
import { SCENARIO } from "@/content/story";
import { SCENE_VARIANTS, sceneUrl } from "@/content/variants";

export function gameImageUrls(): string[] {
  const urls = new Set<string>();
  for (const s of SCENARIO) {
    // Both scene variants: the player can switch on the start screen.
    if (s.advance !== "loading") for (const v of SCENE_VARIANTS) urls.add(sceneUrl(s, v));
  }
  for (const b of Object.values(BUBBLES)) {
    urls.add(`/ui/${b.asset}`);
    if ("portrait" in b && b.portrait) urls.add(`/sprites/${b.portrait.asset}.png`);
  }
  for (const s of SCENARIO) {
    if (s.advance === "choice") for (const c of s.pillColors) urls.add(`/ui/pill_${c}_${s.pillHeight}.png`);
  }
  urls.add("/ui/logo.png");
  urls.add("/start-hero.png");
  return [...urls];
}

/** Tailwind font utilities used on the play screens; their families are resolved from CSS. */
const FONT_CLASSES = ["font-silk", "font-jersey20", "font-jersey25"];

function loadImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve(); // a missing file must not block the game
    img.src = url;
  });
}

async function loadFonts(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  const probe = document.createElement("div");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.setAttribute("aria-hidden", "true");
  document.body.appendChild(probe);
  try {
    const loads: Promise<unknown>[] = [];
    for (const cls of FONT_CLASSES) {
      const span = document.createElement("span");
      span.className = cls;
      span.textContent = "HCIrti";
      probe.appendChild(span);
      const family = getComputedStyle(span).fontFamily;
      loads.push(document.fonts.load(`18px ${family}`));
      if (cls === "font-silk") loads.push(document.fonts.load(`bold 18px ${family}`));
    }
    await Promise.all(loads);
    await document.fonts.ready;
  } catch {
    // Font loading is best effort.
  } finally {
    probe.remove();
  }
}

let pending: Promise<void> | null = null;

/** Starts preloading once; later calls return the same promise. */
export function preloadGame(): Promise<void> {
  if (!pending) {
    pending = Promise.all([...gameImageUrls().map(loadImage), loadFonts()]).then(() => undefined);
  }
  return pending;
}
