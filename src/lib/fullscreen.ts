"use client";

/**
 * Full-screen play on phones. The game is drawn for a 402×874 phone screen
 * (the Figma frame). In a browser tab the address and tool bars take part of
 * the height, so the stage shrinks and leaves bars at the sides; in full
 * screen the viewport is the whole phone and the frame fills it.
 *
 * - Android (Chrome, Samsung Internet, Firefox): the Fullscreen API, entered
 *   from a tap (browsers only allow it inside a user gesture).
 * - iPhone Safari does not let web pages go full screen (only video). There the
 *   game fills the screen when opened from the home screen ("Add to Home
 *   Screen"), which runs it standalone (see app/manifest.ts, appleWebApp).
 * - Desktop and tablets: nothing changes.
 */

type FullscreenDoc = Document & { webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean };
type FullscreenEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

/** A phone: touch first and a small screen (in CSS px, either orientation). */
export function isPhone(): boolean {
  if (typeof window === "undefined") return false;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  return coarse && Math.min(window.screen.width, window.screen.height) < 600;
}

/** Opened from the home screen (already full screen, no browser bars). */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone), (display-mode: fullscreen)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function isFullscreen(): boolean {
  const d = document as FullscreenDoc;
  return Boolean(d.fullscreenElement ?? d.webkitFullscreenElement);
}

/** Whether this browser can put the page in full screen (false on iPhone Safari). */
export function canFullscreen(): boolean {
  const d = document as FullscreenDoc;
  return Boolean(d.fullscreenEnabled ?? d.webkitFullscreenEnabled);
}

/**
 * Enter full screen on a phone. Call it synchronously inside a tap handler.
 * A no-op on desktop, when already full screen or standalone, or where the
 * browser does not allow it; never throws.
 */
export function enterFullscreenOnPhone(): void {
  if (!isPhone() || isStandalone() || !canFullscreen() || isFullscreen()) return;
  const el = document.documentElement as FullscreenEl;
  try {
    const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen?.();
    void Promise.resolve(p).catch(() => {});
  } catch {
    // Refused (e.g. not in a gesture): the game still works in the tab.
  }
}
