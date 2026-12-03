import { describe, expect, it } from "vitest";
import { EMPTY_CARD, LIE_SLOT, LIMITS, PROMPTS, PROMPT_SLOTS, promptSlots, promptText, promptsProgress, type CardSettings } from "./card";

/** Card settings for the tests: the given fields over an empty card. */
const settings = (patch: Partial<CardSettings>): CardSettings => ({ ...EMPTY_CARD, ...patch });
/** Three answered questions; the last slot is the lie. */
const THREE = [
  { q: "food", a: " Tteokbokki " },
  { q: "goat", a: "My advisor" },
  { q: "big-n", a: "N = 4" },
];

describe("2 truths and a lie (the question list)", () => {
  it("has the owner's 12 questions, each with a distinct, link-safe id", () => {
    expect(PROMPTS).toHaveLength(12);
    expect(new Set(PROMPTS.map((p) => p.id)).size).toBe(12);
    expect(new Set(PROMPTS.map((p) => p.text)).size).toBe(12);
    for (const p of PROMPTS) {
      expect(p.id).toMatch(/^[a-z][a-z-]*$/);
      expect(p.text).toMatch(/^[A-Z].*\?$/);
      expect(promptText(p.id)).toBe(p.text);
    }
    expect(promptText("nope")).toBeUndefined();
    expect(LIE_SLOT).toBeLessThan(PROMPT_SLOTS);
  });

  it("always has three slots, whatever was saved", () => {
    expect(promptSlots(undefined)).toEqual([{ q: "", a: "" }, { q: "", a: "" }, { q: "", a: "" }]);
    expect(promptSlots([{ q: "goat", a: "x" }])).toEqual([{ q: "goat", a: "x" }, { q: "", a: "" }, { q: "", a: "" }]);
    // an unknown question id is an empty slot; extra slots are dropped
    expect(promptSlots([{ q: "retired", a: "x" }, null, { q: "food", a: 3 }, { q: "goat", a: "y" }])).toEqual([{ q: "", a: "" }, { q: "", a: "" }, { q: "food", a: "" }]);
    expect(EMPTY_CARD.prompts).toHaveLength(PROMPT_SLOTS);
  });

  it("is all or nothing: three answered, distinct questions or none", () => {
    expect(promptsProgress(promptSlots([]))).toBe("empty");
    expect(promptsProgress(THREE)).toBe("complete");
    expect(promptsProgress([THREE[0], THREE[1], { q: "", a: "" }])).toBe("partial");
    expect(promptsProgress([THREE[0], THREE[1], { q: "big-n", a: "   " }])).toBe("partial");
    expect(promptsProgress([THREE[0], THREE[1], { q: "food", a: "again" }])).toBe("partial");
  });

  it("publishes the three answers in the question list's order with the last slot marked as the lie", () => {
    const card = toPublicCard(settings({ name: "Kim", prompts: THREE, paper: "  A Very\n Long   Title " }), "TSVX");
    expect(card.prompts).toEqual([
      { q: "goat", a: "My advisor", lie: false },
      { q: "big-n", a: "N = 4", lie: true },
      { q: "food", a: "Tteokbokki", lie: false },
    ]);
    expect(card.paper).toBe("A Very Long Title");
    // not finished: nothing is published
    expect(toPublicCard(settings({ name: "Kim", prompts: [THREE[0], THREE[1], { q: "big-n", a: "" }] }), "TSVX").prompts).toEqual([]);
    expect(toPublicCard(settings({ name: "Kim" }), "TSVX")).toMatchObject({ prompts: [], paper: "" });
  });

  it("the fullest card still fits what the server accepts (save_card: 2000 characters)", () => {
    const fill = (n: number) => '"'.repeat(n); // a quote doubles in JSON: the worst case
    const prompts = ["recruit", "material", "after-chi"].map((q) => ({ q, a: fill(LIMITS.answer) }));
    const card = toPublicCard(settings({ name: fill(LIMITS.name), affiliation: fill(LIMITS.affiliation), contact: fill(LIMITS.contact), about: fill(LIMITS.about), prompts, paper: fill(LIMITS.paper) }), "TSVX");
    expect(card.prompts).toHaveLength(3);
    // Postgres prints jsonb with a space after every ":" and ",": allow for it.
    expect(JSON.stringify(card, null, 1).length).toBeLessThan(2000);
  });
});

