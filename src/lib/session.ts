"use client";

/**
 * Whether the game was entered from the start screen in this page load.
 * It lives in memory only, so a reload forgets it: /play then sends the player
 * back to the start screen (the owner's rule for a refresh during play), where
 * START also preloads and decodes the art before the first screen shows.
 */
let entered = false;

export function markEntered(): void {
  entered = true;
}

export function hasEntered(): boolean {
  return entered;
}
