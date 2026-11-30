"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { TRACKS, trackFor, type TrackName } from "@/content/music";
import { useGame, useHydrated } from "@/store/game";
import { MUTE, MUTE_COMPACT } from "@/content/layout";

/** Fading the old track out before the next one starts (browsers that cannot set the volume, like iPhone Safari, just switch). */
const FADE_OUT_MS = 350;

/**
 * The one music player of the app (<Music> is mounted once, in the root
 * layout). It lives outside React so that the mute button can start and stop
 * the sound inside its own tap, which is what phone browsers require.
 */
const player = {
  el: null as HTMLAudioElement | null,
  /** The track the element is set to. */
  current: null as TrackName | null,
  /** The track the page wants. */
  wanted: "start" as TrackName,
  /** A tap has let the element play. */
  unlocked: false,
  fade: undefined as number | undefined,
};

function tryPlay() {
  const { el } = player;
  if (!el || document.hidden || useGame.getState().muted) return;
  void el.play().then(
    () => {
      player.unlocked = true;
    },
    () => {
      // Not allowed yet (no tap so far): the next tap tries again.
    },
  );
}

function setTrack(name: TrackName) {
  const { el } = player;
  if (!el) return;
  player.current = name;
  el.src = TRACKS[name];
  el.currentTime = 0;
  el.volume = 1;
  tryPlay();
}

/** Turn the music off or on. Call it from the tap itself. */
export function setMuted(muted: boolean) {
  useGame.getState().setMuted(muted);
  const { el } = player;
  if (!el) return;
  if (muted) el.pause();
  else if (player.current !== player.wanted) setTrack(player.wanted);
  else tryPlay();
}

/**
 * Background music for the whole app: the track follows the page
 * (content/music.ts) and loops.
 *
 * Browsers only let sound start from a tap or key press, so the music begins
 * with the player's first touch of the page. One <audio> element is used for
 * all three tracks: once a tap has started it, it may be given another track
 * and played again without a new tap (iPhone Safari requires that). The music
 * pauses while the page is hidden (another tab, the phone locked) and resumes
 * when it shows again; the mute button (<MuteButton>) turns it off for good.
 * The volume is in the files (scripts/assets/build-audio.sh), not set here:
 * iPhone Safari ignores `audio.volume`.
 */
export function Music() {
  const pathname = usePathname();
  const want = trackFor(pathname ?? "/");

  useEffect(() => {
    const el = new Audio();
    el.loop = true;
    el.preload = "auto";
    player.el = el;
    // For the test scripts (scripts/e2e/music.cjs): the element is not in the document.
    (window as unknown as { __hcirtiMusic?: HTMLAudioElement }).__hcirtiMusic = el;

    let warmed = false;
    // The first tap or key starts the music; later ones only matter if it is not playing yet.
    const onGesture = () => {
      if (useGame.getState().muted) return;
      if (player.current !== player.wanted) setTrack(player.wanted);
      else if (el.paused) tryPlay();
      if (!warmed) {
        warmed = true;
        // Fetch the other tracks into the cache, so the change of scene does not wait for a download.
        for (const url of Object.values(TRACKS)) if (url !== TRACKS[player.wanted]) void fetch(url).catch(() => {});
      }
    };
    const onVisibility = () => {
      if (document.hidden) el.pause();
      else if (player.unlocked) tryPlay();
    };
    const gestures = ["pointerup", "touchend", "click", "keydown"] as const;
    for (const g of gestures) window.addEventListener(g, onGesture, { capture: true, passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      for (const g of gestures) window.removeEventListener(g, onGesture, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(player.fade);
      el.pause();
      el.removeAttribute("src");
      player.el = null;
      player.current = null;
      player.unlocked = false;
    };
  }, []);

  // The page changed to another part of the game: fade the old track out, start the new one.
  useEffect(() => {
    player.wanted = want;
    const { el } = player;
    if (!el || !player.unlocked || player.current === want) return;
    window.clearInterval(player.fade);
    const from = el.volume;
    const started = performance.now();
    player.fade = window.setInterval(() => {
      const t = (performance.now() - started) / FADE_OUT_MS;
      if (t < 1 && !el.paused) {
        el.volume = Math.max(0, from * (1 - t));
        return;
      }
      window.clearInterval(player.fade);
      setTrack(player.wanted);
    }, 30);
    return () => window.clearInterval(player.fade);
  }, [want]);

  return null;
}

/**
 * The small sound on / off button at the top right of every stage (the
 * counter chip's mirror: same pale chip, same purple). Pixel speaker with
 * sound waves, or with a cross when the music is off.
 */
export function MuteButton({ compact = false }: { compact?: boolean }) {
  const box = compact ? MUTE_COMPACT : MUTE;
  const top = Math.max(0, box.y - 6);
  const hydrated = useHydrated();
  const muted = useGame((s) => s.muted) && hydrated;
  return (
    <button
      type="button"
      // A switch, not a pressed button: `button[aria-pressed]` is how the choices are found (tests included).
      role="switch"
      aria-checked={!muted}
      aria-label="Music"
      onClick={() => setMuted(!muted)}
      className="absolute z-20 flex cursor-pointer items-start justify-center active:translate-y-[1px]"
      // The tap target reaches 6px around the chip (not past the top of the frame).
      style={{ left: box.x - 6, top: top, width: box.size + 12, height: box.y - top + box.size + 6, paddingTop: box.y - top }}
    >
      <span className="flex items-center justify-center" style={{ width: box.size, height: box.size, background: MUTE.background }}>
        <svg width={compact ? 16 : 20} height={compact ? 16 : 20} viewBox="0 0 16 16" shapeRendering="crispEdges" fill={MUTE.color} aria-hidden>
          {/* speaker */}
          <rect x="1" y="6" width="3" height="4" />
          <rect x="4" y="5" width="1" height="6" />
          <rect x="5" y="4" width="1" height="8" />
          <rect x="6" y="3" width="1" height="10" />
          {muted ? (
            <>
              {/* cross */}
              <rect x="9" y="5" width="1" height="1" />
              <rect x="10" y="6" width="1" height="1" />
              <rect x="11" y="7" width="2" height="2" />
              <rect x="13" y="9" width="1" height="1" />
              <rect x="14" y="10" width="1" height="1" />
              <rect x="14" y="5" width="1" height="1" />
              <rect x="13" y="6" width="1" height="1" />
              <rect x="10" y="9" width="1" height="1" />
              <rect x="9" y="10" width="1" height="1" />
            </>
          ) : (
            <>
              {/* two waves */}
              <rect x="9" y="6" width="1" height="4" />
              <rect x="11" y="4" width="1" height="1" />
              <rect x="12" y="5" width="1" height="6" />
              <rect x="11" y="11" width="1" height="1" />
            </>
          )}
        </svg>
      </span>
    </button>
  );
}
