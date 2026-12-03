import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LIMITS, englishOnly } from "@/content/card";
import { ATTRIBUTION, MAX_RESULTS, SUBMISSIONS_URL, authorLine, buildIndex, cardTitle, doiLink, fold, parseSubmissions, searchSubmissions, submissionLink, submissionsBy, type Submission } from "./submissions";

const S = (title: string, kind: string, ...authors: string[]): Submission => ({ title, kind, authors });
const LIST = [
  S("Squishy Bits: Tangible Controls Cast from Kitchen Silicone", "Paper", "Jane Doe", "Min-jun Kim"),
  S("Tangible Bits Revisited", "Posters", "Hiroshi Tanaka", "Jane M. Doe"),
  S("What’s Cooking? Co\u2011Designing Kitchen Tools with Older Adults", "Paper", "Judith Dörrenbächer", "Pernille Bjørn", "Łukasz Kowalski"),
  S("Bits of Advice for First-Time Reviewers", "Workshop", "Tang Wei"),
  S("A Study of Kitchens", "Journals", "Ana Souza", "Bo Li", "Chen Yu", "Dana Park", "Jane Doe", "Eli Stone"),
];
const index = buildIndex(LIST);
const titles = (hits: { item: Submission }[]) => hits.map((h) => h.item.title);

