import { describe, expect, it } from "vitest";
import { EMPTY_CARD, ICEBREAKER_PROMPTS, LIMITS, PROMPT_LISTS, PROMPT_SLOTS, RESEARCH_PROMPTS, RETIRED_PROMPTS, SLOT_KINDS, promptKind, promptSlots, promptText, promptsProgress, type CardSettings } from "./card";

/** Card settings for the tests: the given fields over an empty card. */
const settings = (patch: Partial<CardSettings>): CardSettings => ({ ...EMPTY_CARD, ...patch });
const NONE = { q: "", a: "" };
/** A card's two answers: a research question and one from "beyond conference". */
const TWO = [
  { q: "stuck", a: " Tteokbokki, then a walk " },
  { q: "buddy", a: "builds tofu synths" },
];
/** The same from the first lists, whose questions are not offered any more. */
const OLD = [
  { q: "food", a: "Tteokbokki" },
  { q: "together", a: "build a tofu synth" },
];

describe("the card's questions", () => {
  it("has the owner's 7 research questions and 5 from beyond conference, each with a distinct, link-safe id", () => {
    expect(RESEARCH_PROMPTS).toHaveLength(7);
    expect(ICEBREAKER_PROMPTS).toHaveLength(5);
    const all = [...RESEARCH_PROMPTS, ...ICEBREAKER_PROMPTS];
    expect(new Set(all.map((p) => p.id)).size).toBe(12);
    expect(new Set(all.map((p) => p.text)).size).toBe(12);
    for (const p of all) {
      expect(p.id).toMatch(/^[a-z][a-z-]*$/);
      expect(promptText(p.id)).toBe(p.text);
    }
    // research questions are questions, the others sentences to finish
    for (const p of RESEARCH_PROMPTS) expect(p.text, p.id).toMatch(/^[A-Z].*\?$/);
    for (const p of ICEBREAKER_PROMPTS) expect(p.text, p.id).toMatch(/^[A-Z].*[a-z]…$/);
    expect(RESEARCH_PROMPTS.every((p) => promptKind(p.id) === "research")).toBe(true);
    expect(ICEBREAKER_PROMPTS.every((p) => promptKind(p.id) === "icebreaker")).toBe(true);
    expect(promptText("nope")).toBeUndefined();
    expect(promptKind("nope")).toBeUndefined();
    // ids that cards are made with must stay
    expect(RESEARCH_PROMPTS.map((p) => p.id)).toEqual(["favorite", "rejected", "desperate", "session", "stuck", "after-chi", "major"]);
    // the seventh, added by the owner later the same day
    expect(promptText("major")).toBe("What did you major in before getting into HCI?");
    expect(ICEBREAKER_PROMPTS.map((p) => p.id)).toEqual(["geek", "pittsburgh", "teach-me", "buddy", "app"]);
  });

  it("still reads the questions of the first lists, which are not offered any more", () => {
    expect(RETIRED_PROMPTS.map((p) => p.id)).toEqual(["goat", "fav-paper", "longest", "recruit", "big-n", "place", "material", "title", "food", "method", "pleasures", "together", "this-year", "get-along", "risk"]);
    const offered = new Set(PROMPT_LISTS.flatMap((l) => l.prompts.map((p) => p.id)));
    for (const p of RETIRED_PROMPTS) {
      expect(offered.has(p.id), p.id).toBe(false);
      expect(promptText(p.id)).toBe(p.text);
      expect(promptKind(p.id)).toBe(p.kind);
    }
    // the other five of the first twenty were reworded and kept their ids
    for (const id of ["session", "after-chi", "geek", "pittsburgh", "teach-me"]) expect(offered.has(id), id).toBe(true);
  });

  it("has two slots: a research question and one from beyond conference", () => {
    expect(SLOT_KINDS).toEqual([["research"], ["icebreaker"]]);
    expect(PROMPT_SLOTS).toBe(2);
    expect(PROMPT_LISTS.map((l) => [l.kind, l.label, l.prompts.length])).toEqual([
      ["research", "HCI research", 7],
      ["icebreaker", "beyond conference", 5],
    ]);
    expect(EMPTY_CARD.prompts).toHaveLength(PROMPT_SLOTS);
  });

  it("always has two slots, each empty or holding a question of its list", () => {
    expect(promptSlots(undefined)).toEqual([NONE, NONE]);
    expect(promptSlots([{ q: "stuck", a: "x" }])).toEqual([{ q: "stuck", a: "x" }, NONE]);
    expect(promptSlots(TWO)).toEqual(TWO);
    // a question of the first lists stays where it was answered
    expect(promptSlots(OLD)).toEqual(OLD);
    // a question in the other list's slot, an unknown id and an answer that is not text are not kept
    expect(promptSlots([{ q: "buddy", a: "x" }, { q: "stuck", a: "x" }])).toEqual([NONE, NONE]);
    expect(promptSlots([{ q: "never-was", a: "x" }, { q: "app", a: 3 }])).toEqual([NONE, { q: "app", a: "" }]);
    expect(promptSlots([TWO[0], { q: "app", a: "x".repeat(500) }])[1].a).toHaveLength(LIMITS.answer);
  });

  it("reads an older save: a third answer is left out, and so are the second truth and the lie of 2 truths and a lie", () => {
    expect(promptSlots([...OLD, { q: "big-n", a: "N = 4" }])).toEqual(OLD);
    expect(promptSlots([...TWO, { q: "app", a: "one more" }])).toEqual(TWO);
    const lie = [
      { q: "food", a: "Tteokbokki" },
      { q: "goat", a: "My advisor" },
      { q: "big-n", a: "N = 40,000 (made up)" },
    ];
    expect(promptSlots(lie)).toEqual([lie[0], NONE]);
    expect(promptsProgress(lie)).toBe("partial");
    // normalising twice changes nothing
    expect(promptSlots(promptSlots(lie))).toEqual(promptSlots(lie));
  });

  it("needs both questions answered", () => {
    expect(promptsProgress(promptSlots([]))).toBe("empty");
    expect(promptsProgress(TWO)).toBe("complete");
    expect(promptsProgress(OLD)).toBe("complete");
    expect(promptsProgress([TWO[0], NONE])).toBe("partial");
    expect(promptsProgress([NONE, TWO[1]])).toBe("partial");
    expect(promptsProgress([TWO[0], { q: "buddy", a: "   " }])).toBe("partial");
  });

  it("publishes the answers in the order of the screen, trimmed", () => {
    const card = toPublicCard(settings({ name: "Kim", prompts: TWO, paper: "  A Very\n Long   Title " }), "TSVX");
    expect(card.prompts).toEqual([
      { q: "stuck", a: "Tteokbokki, then a walk" },
      { q: "buddy", a: "builds tofu synths" },
    ]);
    expect(card.paper).toBe("A Very Long Title");
    // not finished: nothing is published
    expect(toPublicCard(settings({ name: "Kim", prompts: [TWO[0], { q: "buddy", a: "" }] }), "TSVX").prompts).toEqual([]);
    expect(toPublicCard(settings({ name: "Kim", prompts: [TWO[0], NONE] }), "TSVX").prompts).toEqual([]);
    expect(toPublicCard(settings({ name: "Kim" }), "TSVX")).toMatchObject({ prompts: [], paper: "" });
  });

  it("the fullest card still fits what the server accepts (save_card: 2000 characters)", () => {
    const fill = (n: number) => '"'.repeat(n); // a quote doubles in JSON: the worst case
    const prompts = ["desperate", "pittsburgh"].map((q) => ({ q, a: fill(LIMITS.answer) }));
    const card = toPublicCard(settings({ name: fill(LIMITS.name), affiliation: fill(LIMITS.affiliation), contact: fill(LIMITS.contact), about: fill(LIMITS.about), prompts, paper: fill(LIMITS.paper) }), "TSVX");
    expect(card.prompts).toHaveLength(2);
    // Postgres prints jsonb with a space after every ":" and ",": allow for it.
    expect(JSON.stringify(card, null, 1).length).toBeLessThan(2000);
  });
});

