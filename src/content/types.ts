/**
 * The 16 HCIrti researcher types.
 * Source: Figma Flow page → "캐릭터" section (text node 88:18104, sheet image 48).
 */
import { ACCENTS, type Accent } from "./palette";

export type TypeCode =
  | "TSVN" | "TSVX" | "TSIN" | "TSIX"
  | "TQVN" | "TQVX" | "TQIN" | "TQIX"
  | "PSVN" | "PSVX" | "PSIN" | "PSIX"
  | "PQVN" | "PQVX" | "PQIN" | "PQIX";

export interface TypeDef {
  code: TypeCode;
  /** Accent colours (see palette.ts). */
  accent: Accent;
  name: string;
  description: string;
  /** Phrases of `description` drawn in purple on the result screen (Figma
   *  15-Result colours the words that explain the type's poles). The
   *  description may hold "\n" where the Figma text breaks lines. */
  highlights: readonly string[];
  /** Cut-out character under /public/avatars (transparent PNG from the sheet). */
  avatar: string;
  /** Pixel size of that PNG. Every cut-out comes from the same sheet, so the
   *  screens draw them all at one scale (see `RESULT.avatarScale`) instead of
   *  fitting each into its box, which would make the characters' sizes vary. */
  avatarSize: { w: number; h: number };
}

/** Cut-out sizes in sheet pixels (see scripts in docs/FIGMA_MAP.md). */
const AVATAR_SIZES: Record<TypeCode, { w: number; h: number }> = {
  TSVN: { w: 202, h: 270 },
  TSVX: { w: 189, h: 227 },
  TSIN: { w: 225, h: 222 },
  TSIX: { w: 213, h: 239 },
  TQVN: { w: 232, h: 206 },
  TQVX: { w: 184, h: 218 },
  TQIN: { w: 187, h: 217 },
  TQIX: { w: 207, h: 219 },
  PSVN: { w: 209, h: 281 },
  PSVX: { w: 191, h: 280 },
  PSIN: { w: 199, h: 282 },
  PSIX: { w: 206, h: 198 },
  PQVN: { w: 246, h: 283 },
  PQVX: { w: 236, h: 196 },
  PQIN: { w: 199, h: 209 },
  PQIX: { w: 235, h: 225 },
};

const t = (code: TypeCode, name: string, description: string, highlights: readonly string[] = []): TypeDef => ({
  code,
  accent: ACCENTS[code],
  name,
  description,
  highlights,
  avatar: `/avatars/${code.toLowerCase()}.png`,
  avatarSize: AVATAR_SIZES[code],
});

export const TYPES: Record<TypeCode, TypeDef> = {
  TSVN: t("TSVN", "Precision Engineer", "An HCI researcher who pushes existing technologies further and proves their improvements through experiments."),
  TSVX: t("TSVX", "Tech Integrator", "An HCI researcher \nwho brings technologies from other fields \ninto new systems and proves their performance with metrics.", ["brings technologies from other fields", "proves"]),
  TSIN: t("TSIN", "Technology Craftsman", "An HCI researcher who carefully shapes technology around human needs, guided by a deep understanding of HCI values."),
  TSIX: t("TSIX", "Crossover Maker", "An HCI researcher who combines ideas from different fields to create new tools and explore their value."),
  TQVN: t("TQVN", "Theory Examiner", "An HCI researcher who revisits established theories through experiments and challenges the community with the findings."),
  TQVX: t("TQVX", "Tech Detective", "An HCI researcher who uses theories from other fields to investigate how emerging technologies affect our lives."),
  TQIN: t("TQIN", "Object Experimenter", "An HCI researcher who creates unusual prototypes to make the HCI community think beyond the familiar."),
  TQIX: t("TQIX", "Boundary-Breaking Artist", "An HCI researcher who uses experimental technology to raise questions beyond HCI."),
  PSVN: t("PSVN", "Usability Fixer", "An HCI researcher who identifies user pain points and proves improvements through rigorous experiments."),
  PSVX: t("PSVX", "Evidence Advocate", "An HCI researcher who starts with people's needs and creates evidence-based solutions that benefit other fields."),
  PSIN: t("PSIN", "Story Collector", "An HCI researcher who uncovers people's needs through interviews and fieldwork and translates them into thoughtful designs."),
  PSIX: t("PSIX", "Field Collaborator", "An HCI researcher who enters other fields and works with people to create solutions together."),
  PQVN: t("PQVN", "Big-Picture Analyst", "An HCI researcher who analyzes people across HCI papers to uncover overlooked gaps in the community."),
  PQVX: t("PQVX", "Social Diagnostician", "An HCI researcher who collaborates with other disciplines to examine how technology changes people's lives."),
  PQIN: t("PQIN", "Future Thinker", "An HCI researcher who imagines the future of people and technology through speculative design and challenges the HCI community."),
  PQIX: t("PQIX", "Social Critic", "An HCI researcher who challenges what we take for granted about technology through conversations with other disciplines."),
};

export const TYPE_CODES = Object.keys(TYPES) as TypeCode[];

export function isTypeCode(value: string): value is TypeCode {
  return value in TYPES;
}
