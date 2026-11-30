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
  /** Sprites with the same `who` are one character in different poses, in the same place. */
  who?: string;
}

/** A background that stays but moves (the camera follows the walk), or a sprite that moves (the plane). */
const MOVE_MS = 900;

/** How something appears (null: it is simply there) and how it leaves (stay `hold` ms, then fade over `ms`). */
interface Timing {
  enter: { delay: number; ms: number } | null;
  leave: { hold: number; ms: number };
}
/**
 * How one thing is replaced by another. Two different characters are never
 * on screen together, not even half faded (the owner found that ghosting ugly):
 *   - CUT: under the dip between chapters nobody sees the change, so nothing animates.
 *   - POSE: the same character in a new pose appears on top, quickly, and the old
 *     pose is then dropped at once. The scene never shows through and nothing lingers.
 *   - TURN: different characters take turns. The old one fades out, then the new one fades in.
 *   - A new background dissolves in over the old one (both are opaque, full-screen).
 */
const CUT: Timing = { enter: null, leave: { hold: 0, ms: 0 } };
const POSE: Timing = { enter: { delay: 0, ms: 160 }, leave: { hold: 160, ms: 0 } };
const TURN: Timing = { enter: { delay: 200, ms: 260 }, leave: { hold: 0, ms: 200 } };
const APPEAR: Timing = { enter: { delay: 0, ms: 260 }, leave: { hold: 0, ms: 200 } };
const BACKDROP: Timing = { enter: { delay: 0, ms: 320 }, leave: { hold: 320, ms: 0 } };

/**
 * The scene behind the bubbles and choices: one wide background plus the
 * character sprites, all in frame coordinates. Nothing here is clipped to the
 * 402px frame: on screens squatter than the frame the background (1240–1672px
 * wide) and sprites that reach past the frame edge simply show more of
 * themselves (see <Stage bleed>).
 *
 * Between screens: the same background at another x slides there, the same
 * sprite at another place moves there, anything else is replaced as described
 * above. `cut`: this screen arrived under the dip (`enter: "fade"`).
 */
export function Scene({ backdrop, sprites, cut = false }: { backdrop: SceneBackdrop; sprites: readonly SceneSprite[]; cut?: boolean }) {
  const backdrops = useReplacing([backdrop], (b) => b.image, () => (cut ? CUT : BACKDROP));
  const shownSprites = useReplacing(
    sprites,
    (s) => s.asset,
    (leaving, entering) => {
      if (cut) return CUT;
      if (leaving.length === 0 || entering.length === 0) return APPEAR;
      const samePerson = leaving.every((l) => l.who && entering.some((e) => e.who === l.who));
      return samePerson ? POSE : TURN;
    },
  );
  return (
    <div className="pointer-events-none absolute inset-0 isolate" aria-hidden>
      {/* Two layers, so a sprite that is leaving can never drop behind the background. */}
      <div className="absolute inset-0 isolate">
        {backdrops.map(({ item, leaving, timing }) => (
          <Fading key={item.image} leaving={leaving} timing={timing}>
            <Backdrop backdrop={item} />
          </Fading>
        ))}
      </div>
      <div className="absolute inset-0 isolate">
        {shownSprites.map(({ item, leaving, timing }) => (
          <Fading key={item.asset} leaving={leaving} timing={timing}>
            {/* eslint-disable-next-line @next/next/no-img-element -- plain <img>: animated GIFs and exact pixels, no optimizer */}
            <img
              src={`/sprites/${item.asset}`}
              alt=""
              draggable={false}
              decoding="sync"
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
      decoding="sync"
      className="smooth absolute top-0 left-0 max-w-none"
      style={{ width: b.w, height: b.h, transform: `translateX(${backdrop.x}px)`, transition: `transform ${MOVE_MS}ms ease-in-out` }}
    />
  );
}

/** Shows its content per `timing`: fading in once mounted (if it enters), and out while `leaving`. */
function Fading({ leaving, timing, children }: { leaving: boolean; timing: Timing; children: React.ReactNode }) {
  const [shown, setShown] = useState(timing.enter === null);
  useEffect(() => {
    if (shown) return;
    const t = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(t);
  }, [shown]);
  const transition = leaving
    ? `opacity ${timing.leave.ms}ms ease-in ${timing.leave.hold}ms`
    : timing.enter
      ? `opacity ${timing.enter.ms}ms ease-out ${timing.enter.delay}ms`
      : undefined;
  return (
    <div className="absolute inset-0" style={{ opacity: shown && !leaving ? 1 : 0, transition, zIndex: leaving ? 0 : 1 }}>
      {children}
    </div>
  );
}

interface Replacing<T> {
  item: T;
  /** No longer in the list: on its way out, removed once its `timing.leave` is over. */
  leaving: boolean;
  timing: Timing;
}

/**
 * The given items plus the ones that were just removed, for as long as their
 * leave takes. Items are matched by key; a kept key takes the new item's
 * values (its position may have changed). `plan` decides, for each change,
 * how the items that leave and the ones that arrive are timed.
 */
function useReplacing<T>(items: readonly T[], keyOf: (item: T) => string, plan: (leaving: T[], entering: T[]) => Timing): Replacing<T>[] {
  const [list, setList] = useState<Replacing<T>[]>(() => items.map((item) => ({ item, leaving: false, timing: CUT })));
  const current = list.filter((l) => !l.leaving);
  const same = current.length === items.length && items.every((item, i) => current[i].item === item);
  let next = list;
  if (!same) {
    const keys = new Set(items.map(keyOf));
    const known = new Map(current.map((l) => [keyOf(l.item), l]));
    const timing = plan(
      current.filter((l) => !keys.has(keyOf(l.item))).map((l) => l.item),
      items.filter((item) => !known.has(keyOf(item))),
    );
    const gone = timing.leave.hold + timing.leave.ms === 0;
    next = [
      // What left keeps its last look until its leave is over (nothing at all when that takes no time).
      ...(gone ? [] : list.filter((l) => !keys.has(keyOf(l.item))).map((l) => (l.leaving ? l : { ...l, leaving: true, timing }))),
      // A kept key keeps its element (and moves if its place changed); a new one arrives per the plan.
      ...items.map((item) => known.get(keyOf(item)) ?? { item, leaving: false, timing }).map((l, i) => ({ ...l, item: items[i] })),
    ];
    setList(next);
  }
  const longest = Math.max(0, ...next.filter((l) => l.leaving).map((l) => l.timing.leave.hold + l.timing.leave.ms));
  useEffect(() => {
    if (longest === 0) return;
    const t = setTimeout(() => setList((l) => l.filter((x) => !x.leaving)), longest + 40);
    return () => clearTimeout(t);
  }, [longest, next]);
  return next;
}
