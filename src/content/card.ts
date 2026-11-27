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

export const LIMITS = { name: 30, contact: 60, about: 60 } as const;

export interface CardSettings {
  /** Name printed on the card (defaults to the account name). */
  name: string;
  /** E-mail or any contact line. */
  contact: string;
  /** One-line greeting. */
  about: string;
  /** At most one entry each (kept as arrays so older saves still load). */
  personality: string[];
  collaboration: string[];
}

export const EMPTY_CARD: CardSettings = { name: "", contact: "", about: "", personality: [], collaboration: [] };
