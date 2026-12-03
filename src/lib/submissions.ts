/**
 * "my CHI’27 submission" on the card settings: the player's title is looked up
 * in the conference programme while it is typed, by its words or by an author's
 * name, so that it does not have to be typed out.
 *
 * The programme is the feed of the CHI Digital Experience Competition
 * (chidigitalexperience.org/data, CC BY-NC-SA 4.0). The game does not load the
 * feed itself (12 MB): `scripts/data/build-submissions.mjs` keeps the titles,
 * kinds, author names and DOIs of one edition in `public/data/chi-submissions.json`,
 * which is fetched the first time it is needed. Until CHI 2027's programme is
 * out (April 2027) that edition is CHI 2026, as a demo.
 *
 * The same list is where a card's title is looked up when the card is shown:
 * a title that is in the programme is a link to the submission in the ACM
 * Digital Library (`submissionLink`).
 *
 * Nothing here is required for a card: without the file (offline, a failed
 * request) the list of suggestions stays empty and the title is typed by hand,
 * and a title on a card is plain text.
 */
import { LIMITS, englishOnly, oneLine } from "@/content/card";

export const SUBMISSIONS_URL = "/data/chi-submissions.json";

/**
 * The licence asks for a visible credit; this is the feed's own line
 * (chidigitalexperience.org/data/LICENCE), shown under the suggestions.
 */
export const ATTRIBUTION = "Programme data © ACM CHI 2027, licensed under CC BY-NC-SA 4.0.";

/** How many suggestions are listed: the player types on rather than scrolls. */
export const MAX_RESULTS = 8;

export interface Submission {
  /** As the programme prints it. */
  title: string;
  /** The programme's name for its kind: "Paper", "Posters", "Workshop", … */
  kind: string;
  /** "First Last", in the programme's order. */
  authors: string[];
  /** Its DOI ("10.1145/…"), when the programme has one (CHI 2026: all but the journal papers). */
  doi?: string;
}

/** A submission ready to be searched: its title and its authors' names folded, each after a space (a word starts after one). */
export interface Entry {
  item: Submission;
  title: string;
  names: string[];
}

export interface Hit {
  item: Submission;
  /** The author the typed words matched (their index in `item.authors`), or -1 when the title did. */
  author: number;
}

/** Letters and signs that Unicode does not split into a plain letter and an accent. */
const LETTERS: Record<string, string> = { ß: "ss", æ: "ae", Æ: "AE", œ: "oe", Œ: "OE", ø: "o", Ø: "O", đ: "d", Đ: "D", ð: "d", Ð: "D", þ: "th", Þ: "Th", ł: "l", Ł: "L", ı: "i", µ: "u", μ: "u", "×": "x", "≠": "!=" };
const LETTER = new RegExp(`[${Object.keys(LETTERS).join("")}]`, "g");

/** Accents off, ligatures and other compatibility forms apart ("é" → "e", "ﬀ" → "ff", "²" → "2"). */
function plain(text: string): string {
  return text
    .replace(LETTER, (c) => LETTERS[c])
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "");
}

/**
 * Text as the search compares it: lower case, without accents, apostrophes
 * dropped ("what’s" is "whats") and anything else that is not a letter or a
 * digit a space. "Dörrenbächer" is found by typing "dorrenbacher".
 */