import { englishOnly } from "./card";

describe("typing in English", () => {
  it("keeps letters, digits, spaces and punctuation", () => {
    const text = "Why do 9/10 HCI studies (still!) use N<20? It's \"fine\" - #sigh @chi & co: 50% ~ [x] {y} a+b=c; a_b|c\\d ^ $1 `ok`, *really*.";
    expect(englishOnly(text)).toBe(text);
  });
  it("keeps what a phone's keyboard turns typed punctuation into", () => {
    expect(englishOnly("I’m ‘sure’ “this” works – or not — maybe…")).toBe("I’m ‘sure’ “this” works – or not — maybe…");
    expect(englishOnly("no\u00A0break")).toBe("no break");
  });
  it("drops other alphabets, accents and emoji, and nothing else", () => {
    expect(englishOnly("안녕 hello 世界 world")).toBe(" hello  world");
    expect(englishOnly("ㅎㅏㄴ")).toBe("");
    expect(englishOnly("café naïve 😀 ok")).toBe("caf nave  ok");
    expect(englishOnly("tab\there\nline")).toBe("tabhereline");
  });
});

import { cardLink, decodeCard, encodeCard, parseCard, toPublicCard } from "./card";

describe("card links", () => {
  const card = toPublicCard(settings({ name: "  Eunchae Lee ", affiliation: " KAIST DxD Lab ", contact: "jane@university.edu", about: "Hi I’m from DxD lab — nice to meet you!! 👋" }), "TSVX");
  const full = toPublicCard(settings({ name: "Eunchae Lee", prompts: TWO, paper: "Tangible Bits — 다시 보기 👀" }), "TSVX");

  it("round-trips a card through the self-contained link, including non-ASCII", () => {
    expect(card.name).toBe("Eunchae Lee");
    const link = cardLink("https://hcirti.vercel.app", card, null);
    expect(link).toMatch(/^https:\/\/hcirti\.vercel\.app\/c#[A-Za-z0-9_-]+$/);
    expect(decodeCard(link.split("#")[1])).toEqual(card);
    expect(encodeCard(card).length).toBeLessThan(300);
  });

  it("carries the answers and the paper title in the link too", () => {
    expect(full.prompts).toHaveLength(2);
    expect(decodeCard(encodeCard(full))).toEqual(full);
    const old = toPublicCard(settings({ name: "Eunchae Lee", prompts: OLD }), "TSVX");
    expect(old.prompts).toHaveLength(2);
    expect(decodeCard(encodeCard(old))).toEqual(old);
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

  it("keeps the known, distinct, answered questions of a card, two at most", () => {
    const ok = [
      { q: "stuck", a: "ramen" },
      { q: "buddy", a: "likes ferries" },
    ];
    const read = (prompts: unknown) => parseCard({ name: "A", type: "PQIN", prompts })?.prompts;
    // in the order given: the order of the owner's screen
    expect(read(ok)).toEqual(ok);
    expect(read([ok[0], { q: "stuck", a: "twice" }, ok[1]])).toEqual(ok);
    expect(read([ok[0], { q: "made-up-id", a: "x" }, ok[1], null, "text"])).toEqual(ok);
    expect(read([ok[0], { q: "app", a: " " }, ok[1]])).toEqual(ok);
    // a card made while there could be three shows its first two; the questions of the first lists are still read
    const three = [
      { q: "food", a: "ramen" },
      { q: "risk", a: "moved abroad" },
      { q: "place", a: "a ferry" },
    ];
    expect(read(three)).toEqual(three.slice(0, 2));
    expect(read("goat")).toEqual([]);
    expect(read([ok[0], { ...ok[1], a: "x".repeat(500) }])?.[1].a).toHaveLength(LIMITS.answer);
    // a card saved before the questions existed
    expect(parseCard({ name: "A", type: "PQIN", personality: "Calm", collaboration: "Warm but frank" })).toEqual({ name: "A", affiliation: "", contact: "", about: "", prompts: [], paper: "", type: "PQIN" });
  });

  it("drops the made-up answer of a card from the day of 2 truths and a lie", () => {
    const old = [
      { q: "goat", a: "my advisor", lie: false },
      { q: "place", a: "the moon", lie: true },
      { q: "food", a: "ramen", lie: false },
    ];
    expect(parseCard({ name: "A", type: "PQIN", prompts: old })?.prompts).toEqual([
      { q: "goat", a: "my advisor" },
      { q: "food", a: "ramen" },
    ]);
    // and of its self-contained link: [id, answer, 1 if the lie]
    const link = Buffer.from(JSON.stringify(["A", "", "", "", "", "PQIN", "", old.map((p) => [p.q, p.a, p.lie ? 1 : 0]), ""])).toString("base64url");
    expect(decodeCard(link)?.prompts.map((p) => p.q)).toEqual(["goat", "food"]);
  });
});

import { settingsFromCard } from "./card";

describe("a card that comes back from the server", () => {
  const settings = { ...EMPTY_CARD, name: "Eunchae Lee", affiliation: "KAIST DxD Lab", contact: "eunchae@example.org", about: "nice to meet you!", paper: "Squishy Bits" };
  it("becomes the settings that make the same card again", () => {
    const card = toPublicCard({ ...settings, prompts: [{ q: "favorite", a: "Douglas Engelbart" }, { q: "buddy", a: "builds synths" }] }, "TSVX");
    expect(card.prompts).toHaveLength(2);
    expect(toPublicCard(settingsFromCard(card), card.type)).toEqual(card);
    expect(settingsFromCard(card).prompts).toHaveLength(PROMPT_SLOTS);
  });
  it("…also a card with questions of the first lists; of three answers the first two", () => {
    const old = parseCard({ ...settings, type: "PQIN", prompts: [{ q: "goat", a: "Douglas Engelbart" }, { q: "together", a: "build a synth" }, { q: "material", a: "tofu" }] });
    expect(old?.prompts.map((p) => p.q)).toEqual(["goat", "together"]);
    expect(toPublicCard(settingsFromCard(old!), old!.type)).toEqual(old);
  });
  it("…and a card from before the questions: nothing to answer yet, the rest as it was", () => {
    const old = parseCard({ name: "Old", contact: "", about: "hi", type: "TSVX" });
    expect(old).not.toBeNull();
    const back = settingsFromCard(old!);
    expect(back.name).toBe("Old");
    expect(back.prompts.every((p) => !p.q && !p.a)).toBe(true);
  });
});

import { hasBack } from "./card";

describe("the back of a card", () => {
  it("exists when there is something to put on it: the answers or a paper title", () => {
    expect(hasBack(toPublicCard(settings({ name: "A" }), "TSVX"))).toBe(false);
    expect(hasBack(toPublicCard(settings({ name: "A", prompts: TWO }), "TSVX"))).toBe(true);
    expect(hasBack(toPublicCard(settings({ name: "A", paper: "Tangible Bits" }), "TSVX"))).toBe(true);
    expect(hasBack(toPublicCard(settings({ name: "A", prompts: TWO, paper: "Tangible Bits" }), "TSVX"))).toBe(true);
  });

  it("not for answers that were never finished, a blank title, or a card from before there was a back", () => {
    expect(hasBack(toPublicCard(settings({ name: "A", prompts: [TWO[0], { q: TWO[1].q, a: "  " }], paper: "  \n " }), "TSVX"))).toBe(false);
    const old = decodeCard(encodeCard(toPublicCard(settings({ name: "A" }), "TSVX")));
    expect(old && hasBack(old)).toBe(false);
  });
});

import { cardRefFromLink, cardRefKey, cardRefPath } from "./card";

describe("scanned card links", () => {
  it("reads short ids and self-contained links from any HCIrti host", () => {
    expect(cardRefFromLink("https://hcirti.vercel.app/c?id=Ab3dE9xY")).toEqual({ kind: "id", id: "Ab3dE9xY" });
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
    const c = { name: "Eunchae Lee", affiliation: "Seoul National Univ.", contact: "lee@example.org", about: "robots", prompts: [], paper: "Robots at home", type: "PQIN" };
    expect(matchesSearch(c, "")).toBe(true);
    expect(matchesSearch(c, "eunchae")).toBe(true);
    expect(matchesSearch(c, "seoul national")).toBe(true);
    expect(matchesSearch(c, "SEOULNATIONAL")).toBe(true);
    expect(matchesSearch(c, "robots")).toBe(false);
    expect(matchesSearch(c, "example.org")).toBe(false);
    expect(matchesSearch(c, "PQIN")).toBe(false);
    expect(matchesSearch({ ...c, name: "김은채" }, "은채")).toBe(true);
    expect(matchesSearch({ ...c, name: "José" }, "jose")).toBe(true);
  });
});
