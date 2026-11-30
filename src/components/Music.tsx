"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { TRACKS, trackFor, type TrackName } from "@/content/music";

/** Fading the old track out before the next one starts (browsers that cannot set the volume, like iPhone Safari, just switch). */
const FADE_OUT_MS = 350;

/**
 * Background music for the whole app (mounted once, in the root layout): the
 * track follows the page (content/music.ts) and loops.
 *
 * Browsers only let sound start from a tap or key press, so the music begins
 * with the player's first touch of the page. One <audio> element is used for
 * all three tracks: once a tap has started it, it may be given another track
 * and played again without a new tap (iPhone Safari requires that). The music
 * pauses while the page is hidden (another tab, the phone locked) and resumes
 * when it shows again.
 */
export function Music() {
  const pathname = usePathname();
  const want = trackFor(pathname ?? "/");
  const audio = useRef<HTMLAudioElement | null>(null);
  /** The track the element is set to. */
  const current = useRef<TrackName | null>(null);
  /** The track the page wants (read by handlers that outlive a render). */
  const wanted = useRef<TrackName>(want);
  /** A tap has let the element play. */
  const unlocked = useRef(false);
  const fade = useRef<number | undefined>(undefined);
  /** Sets the element to a track and plays it (made by the effect that owns the element). */
  const switchTo = useRef<(name: TrackName) => void>(() => {});

  useEffect(() => {
    const el = new Audio();
    el.loop = true;
    el.preload = "auto";
    audio.current = el;
    // For the test scripts (scripts/e2e/music.cjs): the element is not in the document.
    (window as unknown as { __hcirtiMusic?: HTMLAudioElement }).__hcirtiMusic = el;

    const play = () => {
      if (document.hidden) return;
      void el.play().then(
        () => {
          unlocked.current = true;
        },
        () => {
          // Not allowed yet (no tap so far): the next tap tries again.
        },
      );
    };
    const set = (name: TrackName) => {
      current.current = name;
      el.src = TRACKS[name];
      el.currentTime = 0;
      el.volume = 1;
      play();
    };
    // The first tap or key starts the music; later ones only matter if it is not playing yet.
    const onGesture = () => {
      if (current.current !== wanted.current) set(wanted.current);
      else if (el.paused) play();
      if (!warmed) {
        warmed = true;
        // Fetch the other tracks into the cache, so the change of scene does not wait for a download.
        for (const url of Object.values(TRACKS)) if (url !== TRACKS[wanted.current]) void fetch(url).catch(() => {});
      }
    };
    let warmed = false;
    const onVisibility = () => {
      if (document.hidden) el.pause();
      else if (unlocked.current) play();
    };
    const gestures = ["pointerup", "touchend", "click", "keydown"] as const;
    for (const g of gestures) window.addEventListener(g, onGesture, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    switchTo.current = set;
    return () => {
      for (const g of gestures) window.removeEventListener(g, onGesture, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(fade.current);
      el.pause();
      el.removeAttribute("src");
      audio.current = null;
    };
  }, []);

  // The page changed to another part of the game: fade the old track out, start the new one.
  useEffect(() => {
    wanted.current = want;
    const el = audio.current;
    if (!el || !unlocked.current || current.current === want) return;
    window.clearInterval(fade.current);
    const from = el.volume;
    const started = performance.now();
    fade.current = window.setInterval(() => {
      const t = (performance.now() - started) / FADE_OUT_MS;
      if (t < 1) {
        el.volume = Math.max(0, from * (1 - t));
        return;
      }
      window.clearInterval(fade.current);
      switchTo.current(wanted.current);
    }, 30);
    return () => window.clearInterval(fade.current);
  }, [want]);

  return null;
}
