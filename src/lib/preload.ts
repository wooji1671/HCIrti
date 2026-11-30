"use client";

/**
 * Preload everything the play screens need (scene art, UI art, fonts) so
 * screen changes never wait on the network. The list is derived from the
 * scenario, so new frames are covered automatically.
 */
import { BACKGROUNDS, BUBBLES, SPRITES } from "@/content/layout";
import { SCENARIO } from "@/content/story";

export function gameImageUrls(): string[] {
  const urls = new Set<string>();
  for (const s of SCENARIO) {
    if (s.advance === "loading") continue;
    urls.add(`/scenes/${BACKGROUNDS[s.background.image].file}`);
    for (const name of s.sprites) urls.add(`/sprites/${SPRITES[name].asset}`);
    for (const b of s.bubbles ?? []) {
      const spec = BUBBLES[b.preset];
      urls.add(`/ui/${spec.asset}`);
      if ("portrait" in spec && spec.portrait) urls.add(`/sprites/${spec.portrait.asset}`);
    }
    if (s.advance === "choice") for (const c of s.pillColors) urls.add(`/ui/pill_${c}_${s.pillHeight}.png`);
  }
  urls.add("/ui/logo.png");
  urls.add("/start-hero.png");
  return [...urls];
}

/** Tailwind font utilities used on the play screens; their families are resolved from CSS. */
const FONT_CLASSES = ["font-silk", "font-jersey20", "font-jersey25"];

/**
 * The loaded images are kept (never dropped), so the browser keeps them in
 * memory, decoded: downloading alone left each scene to be decoded the moment
 * it first showed, which stuttered on phones.
 */
const kept: HTMLImageElement[] = [];

function loadImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    kept.push(img);
    img.decoding = "sync";
    img.onload = () => {
      // decode() resolves once the pixels are ready to paint; not every browser has it, and animated GIFs may reject.
      if (typeof img.decode === "function") img.decode().then(() => resolve(), () => resolve());
      else resolve();
    };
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

/** START never waits longer than this for the art (a stalled download must not lock the player out). */
const PRELOAD_LIMIT_MS = 20000;

/**
 * Downloads and decodes every image of the play screens, and the fonts.
 * Starts once (the start screen calls it on arrival); later calls return the
 * same promise. START waits for it, so the game begins with everything ready.
 */
export function preloadGame(): Promise<void> {
  if (!pending) {
    const all = Promise.all([...gameImageUrls().map(loadImage), loadFonts()]).then(() => undefined);
    pending = Promise.race([all, new Promise<void>((resolve) => setTimeout(resolve, PRELOAD_LIMIT_MS))]);
  }
  return pending;
}
