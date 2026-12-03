/**
 * Shareable-card settings (Figma Flow page → "3-card setting" and the "명함"
 * section): who I am, a few questions I answer, and my paper at the conference.
 */

/**
 * Questions for the card (the owner's idea, after Hinge's profile prompts): the
 * player picks one about their HCI research and one icebreaker and answers
 * them, and may add a third from either list. The answers are on the back of
 * the card. (For a day this was "2 truths and a lie", with three research
 * questions and one made-up answer; the owner dropped the lie.)
 *
 * The research questions are English versions of the owner's Korean list, the
 * icebreakers the owner's own wording, both in the owner's order.
 * Ids are persisted (device, server, card links): never rename them.
 */
export const RESEARCH_PROMPTS = [
  { id: "goat", text: "Who’s my GOAT HCI researcher?" },
  { id: "fav-paper", text: "What’s my favorite HCI paper?" },
  { id: "longest", text: "What’s my longest-running research project?" },
  { id: "recruit", text: "Which study was the hardest to recruit participants for?" },
  { id: "big-n", text: "What’s the largest N I’ve ever had in a study?" },
  { id: "place", text: "Where’s the most unexpected place I’ve done research?" },
  { id: "material", text: "What’s the weirdest material I’ve prototyped with?" },
  { id: "session", text: "Which CHI’27 session am I most excited about?" },
  { id: "title", text: "Which CHI’27 paper title has stuck with me?" },
  { id: "food", text: "What do I eat when my research isn’t going well?" },
  { id: "method", text: "Which HCI method fascinates me the most?" },
  { id: "after-chi", text: "What did I do right after submitting my CHI’27 paper?" },
] as const;

/** Sentence starters: the answer finishes the sentence. */
export const ICEBREAKER_PROMPTS = [
  { id: "geek", text: "I geek out on / I go crazy for" },
  { id: "pleasures", text: "My simple pleasures are" },
  { id: "together", text: "Together we could" },
  { id: "this-year", text: "This year, I really want to" },
  { id: "pittsburgh", text: "What I’m looking forward to in Pittsburgh is" },
  { id: "teach-me", text: "Teach me something about" },
  { id: "get-along", text: "We’ll get along if" },
  { id: "risk", text: "Biggest risk I’ve taken" },
] as const;

export type PromptKind = "research" | "icebreaker";

/** The two lists, with the name each has on the settings screen. */
export const PROMPT_LISTS: readonly { kind: PromptKind; label: string; prompts: readonly { id: string; text: string }[] }[] = [
  { kind: "research", label: "HCI research", prompts: RESEARCH_PROMPTS },
  { kind: "icebreaker", label: "icebreaker", prompts: ICEBREAKER_PROMPTS },
];

export type PromptId = (typeof RESEARCH_PROMPTS)[number]["id"] | (typeof ICEBREAKER_PROMPTS)[number]["id"];

const PROMPT_INFO: ReadonlyMap<string, { text: string; kind: PromptKind }> = new Map(PROMPT_LISTS.flatMap((l) => l.prompts.map((p) => [p.id, { text: p.text, kind: l.kind }] as const)));

/** The question behind a prompt id; undefined for an id that is not (or no longer) in the lists. */
export function promptText(id: string): string | undefined {
  return PROMPT_INFO.get(id)?.text;
}

/** Which list a prompt id is from. */
export function promptKind(id: string): PromptKind | undefined {
  return PROMPT_INFO.get(id)?.kind;
}

/**
 * The slots of the settings screen, in order: a research question, an
 * icebreaker, and one more from either list. The first two are the card's
 * minimum; the third is the player's choice.
 */
export const SLOT_KINDS: readonly (readonly PromptKind[])[] = [["research"], ["icebreaker"], ["research", "icebreaker"]];
export const PROMPT_SLOTS = SLOT_KINDS.length;
/** How many of the slots (from the first) a card needs answered. */
export const REQUIRED_SLOTS = 2;

export const LIMITS = { name: 30, affiliation: 40, contact: 60, about: 60, answer: 80, paper: 200 } as const;

/**
 * The answers and the paper title are typed in English, like the name on the
 * start screen: letters, digits, spaces and punctuation stay (with the curly
 * quotes, dashes and "…" a phone's keyboard puts in by itself); anything else,
 * another alphabet or an emoji, is dropped as it is typed. Nothing says so on
 * the screen: the owner did not want a note there.
 */
const NOT_ENGLISH = /[^\x20-\x7E\u2018\u2019\u201C\u201D\u2013\u2014\u2026]/g;
export function englishOnly(text: string): string {
  return text.replace(/\u00A0/g, " ").replace(NOT_ENGLISH, "");
}

/** One slot while the player fills it in: a question id ("" = none picked) and the answer. */
export interface PromptAnswer {
  q: string;
  a: string;
}