describe("searching the programme for my submission", () => {
  it("compares text without case, accents or punctuation", () => {
    expect(fold("  What’s Cooking? Co\u2011Designing… ")).toBe("whats cooking co designing");
    expect(fold("Judith Dörrenbächer")).toBe("judith dorrenbacher");
    expect(fold("Pernille Bjørn, Łukasz & Siân")).toBe("pernille bjorn lukasz sian");
    expect(fold("µCap ﬀ x²")).toBe("ucap ff x2");
    expect(fold("留白")).toBe("");
  });

  it("finds a title by the start of its words, in any order, as it is typed", () => {
    expect(titles(searchSubmissions(index, "squ"))).toEqual([LIST[0].title]);
    expect(titles(searchSubmissions(index, "kitchen sili"))).toEqual([LIST[0].title]);
    expect(titles(searchSubmissions(index, "silicone squishy"))).toEqual([LIST[0].title]);
    expect(titles(searchSubmissions(index, "whats cooking"))).toEqual([LIST[2].title]);
    expect(titles(searchSubmissions(index, "What's cook"))).toEqual([LIST[2].title]);
    // the middle of a word is not a match
    expect(searchSubmissions(index, "angible")).toEqual([]);
    expect(searchSubmissions(index, "tangible zebra")).toEqual([]);
  });

  it("waits for two letters", () => {
    expect(searchSubmissions(index, "")).toEqual([]);
    expect(searchSubmissions(index, " t ")).toEqual([]);
    expect(searchSubmissions(index, "ta").length).toBeGreaterThan(0);
  });

  it("puts the title that starts with what was typed first, then the words in a row, then apart", () => {
    expect(titles(searchSubmissions(index, "tangible bits"))).toEqual([LIST[1].title, LIST[0].title]);
    expect(titles(searchSubmissions(index, "bits"))).toEqual([LIST[3].title, LIST[1].title, LIST[0].title]);
    // of equals, the shorter title
    expect(titles(searchSubmissions(index, "kitchen"))).toEqual([LIST[4].title, LIST[0].title, LIST[2].title]);
  });

  it("finds a submission by an author's name, and says which author", () => {
    const jane = searchSubmissions(index, "jane doe");
    expect(titles(jane)).toEqual([LIST[4].title, LIST[1].title, LIST[0].title]);
    expect(jane.map((h) => h.author)).toEqual([4, 1, 0]);
    expect(searchSubmissions(index, "dorrenbacher")[0]).toEqual({ item: LIST[2], author: 0 });
    expect(searchSubmissions(index, "bjorn")[0].author).toBe(1);
    expect(searchSubmissions(index, "lukasz")[0].author).toBe(2);
    // a title match is not put down to an author
    expect(searchSubmissions(index, "tangible").every((h) => h.author === -1)).toBe(true);
    // a word of the title and a name together
    expect(titles(searchSubmissions(index, "kitchen kim"))).toEqual([LIST[0].title]);
    // "tang" is a title word here and a first name there: the titles come first
    expect(titles(searchSubmissions(index, "tang"))).toEqual([LIST[1].title, LIST[0].title, LIST[3].title]);
  });

  it("lists no more than it is asked for", () => {
    const many = buildIndex(Array.from({ length: 30 }, (_, i) => S(`Tangible Thing ${i}`, "Paper", "A B")));
    expect(searchSubmissions(many, "tangible")).toHaveLength(MAX_RESULTS);
    expect(searchSubmissions(many, "tangible", 3)).toHaveLength(3);
    expect(MAX_RESULTS).toBe(8);
  });

  it("offers the submissions of the card's owner before anything is typed", () => {
    expect(titles(submissionsBy(index, "Jane Doe"))).toEqual([LIST[0].title, LIST[1].title, LIST[4].title]);
    expect(submissionsBy(index, "jane doe").map((h) => h.author)).toEqual([0, 1, 4]);
    expect(titles(submissionsBy(index, "Judith Dorrenbacher"))).toEqual([LIST[2].title]);
    // whole words only, and a single name is too little to go by
    expect(submissionsBy(index, "Jan Doe")).toEqual([]);
    expect(submissionsBy(index, "Jane")).toEqual([]);
    expect(submissionsBy(index, "")).toEqual([]);
    expect(submissionsBy(index, "Nobody Here")).toEqual([]);
  });

  it("writes the authors in one line, with the one searched for near the front", () => {
    expect(authorLine({ item: LIST[0], author: -1 })).toBe("Jane Doe, Min-jun Kim");
    expect(authorLine({ item: LIST[4], author: 1 })).toBe("Ana Souza, Bo Li, Chen Yu, Dana Park, Jane Doe, Eli Stone");
    expect(authorLine({ item: LIST[4], author: 4 })).toBe("Ana Souza, … Jane Doe, Eli Stone");
  });

  it("keeps a picked title as the card keeps a typed one: English text, one line, 200 characters", () => {
    expect(cardTitle("  What’s Cooking? Co\u2011Designing Kitchen Tools\twith Older Adults ")).toBe("What’s Cooking? Co-Designing Kitchen Tools with Older Adults");
    expect(cardTitle("Meetup: Mentorship in HCI × Health Research")).toBe("Meetup: Mentorship in HCI x Health Research");
    expect(cardTitle("µCap: Captions — “é” ≠ e²")).toBe("uCap: Captions — “e” != e2");
    expect(cardTitle("留白 (Liubai) at a Hushed Sanctuary")).toBe("(Liubai) at a Hushed Sanctuary");
    // too long for the card: it ends at a word, with "…"
    expect(cardTitle("x".repeat(200))).toBe("x".repeat(200));
    const long = cardTitle(`${"Twenty letters here, ".repeat(9)}and the end of a title that is too long for the card`);
    expect(long.length).toBeLessThanOrEqual(LIMITS.paper);
    expect(long).toMatch(/^Twenty letters here, .* Twenty letters here, and the…$/);
    expect(cardTitle("x".repeat(500))).toBe(`${"x".repeat(LIMITS.paper - 30)}…`);
  });

  it("reads the file the build script writes, and nothing it does not know", () => {
    const data = { kinds: ["Paper", "Posters"], items: [["A Title", 1, ["A B", "C D"]], ["No Kind", 9, []], ["", 0, []], "junk", ["Odd Authors", 0, ["A", 3, null]]] };
    expect(parseSubmissions(data)).toEqual([S("A Title", "Posters", "A B", "C D"), S("No Kind", ""), S("Odd Authors", "Paper", "A")]);
    for (const bad of [null, 3, "x", {}, { kinds: [], items: "no" }]) expect(parseSubmissions(bad)).toEqual([]);
  });

  it("reads a submission's DOI, and only what is one", () => {
    const read = (doi: unknown) => parseSubmissions({ kinds: ["Paper"], items: [["A Title", 0, ["A B"], doi]] })[0];
    expect(read("10.1145/3772318.3791804")).toEqual({ ...S("A Title", "Paper", "A B"), doi: "10.1145/3772318.3791804" });
    expect(read("10.1016/j.ijhcs.2026.103456").doi).toBe("10.1016/j.ijhcs.2026.103456");
    for (const bad of [undefined, "", 7, "https://doi.org/10.1145/1.2", "javascript:alert(1)", "10.1145/1.2 x", "10.1145/1.2?x=1#y", "//evil.example/10.1145/1.2", "10.1/1.2"]) expect(read(bad)).toEqual(S("A Title", "Paper", "A B"));
  });
});

