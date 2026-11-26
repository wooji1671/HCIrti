"use client";

import { useEffect, useState } from "react";
import { FRAME } from "@/content/layout";

/**
 * Figma places these fills 50px higher than the frame ("scene_0N_up50px"):
 * the image is scaled to 924px tall and cropped at the top.
 */
const UP50 = new Set(["lab_walk", "lab_colleague", "lab_juniors"]);

/**
 * Full-frame scene art (402×874) with a short cross-fade whenever it changes.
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
  return (
    <div
      className="absolute inset-0 transition-opacity duration-400"
      style={{
        backgroundImage: `url(/scenes/${name}.png)`,
        backgroundSize: UP50.has(name) ? `auto ${FRAME.h + 50}px` : `${FRAME.w}px ${FRAME.h}px`,
        backgroundPosition: UP50.has(name) ? "center -50px" : "0 0",
        opacity: shown ? 1 : 0,
      }}
    />
  );
}
