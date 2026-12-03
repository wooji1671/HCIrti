import { describe, expect, it } from "vitest";
import { STATS_REFRESH_MS, TAGLINE_MS, parseStartStats, taglines } from "./start";

const read = (stats: Parameters<typeof taglines>[0]) => taglines(stats).map((t) => t.lines.map((l) => `${"strong" in l && l.strong ? `[${l.strong}]` : ""}${l.text}`).join(" / "));

describe("the line under the start screen's logo", () => {
  it("goes round the three lines of the frames, the numbers in the brighter part", () => {
    expect(read({ players: 140, cards: 1234 })).toEqual(["One field, many lenses. / Find yours and connect!", "[140 people] at CHI’27 / have discovered their type!", "[1,234 cards] have been / exchanged at CHI’27!"]);
    expect(taglines({ players: 2, cards: 2 }).map((t) => t.id)).toEqual(["lenses", "players", "cards"]);
  });

  it("stays on the first line without numbers, and leaves out a line whose number is zero", () => {
    expect(read(null)).toEqual(["One field, many lenses. / Find yours and connect!"]);
    expect(taglines({ players: 0, cards: 0 }).map((t) => t.id)).toEqual(["lenses"]);
    expect(taglines({ players: 5, cards: 0 }).map((t) => t.id)).toEqual(["lenses", "players"]);
    expect(taglines({ players: 0, cards: 3 }).map((t) => t.id)).toEqual(["lenses", "cards"]);
  });

  it("says one person and one card", () => {
    expect(read({ players: 1, cards: 1 }).slice(1)).toEqual(["[1 person] at CHI’27 / has discovered their type!", "[1 card] has been / exchanged at CHI’27!"]);
  });

  it("changes every 4.5 seconds, and asks for the numbers once a round", () => {
    expect(TAGLINE_MS).toBe(4500);
    expect(STATS_REFRESH_MS).toBe(13500);
  });

  it("reads the server's row, and nothing that is not two counts", () => {
    expect(parseStartStats({ players: 12, cards: 30 })).toEqual({ players: 12, cards: 30 });
    expect(parseStartStats({ players: "12", cards: "30" })).toEqual({ players: 12, cards: 30 });
    for (const bad of [null, undefined, 3, {}, { players: 1 }, { players: -1, cards: 2 }, { players: "x", cards: 2 }, { players: null, cards: 2 }]) expect(parseStartStats(bad)).toBeNull();
  });
});
