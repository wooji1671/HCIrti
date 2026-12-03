/**
 * Shareable-card settings (Figma Flow page → "3-card setting" and the "명함"
 * section): who I am, "2 truths and a lie", and my paper at the conference.
 */

/**
 * "2 truths and a lie" (the owner's idea, after Hinge's profile prompts): the
 * player picks three of these questions, answers two truthfully and makes the
 * third answer up; whoever gets the card guesses which one is the lie.
 * English versions of the owner's Korean list, in the owner's order.
 * Ids are persisted (device, server, card links): never rename them.
 */
export const PROMPTS = [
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

export type PromptId = (typeof PROMPTS)[number]["id"];

const PROMPT_ORDER: ReadonlyMap<string, number> = new Map(PROMPTS.map((p, i) => [p.id, i]));

/** The question behind a prompt id; undefined for an id that is not (or no longer) in the list. */
export function promptText(id: string): string | undefined {
  const i = PROMPT_ORDER.get(id);
  return i === undefined ? undefined : PROMPTS[i].text;
}

/** Three questions per card: the first two slots are answered truthfully, the last one is the lie. */
export const PROMPT_SLOTS = 3;
export const LIE_SLOT = 2;

export const LIMITS = { name: 30, affiliation: 40, contact: 60, about: 60, answer: 80, paper: 200 } as const;

/** One slot of "2 truths and a lie" while the player fills it in: a question id ("" = none picked) and the answer. */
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
  /** "2 truths and a lie": always PROMPT_SLOTS slots; slot LIE_SLOT holds the made-up answer. */
  prompts: PromptAnswer[];
  /** Title of the paper I present at the conference, so people can come to the session ("" = none). */
  paper: string;
}

const emptyPrompts = (): PromptAnswer[] => Array.from({ length: PROMPT_SLOTS }, () => ({ q: "", a: "" }));

export const EMPTY_CARD: CardSettings = { name: "", affiliation: "", contact: "", about: "", prompts: emptyPrompts(), paper: "" };

/** Saved settings → exactly PROMPT_SLOTS slots (saves from before the prompts existed have none). */
export function promptSlots(value: unknown): PromptAnswer[] {
  const saved = Array.isArray(value) ? value : [];
  return emptyPrompts().map((empty, i) => {
    const s = saved[i] as Partial<PromptAnswer> | null | undefined;
    const q = typeof s?.q === "string" && PROMPT_ORDER.has(s.q) ? s.q : "";
    return q ? { q, a: typeof s?.a === "string" ? s.a.slice(0, LIMITS.answer) : "" } : empty;
  });
}

/**
 * How far "2 truths and a lie" is filled in. It is all or nothing: a card either
 * carries three answered questions or none, so "partial" cannot be published.
 */
export function promptsProgress(prompts: readonly PromptAnswer[]): "empty" | "partial" | "complete" {
  const picked = prompts.filter((p) => p.q);
  if (picked.length === 0) return "empty";
  const done = picked.length === PROMPT_SLOTS && new Set(picked.map((p) => p.q)).size === PROMPT_SLOTS && picked.every((p) => p.a.trim());
  return done ? "complete" : "partial";
}

/** One answered question as a card shows it. */
export interface CardPrompt {
  /** Question id (PROMPTS). */
  q: string;
  a: string;
  /** The made-up answer: exactly one of a card's three. */
  lie: boolean;
}

/** What a card shows (and what its QR link carries or the server stores). */
export interface PublicCard {
  name: string;
  affiliation: string;
  contact: string;
  about: string;
  /** "2 truths and a lie": none, or three with exactly one lie, in the order of the question list (not the order typed, which would give the lie away). */
  prompts: CardPrompt[];
  /** Title of the paper the owner presents ("" = none). */
  paper: string;
  /** HCIrti type code, e.g. "TSVX". */
  type: string;
}

const byQuestionOrder = (a: CardPrompt, b: CardPrompt) => (PROMPT_ORDER.get(a.q) ?? 0) - (PROMPT_ORDER.get(b.q) ?? 0);

export function toPublicCard(card: CardSettings, type: string): PublicCard {
  const slots = promptSlots(card.prompts);
  return {
    name: card.name.trim().slice(0, LIMITS.name),
    affiliation: (card.affiliation ?? "").trim().slice(0, LIMITS.affiliation),
    contact: card.contact.trim().slice(0, LIMITS.contact),
    about: card.about.trim().slice(0, LIMITS.about),
    prompts: promptsProgress(slots) === "complete" ? slots.map((p, i) => ({ q: p.q, a: p.a.trim().slice(0, LIMITS.answer), lie: i === LIE_SLOT })).sort(byQuestionOrder) : [],
    paper: oneLine(card.paper ?? "").slice(0, LIMITS.paper),
    type,
  };
}

/** Whether a card has anything on its back: the "2 truths and a lie" answers and the paper title live there. */
export function hasBack(card: Pick<PublicCard, "prompts" | "paper">): boolean {
  return card.prompts.length > 0 || !!card.paper;
}

/** A title typed over several lines (or pasted with line breaks) as one line. */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Untrusted prompts (a link or the server) → three known, distinct, answered questions with one lie, or none. */
function parsePrompts(value: unknown): CardPrompt[] {
  if (!Array.isArray(value)) return [];
  const prompts: CardPrompt[] = [];
  for (const v of value) {
    if (!v || typeof v !== "object") return [];
    const { q, a, lie } = v as Record<string, unknown>;
    if (typeof q !== "string" || !PROMPT_ORDER.has(q) || typeof a !== "string" || !a.trim()) return [];
    if (prompts.some((p) => p.q === q)) return [];
    prompts.push({ q, a: a.slice(0, LIMITS.answer), lie: lie === true });
  }
  return prompts.length === PROMPT_SLOTS && prompts.filter((p) => p.lie).length === 1 ? prompts.sort(byQuestionOrder) : [];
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
 * links still decode: affiliation (6), then prompts as [id, answer, 1 if the
 * lie] (7) and the paper title (8). Slots 3 and 4 held the personality word
 * and collaboration style of the first cards; they stay, empty.
 */
export function encodeCard(card: PublicCard): string {
  const prompts = card.prompts.map((p) => [p.q, p.a, p.lie ? 1 : 0]);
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
