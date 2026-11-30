"use client";

import { useEffect, useRef, useState } from "react";
import { MuteButton } from "@/components/Music";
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
 * `bleed` (the play screens): the frame fills the screen's height and is not
 * clipped, so art drawn wider than the frame (the scene backgrounds are 1240–
 * 1672px wide, see <Scene>) continues into the space beside it on phones that
 * are squatter than 402:874, and the viewport cuts it off (wider windows show
 * BLEED_MAX_W of it at most). Element positions never change with the screen
 * size. See `bleedScale`.
 */
export function Stage({
  children,
  background = "#000",
  height = FRAME.h,
  bleed = false,
  compactMute = false,
}: {
  /** The sound button as a smaller chip in the very corner (pages whose first line is as wide as the frame). */
  compactMute?: boolean;
  children: React.ReactNode;
  background?: string;
  /** Fit the screen's height and let content wider than the frame show beside it. */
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
      setScale(bleed ? bleedScale(window.innerWidth, window.innerHeight) : Math.min(window.innerWidth / FRAME.w, window.innerHeight / FRAME.h));
    }
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [bleed]);

  return (
    <div
      className={`flex w-full justify-center ${scrolls ? "min-h-dvh items-start overflow-y-auto" : "h-dvh items-center overflow-hidden"}`}
      style={{ background }}
    >
      <Clip on={bleed} width={BLEED_MAX_W * scale}>
      <div className="shrink-0" style={{ width: FRAME.w * scale, height: frameH * scale, position: "relative" }}>
        <div
          ref={inner}
          className={`pixel absolute top-0 left-0 select-none ${height === "auto" || bleed ? "" : "overflow-hidden"}`}
          style={{
            width: FRAME.w,
            height: height === "auto" ? undefined : height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            background: bleed ? undefined : background,
          }}
        >
          {children}
          <MuteButton compact={compactMute} />
        </div>
      </div>
      </Clip>
    </div>
  );
}

/**
 * How much of a bleeding stage is shown at most, in frame px: the 402 frame
 * plus 69 beside it on each side. Phones never reach it (the squattest
 * browser-with-bars shape is about 530 wide at this scale); on tablets and
 * desktops it keeps the game a phone-shaped column instead of laying the whole
 * 1240–1672px background across the window.
 */
export const BLEED_MAX_W = 540;

/** The window onto a bleeding stage: full height, at most `width` wide, centred. */
function Clip({ on, width, children }: { on: boolean; width: number; children: React.ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <div className="flex h-full max-w-full shrink-0 items-center justify-center overflow-hidden" style={{ width }}>
      {children}
    </div>
  );
}

/** On screens narrower than the frame (taller than 402:874), at most this much of the frame is cut off at each side. */
export const BLEED_MAX_CROP = 16;

/**
 * Scale of a bleeding stage: the frame is as tall as the screen. On a screen
 * squatter than the frame that leaves room at the sides, which the scene art
 * fills. On a taller, narrower screen the frame's side margins (nothing
 * sits in its outer 26px) are cut by up to BLEED_MAX_CROP; beyond that the
 * frame shrinks to keep the rest, leaving bars above and below.
 */
export function bleedScale(vw: number, vh: number): number {
  return Math.min(vh / FRAME.h, vw / (FRAME.w - 2 * BLEED_MAX_CROP));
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
