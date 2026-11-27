/**
 * The four HCIrti axes. Each axis has two poles; the first letter of a type
 * code comes from axis 0, the second from axis 1, and so on (e.g. "TSVX").
 *
 * Source: Figma sticky notes 32:53851 – 32:53854 and result screen 32:53744.
 */
export type AxisId = "approach" | "outcome" | "argument" | "community";

export type Pole =
  | "T" | "P" // approach:  Tech-driven vs People-driven
  | "S" | "Q" // outcome:   Solve vs Question
  | "V" | "I" // argument:  Validate vs Interpret
  | "X" | "N"; // community: eXternal vs iNternal

export interface AxisDef {
  id: AxisId;
  /** Index of this axis inside a 4-letter type code. */
  position: 0 | 1 | 2 | 3;
  /** Short prompt shown above the axis bar on the result screen. */
  question: string;
  left: { pole: Pole; label: string; description: string };
  right: { pole: Pole; label: string; description: string };
}

export const AXES: readonly AxisDef[] = [
  {
    id: "approach",
    position: 0,
    question: "Where do you start?",
    left: {
      pole: "T",
      label: "Tech",
      description: "Starts from existing technology and asks what new thing can be built on top of it.",
    },
    right: {
      pole: "P",
      label: "People",
      description: "Starts from what people need and asks how to help them.",
    },
  },
  {
    id: "outcome",
    position: 1,
    question: "What do you aim to create?",
    left: {
      pole: "S",
      label: "Solution",
      description: "Aims to actually solve the problem.",
    },
    right: {
      pole: "Q",
      label: "Question",
      description: "Aims to make people think more critically and consider what they had not considered.",
    },
  },
  {
    id: "argument",
    position: 2,
    question: "How do you build your arguments?",
    left: {
      pole: "V",
      label: "Validate",
      description: "Builds claims on firm evidence (verify).",
    },
    right: {
      pole: "I",
      label: "Interpret",
      description: "Builds claims on personal interpretation (interpret).",
    },
  },
  {
    id: "community",
    position: 3,
    question: "Who Do You Talk To? - in/outside of HCI",
    left: {
      pole: "X",
      label: "eXternal",
      description: "Brings ideas and issues from other fields; HCI research finds meaning in connection with other communities.",
    },
    right: {
      pole: "N",
      label: "iNternal",
      description: "Extends thinking from ongoing discussions inside HCI; knowledge and influence inside HCI are what matter.",
    },
  },
] as const;

export const POLES: readonly Pole[] = ["T", "P", "S", "Q", "V", "I", "X", "N"];

export function axisForPole(pole: Pole): AxisDef {
  const axis = AXES.find((a) => a.left.pole === pole || a.right.pole === pole);
  if (!axis) throw new Error(`Unknown pole: ${pole}`);
  return axis;
}

export function oppositePole(pole: Pole): Pole {
  const axis = axisForPole(pole);
  return axis.left.pole === pole ? axis.right.pole : axis.left.pole;
}
