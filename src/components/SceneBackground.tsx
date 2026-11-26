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
export function SceneBackground({ name, loop }: { name: string; loop?: { frames: number; fps: number } }) {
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
      <Layer name={current} key={`cur-${current}`} fadeIn={previous !== null} loop={loop} />
    </div>
  );
}

function Layer({
  name,
  fadeIn = false,
  loop,
}: {
  name: string;
  fadeIn?: boolean;
  loop?: { frames: number; fps: number };
}) {
  const [shown, setShown] = useState(!fadeIn);
  useEffect(() => {
    if (shown) return;
    const t = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(t);
  }, [shown]);
  if (loop) {
    // Sprite strip: `frames` stage-sized frames side by side, stepped through.
    return (
      <div
        className="absolute inset-0 transition-opacity duration-400"
        style={{
          backgroundImage: `url(/scenes/${name}.png)`,
          backgroundSize: `${FRAME.w * loop.frames}px ${FRAME.h}px`,
          backgroundRepeat: "repeat-x",
          animation: `sprite-loop ${loop.frames / loop.fps}s steps(${loop.frames}) infinite`,
          "--strip-w": `${FRAME.w * loop.frames}px`,
          opacity: shown ? 1 : 0,
        } as React.CSSProperties}
      />
    );
  }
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
