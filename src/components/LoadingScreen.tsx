"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { At, Stage } from "@/components/Stage";
import { LOADING } from "@/content/layout";

/** Frames 14-1 / 14-2 (loading): logo, hero and a 10-block progress bar. */
export function LoadingScreen({ durationMs }: { durationMs: number }) {
  const { blocks } = LOADING;
  const [filled, setFilled] = useState(1);
  useEffect(() => {
    const t = setInterval(() => setFilled((f) => Math.min(blocks.count, f + 1)), durationMs / blocks.count);
    return () => clearInterval(t);
  }, [durationMs, blocks.count]);

  return (
    <Stage background="#fef4ff">
      <At {...LOADING.logo}>
        <Image src="/ui/logo.png" alt="HCI — What's your researcher type?" width={710} height={182} className="pixel h-full w-full" priority />
      </At>
      <At {...LOADING.hero}>
        <Image src="/start-hero.png" alt="" width={642} height={702} className="pixel h-full w-full" priority />
      </At>
      <At {...LOADING.text} className="font-silk text-purple text-center text-[16px] leading-[1.5] tracking-[-0.2px]">
        reviewing your researcher type...
      </At>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={blocks.count} aria-valuenow={filled}>
        {Array.from({ length: blocks.count }, (_, i) => (
          <At
            key={i}
            x={blocks.x + i * (blocks.size + blocks.gap)}
            y={blocks.y}
            w={blocks.size}
            h={blocks.h}
            style={{ background: i < filled ? "#8f5ffd" : "#e3d7fd" }}
          />
        ))}
      </div>
    </Stage>
  );
}