export interface CardSettings {
  /** Name printed on the card (defaults to the account name). */
  name: string;
  /** Lab, university or company, printed under the name. */
  affiliation: string;
  /** E-mail or any contact line. */
  contact: string;
  /** One-line greeting. */
  about: string;
  /** The questions I answer: always PROMPT_SLOTS slots, each from the lists in SLOT_KINDS. */
  prompts: PromptAnswer[];
  /** Title of the paper I present at the conference, so people can come to the session ("" = none). */
  paper: string;
}

const emptyPrompts = (): PromptAnswer[] => Array.from({ length: PROMPT_SLOTS }, () => ({ q: "", a: "" }));

export const EMPTY_CARD: CardSettings = { name: "", affiliation: "", contact: "", about: "", prompts: emptyPrompts(), paper: "" };

/**
 * Saved settings → exactly PROMPT_SLOTS slots, each empty or holding a question
 * its slot allows, no question twice (saves from before the questions existed
 * have none).
 *
 * A save from the day of "2 truths and a lie" has research questions in all
 * three slots, the third being the made-up answer. It is told by the research
 * question in the icebreaker's slot: its two truths become the research answer
 * and the "one more", and the lie is dropped rather than shown as an answer.
 */
export function promptSlots(value: unknown): PromptAnswer[] {
  const saved = (Array.isArray(value) ? value : []) as (Partial<PromptAnswer> | null | undefined)[];
  const withLie = typeof saved[1]?.q === "string" && promptKind(saved[1].q) === "research";
  const source = withLie ? [saved[0], null, saved[1]] : saved;
  const seen = new Set<string>();
  return emptyPrompts().map((empty, i) => {
    const s = source[i];
    const kind = typeof s?.q === "string" ? promptKind(s.q) : undefined;
    if (!s || typeof s.q !== "string" || !kind || !SLOT_KINDS[i].includes(kind) || seen.has(s.q)) return empty;
    seen.add(s.q);
    return { q: s.q, a: typeof s.a === "string" ? s.a.slice(0, LIMITS.answer) : "" };
  });
}

/**
 * How far the questions are filled in. "complete": the first REQUIRED_SLOTS
 * slots are answered, and the third is either answered too or left alone (a
 * question picked there and not answered is unfinished). "empty": nothing
 * picked yet. Only "complete" can be published.
 */
export function promptsProgress(prompts: readonly PromptAnswer[]): "empty" | "partial" | "complete" {
  const slots = promptSlots(prompts);
  if (slots.every((p) => !p.q)) return "empty";
  const answered = (p: PromptAnswer) => !!p.q && !!p.a.trim();
  return slots.every((p, i) => (i < REQUIRED_SLOTS ? answered(p) : !p.q || answered(p))) ? "complete" : "partial";
}

/** One answered question as a card shows it. */
export interface CardPrompt {
  /** Question id (RESEARCH_PROMPTS, ICEBREAKER_PROMPTS). */
  q: string;
  a: string;
}

/** What a card shows (and what its QR link carries or the server stores). */
export interface PublicCard {
  name: string;
  affiliation: string;
  contact: string;
  about: string;
  /** The answered questions, in the order of the settings screen: none (a card from before them), or up to PROMPT_SLOTS. */
  prompts: CardPrompt[];
  /** Title of the paper the owner presents ("" = none). */
  paper: string;
  /** HCIrti type code, e.g. "TSVX". */
  type: string;
}

export function toPublicCard(card: CardSettings, type: string): PublicCard {
  const slots = promptSlots(card.prompts);
  return {
    name: card.name.trim().slice(0, LIMITS.name),
    affiliation: (card.affiliation ?? "").trim().slice(0, LIMITS.affiliation),
    contact: card.contact.trim().slice(0, LIMITS.contact),
    about: card.about.trim().slice(0, LIMITS.about),
    prompts: promptsProgress(slots) === "complete" ? slots.filter((p) => p.q).map((p) => ({ q: p.q, a: p.a.trim().slice(0, LIMITS.answer) })) : [],
    paper: oneLine(card.paper ?? "").slice(0, LIMITS.paper),
    type,
  };
}

/**
 * A published card back as the settings that make it: what a device that did
 * not make the card (the same account, logged in elsewhere) puts in its
 * settings screen. toPublicCard() of the result is the card again.
 */
export function settingsFromCard(card: PublicCard): CardSettings {
  return { name: card.name, affiliation: card.affiliation, contact: card.contact, about: card.about, prompts: promptSlots(card.prompts), paper: card.paper };
}

/** Whether a card has anything on its back: the answered questions and the paper title live there. */
export function hasBack(card: Pick<PublicCard, "prompts" | "paper">): boolean {
  return card.prompts.length > 0 || !!card.paper;
}