export function fold(text: string): string {
  return plain(text)
    .toLowerCase()
    .replace(/['\u2018\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * A programme title as the card keeps it. The card's title is English text of
 * LIMITS.paper characters at most, like a typed one (`englishOnly`), so the few
 * characters of a title that are not are written plainly where they can be (an
 * accent, a no-break hyphen, "×") and left out otherwise. A title longer than
 * the limit (two of CHI 2026's) ends at a word, with "…".
 */
export function cardTitle(title: string): string {
  const text = plain(title)
    .replace(/\s+/g, " ")
    .replace(/[\u2010-\u2012\u2212]/g, "-");
  const line = oneLine(englishOnly(text));
  if (line.length <= LIMITS.paper) return line;
  const cut = line.slice(0, LIMITS.paper);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), LIMITS.paper - 30)).replace(/[ ,;:.-]+$/, "")}…`;
}

export function buildIndex(items: readonly Submission[]): Entry[] {
  return items.map((item) => ({ item, title: ` ${fold(item.title)}`, names: item.authors.map((a) => ` ${fold(a)}`) }));
}

/**
 * The submissions the typed text may mean, best first. Every word typed has
 * to start a word of the title or of an author's name ("tang" finds
 * "Tangible", "kim" an author); a title that has the words as typed, in a row,
 * comes before one that has them apart, and a title before an author. Two
 * letters are needed before anything is suggested.
 */
export function searchSubmissions(index: readonly Entry[], query: string, limit: number = MAX_RESULTS): Hit[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const words = q.split(" ");
  const phrase = ` ${q}`;
  const found: { hit: Hit; score: number; at: number }[] = [];
  entries: for (let at = 0; at < index.length; at++) {
    const e = index[at];
    let score = 0;
    /** How many of the words each author's name has, of the words the title does not have. */
    const byAuthor = e.names.map(() => 0);
    for (const w of words) {
      const word = ` ${w}`;
      if (e.title.includes(word)) {
        score += 20;
        continue;
      }
      let any = false;
      for (let i = 0; i < e.names.length; i++) {
        if (!e.names[i].includes(word)) continue;
        any = true;
        byAuthor[i] += 1;
      }
      if (!any) continue entries;
      score += 10;
    }
    if (e.title.startsWith(phrase)) score += 1000;
    else if (e.title.includes(phrase)) score += 500;
    const most = Math.max(0, ...byAuthor);
    const author = most > 0 ? byAuthor.indexOf(most) : -1;
    // The words are one person's name ("jane doe"), not a word from each of two people.
    if (most === words.length && words.length > 1) score += 300;
    // Of equals, the shorter title: more of it is what was typed.
    found.push({ hit: { item: e.item, author }, score: score - e.title.length / 1000, at });
  }
  return found
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, limit)
    .map((f) => f.hit);
}

/**
 * The submissions of the person the card is for, to offer before anything is
 * typed: those with an author whose name has every word of `name` (so "Jane
 * Doe" also finds "Jane M. Doe"). A name of one word is too little to go by.
 */
export function submissionsBy(index: readonly Entry[], name: string, limit: number = MAX_RESULTS): Hit[] {
  const words = fold(name).split(" ").filter(Boolean);
  if (words.length < 2) return [];
  const hits: Hit[] = [];
  for (const e of index) {
    const author = e.names.findIndex((n) => words.every((w) => `${n} `.includes(` ${w} `)));
    if (author >= 0) hits.push({ item: e.item, author });
    if (hits.length === limit) break;
  }
  return hits;
}

/**
 * The authors in one line, cut by the list where it is too long: when the
 * author who was searched for would be cut away, they follow the first.
 */
export function authorLine(hit: Hit): string {
  const { authors } = hit.item;
  if (hit.author < 2) return authors.join(", ");
  return `${authors[0]}, … ${authors.slice(hit.author).join(", ")}`;
}

/** Where a DOI leads: for the programme's, the submission's page in the ACM Digital Library. */
export function doiLink(doi: string): string {
  return `https://doi.org/${doi}`;
}

/** Per list, the link of each title as a card keeps it (folded). */
const links = new WeakMap<readonly Entry[], Map<string, string>>();

/**
 * The link of the submission a card's title names, or null: the title has to
 * be a programme title in full, as the card keeps one (`cardTitle`), compared
 * like the search compares (`fold`), so a title that was picked from the
 * suggestions is found and one that was typed out the same way is too. A
 * title that is not in the programme, or is there without a DOI, has no link.
 */
export function submissionLink(index: readonly Entry[], title: string): string | null {
  const key = fold(title);
  if (!key) return null;
  let map = links.get(index);
  if (!map) {
    map = new Map();
    for (const { item } of index) {
      if (!item.doi) continue;
      const k = fold(cardTitle(item.title));
      // A paper that was also shown as a demo is in the programme twice, under one title: the paper is the one to read.
      if (!map.has(k) || item.kind === "Paper") map.set(k, doiLink(item.doi));
    }
    links.set(index, map);
  }
  return map.get(key) ?? null;
}

/** A DOI as the file may have one: nothing that could end up as another address. */
const DOI = /^10\.\d{4,9}\/[\w.()\-/:;]+$/;

/** The file as `build-submissions.mjs` writes it: [title, index into `kinds`, authors, DOI (when there is one)] per submission. */
export function parseSubmissions(data: unknown): Submission[] {
  if (!data || typeof data !== "object") return [];
  const { kinds, items } = data as { kinds?: unknown; items?: unknown };
  if (!Array.isArray(kinds) || !Array.isArray(items)) return [];
  const out: Submission[] = [];
  for (const row of items) {
    if (!Array.isArray(row)) continue;
    const [title, kind, authors, doi] = row as unknown[];
    if (typeof title !== "string" || !title) continue;
    out.push({
      title,
      kind: typeof kind === "number" && typeof kinds[kind] === "string" ? (kinds[kind] as string) : "",
      authors: Array.isArray(authors) ? authors.filter((a): a is string => typeof a === "string") : [],
      ...(typeof doi === "string" && DOI.test(doi) ? { doi } : {}),
    });
  }
  return out;
}

let loading: Promise<Entry[]> | null = null;

/**
 * The searchable list, fetched once. It resolves to an empty list when the
 * file cannot be had, and the next call tries again.
 */
export function loadSubmissions(): Promise<Entry[]> {
  loading ??= fetch(SUBMISSIONS_URL)
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((data) => buildIndex(parseSubmissions(data)))
    .catch(() => {
      loading = null;
      return [];
    });
  return loading;
}
