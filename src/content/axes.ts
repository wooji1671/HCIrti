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
  question: { en: string; ko: string };
  left: { pole: Pole; label: { en: string; ko: string }; description: { en: string; ko: string } };
  right: { pole: Pole; label: { en: string; ko: string }; description: { en: string; ko: string } };
}

export const AXES: readonly AxisDef[] = [
  {
    id: "approach",
    position: 0,
    question: { en: "Where do you start?", ko: "연구를 어디서 시작하나요?" },
    left: {
      pole: "T",
      label: { en: "Tech", ko: "기술" },
      description: {
        en: "Starts from existing technology and asks what new thing can be built on top of it.",
        ko: "기존에 있는 기술을 바탕으로 새로운 것을 만들 수 있는지에서 출발합니다.",
      },
    },
    right: {
      pole: "P",
      label: { en: "People", ko: "사람" },
      description: {
        en: "Starts from what people need and asks how to help them.",
        ko: "사람들이 필요로 하는 것을 바탕으로 어떻게 도울 수 있을지에서 출발합니다.",
      },
    },
  },
  {
    id: "outcome",
    position: 1,
    question: { en: "What do you aim to create?", ko: "무엇을 결과물로 삼나요?" },
    left: {
      pole: "S",
      label: { en: "Solve", ko: "해결" },
      description: {
        en: "Aims to actually solve the problem.",
        ko: "문제를 실질적으로 해결하는 것을 결과물로 합니다.",
      },
    },
    right: {
      pole: "Q",
      label: { en: "Question", ko: "질문" },
      description: {
        en: "Aims to make people think more critically and consider what they had not considered.",
        ko: "사람들이 문제를 더 비판적으로 고민하고 생각해보지 못했던 것을 생각하게 하는 것을 결과물로 합니다.",
      },
    },
  },
  {
    id: "argument",
    position: 2,
    question: { en: "How do you build your arguments?", ko: "주장을 어떻게 세우나요?" },
    left: {
      pole: "V",
      label: { en: "Validate", ko: "검증" },
      description: {
        en: "Builds claims on firm evidence (verify).",
        ko: "확실한 근거를 바탕으로 주장을 합니다 (verify).",
      },
    },
    right: {
      pole: "I",
      label: { en: "Interpret", ko: "해석" },
      description: {
        en: "Builds claims on personal interpretation (interpret).",
        ko: "개인의 해석을 바탕으로 주장을 합니다 (interpret).",
      },
    },
  },
  {
    id: "community",
    position: 3,
    question: { en: "Who do you talk to? (in/outside of HCI)", ko: "누구와 대화하나요? (HCI 안/밖)" },
    left: {
      pole: "X",
      label: { en: "eXternal", ko: "외부" },
      description: {
        en: "Brings ideas and issues from other fields; HCI research finds meaning in connection with other communities.",
        ko: "다른 학계로부터 아이디어나 쟁점을 가져옵니다. 다른 학계와의 연결 속에서 HCI 연구의 의미가 생깁니다.",
      },
    },
    right: {
      pole: "N",
      label: { en: "iNternal", ko: "내부" },
      description: {
        en: "Extends thinking from ongoing discussions inside HCI; knowledge and influence inside HCI are what matter.",
        ko: "HCI 학계 내부에서 이어진 논의로부터 사고를 확장합니다. HCI 내부의 지식과 영향력이 의미가 있습니다.",
      },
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
