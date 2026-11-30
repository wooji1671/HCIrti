/**
 * Background music, one loop per part of the game. The files under
 * /public/audio are the owner's three tracks brought to the same loudness
 * (−24.5 LUFS integrated; they came at −16.3, −10.7 and −17.6) and encoded as
 * 128 kbps MP3, which every phone browser plays — see scripts/assets/build-audio.sh.
 */
export const TRACKS = {
  /** "Pixel adventures": the start screen. */
  start: "/audio/start.mp3",
  /** "The Adventure Begins (8-bit remix)": while the story is played, loading included. */
  play: "/audio/play.mp3",
  /** "8bit Bossa": the result and everything after it (explanation, card pages, collection). */
  result: "/audio/result.mp3",
} as const;
export type TrackName = keyof typeof TRACKS;

/** Which track a page plays. */
export function trackFor(pathname: string): TrackName {
  if (pathname === "/") return "start";
  if (pathname === "/play" || pathname.startsWith("/play/")) return "play";
  return "result";
}
