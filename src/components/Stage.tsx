"use client";

import { useEffect, useRef, useState } from "react";
import { FRAME } from "@/content/layout";

/**
 * A 402×874 canvas (the Figma frame size) scaled uniformly to fit any phone,
 * so every element can use its Figma coordinates verbatim.
 *
 * The frame is "contained" in the viewport: on a phone with a different
 * aspect ratio the leftover space is filled with `background`, never cropped.
 * `window.innerHeight` (not the visual viewport) is used so the on-screen
 * keyboard does not rescale the stage while typing.
 *
 * `bleed`: children may draw outside the frame (negative coordinates), into
 * the leftover space around it, so full-screen art reaches the phone's edges
 * instead of leaving bars (see SceneBackground). The viewport still clips.
 */
export function Stage({
  children,
  background = "#000",
  height = FRAME.h,
  bleed = false,
}: {
  children: React.ReactNode;
  background?: string;
  /** Let the frame's content spill into the space around it (single-screen stages only). */
  bleed?: boolean;
  /** Taller than the frame (the result page): same scale as the play screens, page scrolls.
   *  "auto" measures the content (forms whose height depends on the data). */
  height?: number | "auto";
}) {
  const [scale, setScale] = useState(1);
  const [measured, setMeasured] = useState<number>(FRAME.h);
  const inner = useRef<HTMLDivElement>(null);
  const frameH = height === "auto" ? measured : height;
  const scrolls = frameH > FRAME.h;

  useEffect(() => {
    if (height !== "auto" || !inner.current) return;
    const el = inner.current;
    const ro = new ResizeObserver(() => setMeasured(el.scrollHeight));
    ro.observe(el);
    setMeasured(el.scrollHeight);
    return () => ro.disconnect();
  }, [height]);

  useEffect(() => {
    function update() {
      setScale(Math.min(window.innerWidth / FRAME.w, window.innerHeight / FRAME.h));
    }
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return (
    <div
      className={`flex w-full justify-center ${scrolls ? "min-h-dvh items-start overflow-y-auto" : "h-dvh items-center overflow-hidden"}`}
      style={{ background }}
    >
      <div style={{ width: FRAME.w * scale, height: frameH * scale, position: "relative" }}>
        <div
          ref={inner}
          className={`pixel absolute top-0 left-0 select-none ${height === "auto" || bleed ? "" : "overflow-hidden"}`}
          style={{
            width: FRAME.w,
            height: height === "auto" ? undefined : height,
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
    <div className={`absolute ${className}`} style={{ left: x, top: y, width: w, height: h, ...style }} {...rest}>
      {children}
    </div>
  );
}
