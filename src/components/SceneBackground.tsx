"use client";

import { useEffect, useState } from "react";

/**
 * Full-bleed scene art with a short cross-fade whenever the background changes.
 * Images live in /public/scenes and are 402x874 (or 2x) pixel art.
 */
export function SceneBackground({ name }: { name: string }) {
  const [current, setCurrent] = useState(name);
  const [previous, setPrevious] = useState<string | null>(null);

  // Adjust state during render when the prop changes (no effect needed).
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
    <div className="pixel bg-lavender absolute inset-0 overflow-hidden" aria-hidden>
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
      className="absolute inset-0 bg-[length:auto_100%] bg-[center_bottom] bg-no-repeat transition-opacity duration-400"
      style={{ backgroundImage: `url(/scenes/${name}.png)`, opacity: shown ? 1 : 0 }}
    />
  );
}
