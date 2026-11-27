import { describe, expect, it } from "vitest";
import { COLLABORATION, PERSONALITY } from "./card";

describe("card expressions (Figma 명함 section)", () => {
  it("has the 36 personality words and 16 collaboration styles, English only, no duplicates", () => {
    expect(PERSONALITY).toHaveLength(36);
    expect(COLLABORATION).toHaveLength(16);
    for (const list of [PERSONALITY, COLLABORATION]) {
      expect(new Set(list).size).toBe(list.length);
      for (const s of list) expect(s).toMatch(/^[A-Za-z][A-Za-z' -]*$/);
    }
  });
});

import { cardLink, decodeCard, encodeCard, parseCard, toPublicCard } from "./card";

describe("card links", () => {
  const card = toPublicCard(
    { name: "  Eunchae Lee ", affiliation: " KAIST DxD Lab ", contact: "jane@university.edu", about: "Hi I’m from DxD lab — nice to meet you!! 👋", personality: ["Dreamy"], collaboration: ["Quietly attentive"] },
    "TSVX",
  );

  it("round-trips a card through the self-contained link, including non-ASCII", () => {
    expect(card.name).toBe("Eunchae Lee");
    const link = cardLink("https://hcirti.vercel.app", card, null);
    expect(link).toMatch(/^https:\/\/hcirti\.vercel\.app\/c#[A-Za-z0-9_-]+$/);
    expect(decodeCard(link.split("#")[1])).toEqual(card);
    expect(encodeCard(card).length).toBeLessThan(300);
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
});

import { cardRefFromLink, cardRefKey, cardRefPath } from "./card";

describe("scanned card links", () => {
  it("reads short ids and self-contained links from any HCIrti host", () => {
    expect(cardRefFromLink("https://hcirti.vercel.app/c?id=74unuytA")).toEqual({ kind: "id", id: "74unuytA" });
    const card = toPublicCard({ name: "Kim", affiliation: "", contact: "", about: "hi", personality: [], collaboration: [] }, "TSIX");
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
    const c = toPublicCard({ name: "Lee", affiliation: " KAIST DxD Lab ", contact: "", about: "", personality: [], collaboration: [] }, "TSVX");
    expect(c.affiliation).toBe("KAIST DxD Lab");
    expect(decodeCard(encodeCard(c))?.affiliation).toBe("KAIST DxD Lab");
    const old = btoa(JSON.stringify(["Old", "", "hi", "Calm", "Warm but frank", "PQIN"])).replace(/=+$/, "");
    expect(decodeCard(old)).toMatchObject({ name: "Old", affiliation: "", type: "PQIN" });
    // a save from before the field existed
    expect(toPublicCard({ name: "X", contact: "", about: "", personality: [], collaboration: [] } as unknown as Parameters<typeof toPublicCard>[0], "TSIX").affiliation).toBe("");
  });

  it("searches name and affiliation only", () => {
    const c = { name: "Eunchae Lee", affiliation: "Seoul National Univ.", contact: "lee@snu.ac.kr", about: "robots", personality: "Calm", collaboration: "Warm but frank", type: "PQIN" };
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
