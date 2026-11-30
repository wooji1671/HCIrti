"use client";

import { useEffect, useState } from "react";
import { BACKGROUNDS, type BackgroundName } from "@/content/layout";

/** Where a screen's wide background sits: the image and its x in frame coordinates (Figma). */
export interface SceneBackdrop {
  image: BackgroundName;
  x: number;
}

/** A character illustration on top of the background, in frame coordinates. */
export interface SceneSprite {
  /** File under /public/sprites. */
  asset: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Replacing a background or sprite is a dissolve: the new one fades in on top
 * (IN_MS) while the old one stays put underneath and only then fades away
 * (OUT_MS after OUT_DELAY_MS). So where the two overlap — the same character
 * in another pose — the scene never shows through, and where they do not, the
 * old one still leaves softly.
 */
const IN_MS = 320;
const OUT_DELAY_MS = 200;
const OUT_MS = 300;
/** After this an item that left is removed. */
const GONE_MS = OUT_DELAY_MS + OUT_MS + 30;
/** A background that stays but moves (the camera follows the walk), or a sprite that moves (the plane). */
const MOVE_MS = 900;

/**
 * The scene behind the bubbles and choices: one wide background plus the
 * character sprites, all in frame coordinates. Nothing here is clipped to the
 * 402px frame: on screens squatter than the frame the background (1240–1672px
 * wide) and sprites that reach past the frame edge simply show more of
 * themselves (see <Stage bleed>).
 *
 * Between screens: the same background at another x slides there, the same
 * sprite at another place moves there, anything else dissolves.
 */
export function Scene({ backdrop, sprites }: { backdrop: SceneBackdrop; sprites: readonly SceneSprite[] }) {
  const backdrops = useLingering([backdrop], (b) => b.image);
  const shownSprites = useLingering(sprites, (s) => s.asset);
  return (
    <div className="pointer-events-none absolute inset-0 isolate" aria-hidden>
      {/* Two layers, so a sprite that is leaving can never drop behind the background. */}
      <div className="absolute inset-0 isolate">
        {backdrops.map(({ item, leaving, entered }) => (
          <Fading key={item.image} leaving={leaving} fadeIn={entered}>
            <Backdrop backdrop={item} />
          </Fading>
        ))}
      </div>
      <div className="absolute inset-0 isolate">
      {shownSprites.map(({ item, leaving, entered }) => (
        <Fading key={item.asset} leaving={leaving} fadeIn={entered}>
          {/* eslint-disable-next-line @next/next/no-img-element -- plain <img>: animated GIFs and exact pixels, no optimizer */}
          <img
            src={`/sprites/${item.asset}`}
            alt=""
            draggable={false}
            className="smooth absolute top-0 left-0 max-w-none"
            style={{
              width: item.w,
              height: item.h,
              transform: `translate(${item.x}px, ${item.y}px)`,
              transition: `transform ${MOVE_MS}ms ease-in-out, width ${MOVE_MS}ms ease-in-out, height ${MOVE_MS}ms ease-in-out`,
            }}
          />
        </Fading>
      ))}
      </div>
    </div>
  );
}

/** One wide background at its place: 874 high from the top of the frame, as wide as its Figma node. */
function Backdrop({ backdrop }: { backdrop: SceneBackdrop }) {
  const b = BACKGROUNDS[backdrop.image];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- exact file, no optimizer
    <img
      src={`/scenes/${b.file}`}
      alt=""
      draggable={false}
      className="smooth absolute top-0 left-0 max-w-none"
      style={{ width: b.w, height: b.h, transform: `translateX(${backdrop.x}px)`, transition: `transform ${MOVE_MS}ms ease-in-out` }}
    />
  );
}

/** Fades its content in once mounted (unless it was there from the start), on top of whatever is `leaving`, which fades out after it. */
function Fading({ leaving, fadeIn, children }: { leaving: boolean; fadeIn: boolean; children: React.ReactNode }) {
  const [shown, setShown] = useState(!fadeIn);
  useEffect(() => {
    if (shown) return;
    const t = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(t);
  }, [shown]);
  return (
    <div
      className="absolute inset-0"
      style={{ opacity: shown && !leaving ? 1 : 0, transition: leaving ? `opacity ${OUT_MS}ms ease-in ${OUT_DELAY_MS}ms` : `opacity ${IN_MS}ms ease-out`, zIndex: leaving ? 0 : 1 }}
    >
      {children}
    </div>
  );
}

interface Lingering<T> {
  item: T;
  /** No longer in the list: fading out, removed after GONE_MS. */
  leaving: boolean;
  /** Appeared after the first render (so it fades in). */
  entered: boolean;
}

/**
 * The given items plus, for GONE_MS, the ones that were just removed, so they
 * can fade out. Items are matched by key; a kept key takes the new item's
 * values (its position may have changed).
 */
function useLingering<T>(items: readonly T[], keyOf: (item: T) => string): Lingering<T>[] {
  const [list, setList] = useState<Lingering<T>[]>(() => items.map((item) => ({ item, leaving: false, entered: false })));
  const current = list.filter((l) => !l.leaving);
  const same = current.length === items.length && items.every((item, i) => current[i].item === item);
  let next = list;
  if (!same) {
    const keys = new Set(items.map(keyOf));
    const known = new Map(list.map((l) => [keyOf(l.item), l]));
    next = [
      // What left keeps its last look while it fades out (a returning key is taken over below instead).
      ...list.filter((l) => !keys.has(keyOf(l.item))).map((l) => ({ ...l, leaving: true })),
      ...items.map((item) => {
        const before = known.get(keyOf(item));
        // New keys fade in; a key that is still mounted keeps its state (and fades back if it was leaving).
        return { item, leaving: false, entered: before ? before.entered : true };
      }),
    ];
    setList(next);
  }
  const anyLeaving = next.some((l) => l.leaving);
  useEffect(() => {
    if (!anyLeaving) return;
    const t = setTimeout(() => setList((l) => l.filter((x) => !x.leaving)), GONE_MS);
    return () => clearTimeout(t);
  }, [anyLeaving]);
  return next;
}
