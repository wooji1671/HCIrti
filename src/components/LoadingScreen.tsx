"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const BLOCKS = 10;

/** Figma 12-1 / 12-2 (loading): logo, hero and a 10-block progress bar. */
export function LoadingScreen({ durationMs }: { durationMs: number }) {
  const [filled, setFilled] = useState(1);
  useEffect(() => {
    const step = durationMs / BLOCKS;
    const t = setInterval(() => setFilled((f) => Math.min(BLOCKS, f + 1)), step);
    return () => clearInterval(t);
  }, [durationMs]);

  return (
    <div className="bg-lavender flex min-h-dvh flex-1 flex-col items-center justify-center gap-10 px-6">
      <Logo />
      <Image src="/start-hero.png" alt="" width={129} height={213} className="pixel h-44 w-auto" priority />
      <div className="w-full max-w-xs">
        <p className="font-pixel text-purple-dark text-center text-[9px] uppercase">
          reviewing your researcher type...
        </p>
        <div className="mt-4 flex justify-center gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={BLOCKS} aria-valuenow={filled}>
          {Array.from({ length: BLOCKS }, (_, i) => (
            <span key={i} className={`h-5 w-5 ${i < filled ? "bg-purple" : "bg-lavender-deep"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** "HCI" + "What's your researcher type?" chips, as on the start and loading screens. */
export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <span className="font-pixel bg-purple rounded-sm px-3 py-2 text-2xl text-white">HCI</span>
      <span className="font-pixel rounded-sm bg-[#5fd3c8] px-3 py-2 text-[10px] leading-[1.6] text-white">
        What&apos;s your
        <br />
        researcher type?
      </span>
    </div>
  );
}