describe("the submission on a card as a link to the ACM Digital Library", () => {
  const D = (s: Submission, doi: string): Submission => ({ ...s, doi });
  const long = `${"Twenty letters here, ".repeat(9)}and the end of a title that is too long for the card`;
  const linked = buildIndex([
    D(S(LIST[0].title, "Interactive Demos", "Jane Doe"), "10.1145/1.1"),
    D(LIST[0], "10.1145/1.2"),
    D(LIST[2], "10.1145/3.3"),
    D(S(LIST[2].title, "Interactive Demos", "Judith Dörrenbächer"), "10.1145/3.4"),
    D(LIST[1], "10.1145/2.2"),
    D(S(long, "Posters", "A B"), "10.1145/5.5"),
    D(S("留白 (Liubai) at a Hushed Sanctuary", "Paper", "A B"), "10.1145/6.6"),
    LIST[4],
  ]);

  it("links a title that was picked from the programme", () => {
    expect(submissionLink(linked, cardTitle(LIST[1].title))).toBe("https://doi.org/10.1145/2.2");
    expect(submissionLink(linked, cardTitle(LIST[2].title))).toBe("https://doi.org/10.1145/3.3");
    // as the card keeps it: cut at 200 characters, or without the characters a card does not take
    expect(cardTitle(long)).toMatch(/…$/);
    expect(submissionLink(linked, cardTitle(long))).toBe("https://doi.org/10.1145/5.5");
    expect(submissionLink(linked, "(Liubai) at a Hushed Sanctuary")).toBe("https://doi.org/10.1145/6.6");
    expect(doiLink("10.1145/2.2")).toBe("https://doi.org/10.1145/2.2");
  });

  it("links a title that was typed out the same, whatever its case and punctuation", () => {
    expect(submissionLink(linked, "tangible bits revisited")).toBe("https://doi.org/10.1145/2.2");
    expect(submissionLink(linked, " Whats cooking - co designing kitchen tools with older adults! ")).toBe("https://doi.org/10.1145/3.3");
  });

  it("links the paper when a paper is also in the programme as a demo, in either order", () => {
    expect(submissionLink(linked, LIST[0].title)).toBe("https://doi.org/10.1145/1.2");
    expect(submissionLink(linked, LIST[2].title)).toBe("https://doi.org/10.1145/3.3");
  });

  it("leaves any other title alone: a part of one, one with more words, one without a DOI, none", () => {
    expect(submissionLink(linked, "Tangible Bits")).toBeNull();
    expect(submissionLink(linked, "Tangible Bits Revisited Again")).toBeNull();
    expect(submissionLink(linked, "who waters the plants?")).toBeNull();
    expect(submissionLink(linked, LIST[4].title)).toBeNull();
    expect(submissionLink(linked, "")).toBeNull();
    expect(submissionLink(linked, " …?! ")).toBeNull();
    expect(submissionLink(index, LIST[0].title)).toBeNull();
    expect(submissionLink([], LIST[0].title)).toBeNull();
  });
});

describe("the programme file (public/data/chi-submissions.json)", () => {
  const file = JSON.parse(readFileSync(path.resolve(__dirname, "../../public", `.${SUBMISSIONS_URL}`), "utf8")) as { edition: string; attribution: string; cc_licence: string; source: string; kinds: string[] };
  const items = parseSubmissions(file);
  const real = buildIndex(items);

  it("carries the licence of the feed it is made from, and the credit the search shows", () => {
    expect(file.cc_licence).toMatch(/CC BY-NC-SA 4\.0/);
    expect(file.attribution).toBe(ATTRIBUTION);
    expect(file.source).toMatch(/^https:\/\/chidigitalexperience\.org\/data\//);
    expect(file.edition).toMatch(/^chi20\d\d$/);
  });

  it("is a conference's worth of submissions, each with a title, a kind and its authors", () => {
    expect(items.length).toBeGreaterThan(1000);
    expect(file.kinds).toContain("Paper");
    for (const s of items) {
      expect(s.title, s.title).toBe(s.title.trim());
      expect(s.title).not.toMatch(/[\t\n\u00A0]| {2}/);
      expect(file.kinds, s.title).toContain(s.kind);
      expect(s.authors.length, s.title).toBeGreaterThan(0);
    }
    // a title is in the list once per kind (a paper may also be a demo)
    expect(new Set(items.map((s) => `${s.kind}\n${s.title.toLowerCase()}`)).size).toBe(items.length);
  });

  it("has the DOI of nearly every submission, each one its own, and every title on a card leads to it", () => {
    const withDoi = items.filter((s) => s.doi);
    expect(withDoi.length).toBeGreaterThan(items.length * 0.9);
    expect(new Set(withDoi.map((s) => s.doi)).size).toBe(withDoi.length);
    const papers = new Map(withDoi.filter((s) => s.kind === "Paper").map((s) => [fold(cardTitle(s.title)), s.doi]));
    for (const s of withDoi) {
      // the paper's, where a paper is in the programme a second time (as a demo)
      const doi = papers.get(fold(cardTitle(s.title))) ?? s.doi;
      expect(submissionLink(real, cardTitle(s.title)), s.title).toBe(`https://doi.org/${doi}`);
    }
    for (const s of items) if (!s.doi) expect(submissionLink(real, cardTitle(s.title)), s.title).toBeNull();
  });

  it("gives every title a form the card can keep", () => {
    for (const s of items) {
      const title = cardTitle(s.title);
      expect(title.length, s.title).toBeGreaterThan(10);
      expect(title.length, s.title).toBeLessThanOrEqual(LIMITS.paper);
      expect(englishOnly(title), s.title).toBe(title);
    }
  });

  it("finds each of a sample of its submissions by the first words of the title", () => {
    for (let i = 0; i < items.length; i += 97) {
      const words = fold(items[i].title).split(" ").slice(0, 5).join(" ");
      expect(titles(searchSubmissions(real, words)), words).toContain(items[i].title);
    }
  });

  it("searches the whole list fast enough to do it on every letter", () => {
    const start = performance.now();
    for (const q of ["in", "the", "interaction design", "large language models", "kim", "wang li", "zzzz"]) searchSubmissions(real, q);
    expect(performance.now() - start).toBeLessThan(400);
  });
});
