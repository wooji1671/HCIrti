/**
 * The 16 HCIrti researcher types.
 * Source: Figma text node 32:53847 (EN) and the character sheet 1:3 (KO names).
 */
export type TypeCode =
  | "TSVN" | "TSVX" | "TSIN" | "TSIX"
  | "TQVN" | "TQVX" | "TQIN" | "TQIX"
  | "PSVN" | "PSVX" | "PSIN" | "PSIX"
  | "PQVN" | "PQVX" | "PQIN" | "PQIX";

export interface TypeDef {
  code: TypeCode;
  name: { en: string; ko: string };
  description: { en: string; ko: string };
  /** Path under /public for the type's pixel-art character, once exported from Figma. */
  avatar: string;
}

const t = (
  code: TypeCode,
  en: string,
  ko: string,
  descEn: string,
  descKo: string,
): TypeDef => ({
  code,
  name: { en, ko },
  description: { en: descEn, ko: descKo },
  avatar: `/avatars/${code.toLowerCase()}.png`,
});

export const TYPES: Record<TypeCode, TypeDef> = {
  TSVN: t("TSVN", "Precision Engineer", "정밀 엔지니어",
    "An HCI researcher who pushes existing technologies further and proves their improvements through experiments.",
    "기존 기술을 더 밀어붙이고, 그 개선을 실험으로 증명하는 HCI 연구자."),
  TSVX: t("TSVX", "Tech Integrator", "기술 이식가",
    "An HCI researcher who brings technologies from other fields into new systems and proves their performance with metrics.",
    "다른 분야의 기술을 새로운 시스템으로 가져와 지표로 성능을 증명하는 HCI 연구자."),
  TSIN: t("TSIN", "Technology Craftsman", "기술 깎는 장인",
    "An HCI researcher who carefully shapes technology around human needs, guided by a deep understanding of HCI values.",
    "HCI의 가치를 깊이 이해하며, 사람의 필요에 맞게 기술을 정성껏 빚어내는 HCI 연구자."),
  TSIX: t("TSIX", "Crossover Maker", "크로스오버 메이커",
    "An HCI researcher who combines ideas from different fields to create new tools and explore their value.",
    "서로 다른 분야의 아이디어를 결합해 새로운 도구를 만들고 그 가치를 탐구하는 HCI 연구자."),
  TQVN: t("TQVN", "Theory Examiner", "이론 감별사",
    "An HCI researcher who revisits established theories through experiments and challenges the community with the findings.",
    "확립된 이론을 실험으로 다시 들여다보고, 그 결과로 커뮤니티에 질문을 던지는 HCI 연구자."),
  TQVX: t("TQVX", "Tech Detective", "기술 탐정",
    "An HCI researcher who uses theories from other fields to investigate how emerging technologies affect our lives.",
    "다른 분야의 이론으로 새로운 기술이 우리 삶에 미치는 영향을 파헤치는 HCI 연구자."),
  TQIN: t("TQIN", "Object Experimenter", "사물 실험가",
    "An HCI researcher who creates unusual prototypes to make the HCI community think beyond the familiar.",
    "낯선 프로토타입을 만들어 HCI 커뮤니티가 익숙함 너머를 생각하게 하는 HCI 연구자."),
  TQIX: t("TQIX", "Boundary-Breaking Artist", "경계 없는 예술가",
    "An HCI researcher who uses experimental technology to raise questions beyond HCI.",
    "실험적인 기술로 HCI 바깥까지 질문을 던지는 HCI 연구자."),
  PSVN: t("PSVN", "Usability Fixer", "사용성 해결사",
    "An HCI researcher who identifies user pain points and proves improvements through rigorous experiments.",
    "사용자의 불편을 찾아내고, 엄밀한 실험으로 개선을 증명하는 HCI 연구자."),
  PSVX: t("PSVX", "Evidence Advocate", "근거 배달부",
    "An HCI researcher who starts with people's needs and creates evidence-based solutions that benefit other fields.",
    "사람들의 필요에서 출발해, 다른 분야에도 도움이 되는 근거 기반 해결책을 만드는 HCI 연구자."),
  PSIN: t("PSIN", "Story Collector", "이야기 수집가",
    "An HCI researcher who uncovers people's needs through interviews and fieldwork and translates them into thoughtful designs.",
    "인터뷰와 현장 연구로 사람들의 필요를 발견하고, 이를 섬세한 디자인으로 옮기는 HCI 연구자."),
  PSIX: t("PSIX", "Field Collaborator", "현장 동행자",
    "An HCI researcher who enters other fields and works with people to create solutions together.",
    "다른 분야의 현장으로 들어가 사람들과 함께 해결책을 만드는 HCI 연구자."),
  PQVN: t("PQVN", "Big-Picture Analyst", "큰그림 분석가",
    "An HCI researcher who analyzes people across HCI papers to uncover overlooked gaps in the community.",
    "HCI 논문 전반에 걸쳐 사람을 분석해, 커뮤니티가 놓친 빈틈을 드러내는 HCI 연구자."),
  PQVX: t("PQVX", "Social Diagnostician", "사회 진단가",
    "An HCI researcher who collaborates with other disciplines to examine how technology changes people's lives.",
    "다른 학문과 협력해 기술이 사람들의 삶을 어떻게 바꾸는지 살펴보는 HCI 연구자."),
  PQIN: t("PQIN", "Future Thinker", "미래 사색가",
    "An HCI researcher who imagines the future of people and technology through speculative design and challenges the HCI community.",
    "사변적 디자인으로 사람과 기술의 미래를 상상하고 HCI 커뮤니티에 질문을 던지는 HCI 연구자."),
  PQIX: t("PQIX", "Social Critic", "사회 비평가",
    "An HCI researcher who challenges what we take for granted about technology through conversations with other disciplines.",
    "다른 학문과의 대화를 통해 우리가 당연하게 여기는 기술을 되묻는 HCI 연구자."),
};

export const TYPE_CODES = Object.keys(TYPES) as TypeCode[];

export function isTypeCode(value: string): value is TypeCode {
  return value in TYPES;
}
