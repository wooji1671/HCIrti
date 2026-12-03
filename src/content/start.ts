/**
 * The line under the start screen's logo (Figma frames 시작화면-1, -2, -3): one
 * of three, the next every TAGLINE_MS. The second and the third carry a number
 * that is counted on the server as the screen is shown (`get_start_stats`):
 * the players who have seen their result, and the cards kept in all the
 * collections together. Word for word from the frames, which show "0 people"
 * and "0 cards".
 */

/** How long each line stays. */
export const TAGLINE_MS = 4500;
/** The numbers are asked for again this often while the screen is open: once a round of the three lines. */
export const STATS_REFRESH_MS = 3 * TAGLINE_MS;

export interface StartStats {
  /** Players who have a result. */
  players: number;
  /** Cards in players' collections, all of them together. */
  cards: number;
}

export interface Tagline {
  id: "lenses" | "players" | "cards";
  /** Two lines, as the frames break them; `strong` is the part in the brighter purple (the number and its noun). */
  lines: readonly [{ strong?: string; text: string }, { text: string }];
}

const LENSES: Tagline = { id: "lenses", lines: [{ text: "One field, many lenses." }, { text: "Find yours and connect!" }] };

const count = (n: number) => n.toLocaleString("en-US");

/**
 * The lines to go round, in the frames' order. A line with a number is only
 * there when the number is known and not zero: without a server, before
 * anybody has played or exchanged a card, the first line stays.
 */
export function taglines(stats: StartStats | null): Tagline[] {
  const list = [LENSES];
  if (!stats) return list;
  const { players, cards } = stats;
  if (players > 0) {
    list.push({ id: "players", lines: [{ strong: `${count(players)} ${players === 1 ? "person" : "people"}`, text: " at CHI’27" }, { text: `${players === 1 ? "has" : "have"} discovered their type!` }] });
  }
  if (cards > 0) {
    list.push({ id: "cards", lines: [{ strong: `${count(cards)} ${cards === 1 ? "card" : "cards"}`, text: cards === 1 ? " has been" : " have been" }, { text: "exchanged at CHI’27!" }] });
  }
  return list;
}

/** The server's answer as numbers, or null when it is not one. */
export function parseStartStats(row: unknown): StartStats | null {
  if (!row || typeof row !== "object") return null;
  const n = (v: unknown) => (typeof v === "number" || typeof v === "string" ? Number(v) : NaN);
  const players = n((row as { players?: unknown }).players);
  const cards = n((row as { cards?: unknown }).cards);
  if (!Number.isFinite(players) || !Number.isFinite(cards) || players < 0 || cards < 0) return null;
  return { players: Math.floor(players), cards: Math.floor(cards) };
}
