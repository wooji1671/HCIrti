/**
 * Shareable-card settings (Figma Flow page → "16-card setting" and the "명함"
 * section). The two expression lists come verbatim from the 명함 section's
 * reference texts (nodes 93:225 and 93:226); only the English is shown.
 */

/** "my personality": how I'd describe myself. */
export const PERSONALITY = [
  "Dreamy", "Curious", "Playful", "Quirky", "Gentle", "Warm", "Thoughtful", "Romantic", "Free-spirited",
  "Adventurous", "Easygoing", "Calm", "Quiet", "Lively", "Cheerful", "Shy", "Bold", "Cautious", "Spontaneous",
  "Persistent", "Steady", "Sensitive", "Unassuming", "Understated", "Candid", "Open-minded", "Hopeful",
  "Idealistic", "Grounded", "Contemplative", "Companionable", "Distinctive", "Good-humoured", "Witty",
  "Colourful", "Eccentric",
] as const;

/** "my collaboration style": me, when working with others. */
export const COLLABORATION = [
  "Quietly attentive",
  "Quick to notice the little things",
  "Good at making room for others",
  "First to cheer others on",
  "Always curious to hear more",
  "Delighted by wild ideas",
  "Quick to riff on an idea",
  "Good at connecting unlikely dots",
  "Warm but frank",
  "Quick to question assumptions",
  "Good at finding common ground",
  "Slow to settle on an answer",
  "Ready to roll up my sleeves",
  "Big-picture minded",
  "Happily lost in the details",
  "Unflappable when plans go sideways",
] as const;

/** One expression per list: the card prints one personality word and one collaboration style. */
export const MAX_PICKS = 1;

export const LIMITS = { name: 30, affiliation: 40, contact: 60, about: 60 } as const;

export interface CardSettings {
  /** Name printed on the card (defaults to the account name). */
  name: string;
  /** Lab, university or company, printed under the name. */
  affiliation: string;
  /** E-mail or any contact line. */
  contact: string;
  /** One-line greeting. */
  about: string;
  /** At most one entry each (kept as arrays so older saves still load). */
  personality: string[];
  collaboration: string[];
}

export const EMPTY_CARD: CardSettings = { name: "", affiliation: "", contact: "", about: "", personality: [], collaboration: [] };

/** What a card shows (and what its QR link carries or the server stores). */
export interface PublicCard {
  name: string;
  affiliation: string;
  contact: string;
  about: string;
  personality: string;
  collaboration: string;
  /** HCIrti type code, e.g. "TSVX". */
  type: string;
}

export function toPublicCard(card: CardSettings, type: string): PublicCard {
  return {
    name: card.name.trim().slice(0, LIMITS.name),
    affiliation: (card.affiliation ?? "").trim().slice(0, LIMITS.affiliation),
    contact: card.contact.trim().slice(0, LIMITS.contact),
    about: card.about.trim().slice(0, LIMITS.about),
    personality: card.personality[0] ?? "",
    collaboration: card.collaboration[0] ?? "",
    type,
  };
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
    personality: str("personality", 40),
    collaboration: str("collaboration", 60),
    type: str("type", 4),
  };
  return card.name && /^[TP][SQ][VI][XN]$/.test(card.type) ? card : null;
}

/** Card → URL-safe text, for QR links that carry the card themselves (no server). */
export function encodeCard(card: PublicCard): string {
  // Affiliation was added last, at the end, so links made before it still decode.
  const bytes = new TextEncoder().encode(JSON.stringify([card.name, card.contact, card.about, card.personality, card.collaboration, card.type, card.affiliation]));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeCard(text: string): PublicCard | null {
  try {
    const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!Array.isArray(a)) return null;
    const [name, contact, about, personality, collaboration, type, affiliation] = a;
    return parseCard({ name, contact, about, personality, collaboration, type, affiliation });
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