/** A title typed over several lines (or pasted with line breaks) as one line. */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Untrusted prompts (a link or the server) → the known, distinct, answered
 * questions among them, PROMPT_SLOTS at most. An entry that is not one is left
 * out, and so is one marked `lie`: a card made on the day of "2 truths and a
 * lie" keeps its two truths.
 */
function parsePrompts(value: unknown): CardPrompt[] {
  if (!Array.isArray(value)) return [];
  const prompts: CardPrompt[] = [];
  for (const v of value) {
    if (!v || typeof v !== "object") continue;
    const { q, a, lie } = v as Record<string, unknown>;
    if (typeof q !== "string" || !PROMPT_INFO.has(q) || typeof a !== "string" || !a.trim() || lie === true) continue;
    if (prompts.some((p) => p.q === q)) continue;
    if (prompts.length < PROMPT_SLOTS) prompts.push({ q, a: a.slice(0, LIMITS.answer) });
  }
  return prompts;
}

/** Untrusted input (a link or the server) → a card, or null if it is not one. */
export function parseCard(value: unknown): PublicCard | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const str = (k: string, max: number) => (typeof v[k] === "string" ? (v[k] as string).slice(0, max) : "");
  const card: PublicCard = {
    name: str("name", LIMITS.name),
    affiliation: str("affiliation", LIMITS.affiliation),
    contact: str("contact", LIMITS.contact),
    about: str("about", LIMITS.about),
    prompts: parsePrompts(v.prompts),
    paper: str("paper", LIMITS.paper),
    type: str("type", 4),
  };
  return card.name && /^[TP][SQ][VI][XN]$/.test(card.type) ? card : null;
}

/**
 * Card → URL-safe text, for QR links that carry the card themselves (no server).
 * A positional array, to keep the QR small. New fields go at the end so older
 * links still decode: affiliation (6), then the answered questions as
 * [id, answer] (7) and the paper title (8). Slots 3 and 4 held the personality
 * word and collaboration style of the first cards; they stay, empty. (A link
 * from the day of "2 truths and a lie" has [id, answer, 1 if the lie].)
 */
export function encodeCard(card: PublicCard): string {
  const prompts = card.prompts.map((p) => [p.q, p.a]);
  const bytes = new TextEncoder().encode(JSON.stringify([card.name, card.contact, card.about, "", "", card.type, card.affiliation, prompts, card.paper]));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeCard(text: string): PublicCard | null {
  try {
    const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!Array.isArray(a)) return null;
    const [name, contact, about, , , type, affiliation, prompts, paper] = a;
    const answered = Array.isArray(prompts) ? prompts.map((p: unknown) => (Array.isArray(p) ? { q: p[0], a: p[1], lie: p[2] === 1 } : null)) : [];
    return parseCard({ name, contact, about, type, affiliation, prompts: answered, paper });
  } catch {
    return null;
  }
}

/** The link a card's QR code opens: a short server id, or the card itself in the hash. */
export function cardLink(origin: string, card: PublicCard, slug: string | null): string {
  return slug ? `${origin}/c?id=${encodeURIComponent(slug)}` : `${origin}/c#${encodeCard(card)}`;
}

/** Where a card lives: a short server id, or the card carried in a link's hash. */
export type CardRef = { kind: "id"; id: string } | { kind: "hash"; hash: string };

/** A scanned or pasted card link → where its card lives; null if it is not an HCIrti card link. */
export function cardRefFromLink(text: string): CardRef | null {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (url.pathname.replace(/\/+$/, "") !== "/c") return null;
  const id = url.searchParams.get("id");
  if (id && /^[A-Za-z0-9_-]{4,32}$/.test(id)) return { kind: "id", id };
  const hash = url.hash.slice(1);
  if (hash && decodeCard(hash)) return { kind: "hash", hash };
  return null;
}

/** Stable key for a card in the collection. */
export function cardRefKey(ref: CardRef): string {
  return ref.kind === "id" ? `id:${ref.id}` : `hash:${ref.hash}`;
}

/** The /c path (same site) that shows a card. */
export function cardRefPath(ref: CardRef): string {
  return ref.kind === "id" ? `/c?id=${encodeURIComponent(ref.id)}` : `/c#${ref.hash}`;
}

/** A card the player collected by scanning someone's QR. */
export interface CollectedCard {
  key: string;
  ref: CardRef;
  card: PublicCard;
  /** ms since epoch */
  at: number;
}

/** Search the collection by name and affiliation only (case- and accent-insensitive, spaces ignored). */
export function matchesSearch(card: PublicCard, query: string): boolean {
  const norm = (t: string) => t.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "");
  const q = norm(query);
  return !q || norm(card.name).includes(q) || norm(card.affiliation).includes(q);
}
