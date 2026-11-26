"use client";

import { useEffect, useState } from "react";
import { FRAME } from "@/content/layout";

/**
 * A 402×874 canvas (the Figma frame size) scaled uniformly to fit the
 * viewport, so every element can use its Figma coordinates verbatim.
 *
 * `height` > 874 (the result page) switches to "fit width + vertical scroll".
 */
export function Stage({
  children,
  height = FRAME.h,
  background = "#000",
}: {
  children: React.ReactNode;
  height?: number;
  background?: string;
}) {
  const scrolls = height > FRAME.h;
  const [scale, setScale] = useState(1);

  useEffect(() => {
    function update() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const s = scrolls ? Math.min(vw / FRAME.w, 1.25) : Math.min(vw / FRAME.w, vh / FRAME.h);
      setScale(s);
    }
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, [scrolls]);

  return (
    <div
      className="flex min-h-dvh w-full justify-center"
      style={{ background, alignItems: scrolls ? "flex-start" : "center" }}
    >
      <div style={{ width: FRAME.w * scale, height: height * scale, position: "relative" }}>
        <div
          className="pixel absolute top-0 left-0 overflow-hidden select-none"
          style={{
            width: FRAME.w,
            height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            background,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/** Absolute-positioned box in frame coordinates. */
export function At({
  x,
  y,
  w,
  h,
  className = "",
  style,
  children,
  ...rest
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "style" | "className" | "children">) {
  return (
    <div
      className={`absolute ${className}`}
      style={{ left: x, top: y, width: w, height: h, ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}