import { cardLink, decodeCard, encodeCard, parseCard, toPublicCard } from "./card";

describe("card links", () => {
  const card = toPublicCard(settings({ name: "  Eunchae Lee ", affiliation: " KAIST DxD Lab ", contact: "jane@university.edu", about: "Hi I’m from DxD lab — nice to meet you!! 👋" }), "TSVX");
  const full = toPublicCard(settings({ name: "Eunchae Lee", prompts: THREE, paper: "Tangible Bits — 다시 보기 👀" }), "TSVX");

  it("round-trips a card through the self-contained link, including non-ASCII", () => {
    expect(card.name).toBe("Eunchae Lee");
    const link = cardLink("https://hcirti.vercel.app", card, null);
    expect(link).toMatch(/^https:\/\/hcirti\.vercel\.app\/c#[A-Za-z0-9_-]+$/);
    expect(decodeCard(link.split("#")[1])).toEqual(card);
    expect(encodeCard(card).length).toBeLessThan(300);
  });

  it("carries 2 truths and a lie and the paper title in the link too", () => {
    expect(full.prompts).toHaveLength(3);
    expect(decodeCard(encodeCard(full))).toEqual(full);
  });

  it("uses the short server id when there is one", () => {
    expect(cardLink("https://x.app", card, "Ab3dE9xY")).toBe("https://x.app/c?id=Ab3dE9xY");
  });

  it("rejects things that are not cards", () => {
    expect(decodeCard("not-base64!!")).toBeNull();
    expect(parseCard({ name: "", type: "TSVX" })).toBeNull();
    expect(parseCard({ name: "A", type: "ABCD" })).toBeNull();
    expect(parseCard({ name: "A".repeat(500), type: "PQIN" })?.name).toHaveLength(30);
  });

  it("keeps a card's prompts only when they are three known questions with exactly one lie", () => {
    const ok = [
      { q: "food", a: "ramen", lie: false },
      { q: "goat", a: "my advisor", lie: true },
      { q: "place", a: "a ferry", lie: false },
    ];
    const read = (prompts: unknown) => parseCard({ name: "A", type: "PQIN", prompts })?.prompts;
    expect(read(ok)?.map((p) => p.q)).toEqual(["goat", "place", "food"]);
    expect(read(ok.slice(0, 2))).toEqual([]);
    expect(read(ok.map((p) => ({ ...p, lie: false })))).toEqual([]);
    expect(read(ok.map((p) => ({ ...p, lie: true })))).toEqual([]);
    expect(read([ok[0], ok[1], { q: "food", a: "twice", lie: false }])).toEqual([]);
    expect(read([ok[0], ok[1], { q: "made-up-id", a: "x", lie: false }])).toEqual([]);
    expect(read([ok[0], ok[1], { q: "place", a: " ", lie: false }])).toEqual([]);
    expect(read("goat")).toEqual([]);
    expect(read([ok[0], ok[1], { ...ok[2], a: "x".repeat(500) }])?.[1].a).toHaveLength(LIMITS.answer);
    // a card saved before the prompts existed
    expect(parseCard({ name: "A", type: "PQIN", personality: "Calm", collaboration: "Warm but frank" })).toEqual({ name: "A", affiliation: "", contact: "", about: "", prompts: [], paper: "", type: "PQIN" });
  });
});

import { hasBack } from "./card";

describe("the back of a card", () => {
  it("exists when there is something to put on it: the three answers or a paper title", () => {
    expect(hasBack(toPublicCard(settings({ name: "A" }), "TSVX"))).toBe(false);
    expect(hasBack(toPublicCard(settings({ name: "A", prompts: THREE }), "TSVX"))).toBe(true);
    expect(hasBack(toPublicCard(settings({ name: "A", paper: "Tangible Bits" }), "TSVX"))).toBe(true);
    expect(hasBack(toPublicCard(settings({ name: "A", prompts: THREE, paper: "Tangible Bits" }), "TSVX"))).toBe(true);
  });

  it("not for answers that were never finished, a blank title, or a card from before there was a back", () => {
    expect(hasBack(toPublicCard(settings({ name: "A", prompts: [THREE[0], THREE[1], { q: THREE[2].q, a: "  " }], paper: "  \n " }), "TSVX"))).toBe(false);
    const old = decodeCard(encodeCard(toPublicCard(settings({ name: "A" }), "TSVX")));
    expect(old && hasBack(old)).toBe(false);
  });
});

import { cardRefFromLink, cardRefKey, cardRefPath } from "./card";

describe("scanned card links", () => {
  it("reads short ids and self-contained links from any HCIrti host", () => {
    expect(cardRefFromLink("https://hcirti.vercel.app/c?id=74unuytA")).toEqual({ kind: "id", id: "74unuytA" });
    const card = toPublicCard(settings({ name: "Kim", about: "hi" }), "TSIX");
    const ref = cardRefFromLink(cardLink("http://localhost:3100", card, null));
    expect(ref?.kind).toBe("hash");
    expect(cardRefPath(ref!)).toMatch(/^\/c#/);
    expect(cardRefKey({ kind: "id", id: "abc_DEF1" })).toBe("id:abc_DEF1");
  });

  it("ignores QR codes that are not HCIrti cards", () => {
    expect(cardRefFromLink("https://example.com/")).toBeNull();
    expect(cardRefFromLink("https://hcirti.vercel.app/result")).toBeNull();
    expect(cardRefFromLink("https://hcirti.vercel.app/c?id=<script>")).toBeNull();
    expect(cardRefFromLink("not a url")).toBeNull();
  });
});

import { matchesSearch } from "./card";

describe("affiliation and collection search", () => {
  it("keeps the affiliation and still reads links made before it existed", () => {
    const c = toPublicCard(settings({ name: "Lee", affiliation: " KAIST DxD Lab " }), "TSVX");
    expect(c.affiliation).toBe("KAIST DxD Lab");
    expect(decodeCard(encodeCard(c))?.affiliation).toBe("KAIST DxD Lab");
    const old = btoa(JSON.stringify(["Old", "", "hi", "Calm", "Warm but frank", "PQIN"])).replace(/=+$/, "");
    expect(decodeCard(old)).toEqual({ name: "Old", affiliation: "", contact: "", about: "hi", prompts: [], paper: "", type: "PQIN" });
    // a link from before the prompts and the paper (it ends at the affiliation)
    const older = btoa(JSON.stringify(["Old", "", "hi", "Calm", "Warm but frank", "PQIN", "KAIST"])).replace(/=+$/, "");
    expect(decodeCard(older)).toMatchObject({ affiliation: "KAIST", prompts: [], paper: "" });
    // a save from before the fields existed
    expect(toPublicCard({ name: "X", contact: "", about: "", personality: [], collaboration: [] } as unknown as Parameters<typeof toPublicCard>[0], "TSIX")).toMatchObject({ affiliation: "", prompts: [], paper: "" });
  });

  it("searches name and affiliation only", () => {
    const c = { name: "Eunchae Lee", affiliation: "Seoul National Univ.", contact: "lee@snu.ac.kr", about: "robots", prompts: [], paper: "Robots at home", type: "PQIN" };
    expect(matchesSearch(c, "")).toBe(true);
    expect(matchesSearch(c, "eunchae")).toBe(true);
    expect(matchesSearch(c, "seoul national")).toBe(true);
    expect(matchesSearch(c, "SEOULNATIONAL")).toBe(true);
    expect(matchesSearch(c, "robots")).toBe(false);
    expect(matchesSearch(c, "snu.ac.kr")).toBe(false);
    expect(matchesSearch(c, "PQIN")).toBe(false);
    expect(matchesSearch({ ...c, name: "김은채" }, "은채")).toBe(true);
    expect(matchesSearch({ ...c, name: "José" }, "jose")).toBe(true);
  });
});
