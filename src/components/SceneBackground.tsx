"use client";

import { useEffect, useState } from "react";
import { FRAME } from "@/content/layout";


/**
 * Full-frame scene art (402×874) with a short cross-fade whenever it changes.
 * `name` is the image URL (see sceneUrl in content/variants.ts).
 *
 * Phones are rarely exactly 402:874, so the stage leaves space around the
 * frame. The art continues into it as mirror images of itself (flipped across
 * each edge), which meet the frame without a seam; use inside <Stage bleed>.
 */
export function SceneBackground({ name }: { name: string }) {
  const [current, setCurrent] = useState(name);
  const [previous, setPrevious] = useState<string | null>(null);

  if (name !== current) {
    setPrevious(current);
    setCurrent(name);
  }

  useEffect(() => {
    if (previous === null) return;
    const t = setTimeout(() => setPrevious(null), 450);
    return () => clearTimeout(t);
  }, [previous]);

  return (
    <div className="pixel pointer-events-none absolute inset-0 isolate" aria-hidden>
      {previous && <Layer name={previous} key={`prev-${previous}`} />}
      <Layer name={current} key={`cur-${current}`} fadeIn={previous !== null} />
    </div>
  );
}

/** Copies around the frame: offset in frames and whether each is mirrored. */
const TILES = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ dx, dy })));

/** The scene and its mirror images around the frame (no fade). */
export function SceneTiles({ url, edge = 0 }: { url: string; edge?: number }) {
  return (
    <>
      {TILES.map(({ dx, dy }) => {
        const centre = dx === 0 && dy === 0;
        return (
          <div
            key={`${dx},${dy}`}
            className="absolute"
            style={{
              left: centre ? -edge : dx * FRAME.w,
              top: centre ? -edge : dy * FRAME.h,
              width: centre ? FRAME.w + 2 * edge : FRAME.w,
              height: centre ? FRAME.h + 2 * edge : FRAME.h,
              backgroundImage: `url(${url})`,
              backgroundSize: "100% 100%",
              transform: centre ? undefined : `scale(${dx ? -1 : 1}, ${dy ? -1 : 1})`,
              zIndex: centre ? 1 : 0,
            }}
          />
        );
      })}
    </>
  );
}

function Layer({ name, fadeIn = false }: { name: string; fadeIn?: boolean }) {
  const [shown, setShown] = useState(!fadeIn);
  useEffect(() => {
    if (shown) return;
    const t = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(t);
  }, [shown]);
  // Some source images carry a 1–2px light fringe on one edge; drawing the
  // fill 2px larger than the frame (as Figma effectively does) hides it.
  const BLEED = 2;
  return (
    <div className="absolute inset-0 transition-opacity duration-400" style={{ opacity: shown ? 1 : 0 }}>
      <SceneTiles url={name} edge={BLEED} />
    </div>
  );
}
