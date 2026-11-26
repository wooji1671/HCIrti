/**
 * The 16 HCIrti researcher types.
 * Source: Figma text node 32:53847 and the character sheet 1:3.
 */
export type TypeCode =
  | "TSVN" | "TSVX" | "TSIN" | "TSIX"
  | "TQVN" | "TQVX" | "TQIN" | "TQIX"
  | "PSVN" | "PSVX" | "PSIN" | "PSIX"
  | "PQVN" | "PQVX" | "PQIN" | "PQIX";

export interface TypeDef {
  code: TypeCode;
  name: string;
  description: string;
  /** Path under /public for the type's pixel-art character, once exported from Figma. */
  avatar: string;
}

const t = (code: TypeCode, name: string, description: string): TypeDef => ({
  code,
  name,
  description,
  avatar: `/avatars/${code.toLowerCase()}.png`,
});

export const TYPES: Record<TypeCode, TypeDef> = {
  TSVN: t("TSVN", "Precision Engineer",
    "An HCI researcher who pushes existing technologies further and proves their improvements through experiments."),
  TSVX: t("TSVX", "Tech Integrator",
    "An HCI researcher who brings technologies from other fields into new systems and proves their performance with metrics."),
  TSIN: t("TSIN", "Technology Craftsman",
    "An HCI researcher who carefully shapes technology around human needs, guided by a deep understanding of HCI values."),
  TSIX: t("TSIX", "Crossover Maker",
    "An HCI researcher who combines ideas from different fields to create new tools and explore their value."),
  TQVN: t("TQVN", "Theory Examiner",
    "An HCI researcher who revisits established theories through experiments and challenges the community with the findings."),
  TQVX: t("TQVX", "Tech Detective",
    "An HCI researcher who uses theories from other fields to investigate how emerging technologies affect our lives."),
  TQIN: t("TQIN", "Object Experimenter",
    "An HCI researcher who creates unusual prototypes to make the HCI community think beyond the familiar."),
  TQIX: t("TQIX", "Boundary-Breaking Artist",
    "An HCI researcher who uses experimental technology to raise questions beyond HCI."),
  PSVN: t("PSVN", "Usability Fixer",
    "An HCI researcher who identifies user pain points and proves improvements through rigorous experiments."),
  PSVX: t("PSVX", "Evidence Advocate",
    "An HCI researcher who starts with people's needs and creates evidence-based solutions that benefit other fields."),
  PSIN: t("PSIN", "Story Collector",
    "An HCI researcher who uncovers people's needs through interviews and fieldwork and translates them into thoughtful designs."),
  PSIX: t("PSIX", "Field Collaborator",
    "An HCI researcher who enters other fields and works with people to create solutions together."),
  PQVN: t("PQVN", "Big-Picture Analyst",
    "An HCI researcher who analyzes people across HCI papers to uncover overlooked gaps in the community."),
  PQVX: t("PQVX", "Social Diagnostician",
    "An HCI researcher who collaborates with other disciplines to examine how technology changes people's lives."),
  PQIN: t("PQIN", "Future Thinker",
    "An HCI researcher who imagines the future of people and technology through speculative design and challenges the HCI community."),
  PQIX: t("PQIX", "Social Critic",
    "An HCI researcher who challenges what we take for granted about technology through conversations with other disciplines."),
};

export const TYPE_CODES = Object.keys(TYPES) as TypeCode[];

export function isTypeCode(value: string): value is TypeCode {
  return value in TYPES;
}
