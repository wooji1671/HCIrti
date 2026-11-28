"use client";

import { useEffect, useState } from "react";
import { FRAME } from "@/content/layout";


/**
 * Full-frame scene art (402×874) with a short cross-fade whenever it changes.
 * `name` is the image URL (see sceneUrl in content/variants.ts).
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
    <div className="pixel absolute inset-0 overflow-hidden" aria-hidden>
      {previous && <Layer name={previous} key={`prev-${previous}`} />}
      <Layer name={current} key={`cur-${current}`} fadeIn={previous !== null} />
    </div>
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
    <div
      className="absolute transition-opacity duration-400"
      style={{
        left: -BLEED,
        top: -BLEED,
        width: FRAME.w + 2 * BLEED,
        height: FRAME.h + 2 * BLEED,
        backgroundImage: `url(${name})`,
        backgroundSize: `${FRAME.w + 2 * BLEED}px ${FRAME.h + 2 * BLEED}px`,
        backgroundPosition: "0 0",
        opacity: shown ? 1 : 0,
      }}
    />
  );
}
