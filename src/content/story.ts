import type { Pole } from "./axes";

/**
 * Storyline of the HCIrti game.
 *
 * Source of truth: Figma section "문제_스토리라인" (27:492 English, 3:14 Korean).
 * Keep scene ids stable: they are persisted in saved progress and in the DB.
 *
 * `figmaNode` points at the mobile frame (402x874) that designs the scene, so
 * assets can be exported with the Figma MCP / plugin later.
 */
export interface LocalizedText {
  en: string;
  ko: string;
}

export interface Choice {
  id: string;
  text: LocalizedText;
  /** Poles this choice adds a point to. One or two letters. */
  poles: readonly Pole[];
}

interface SceneBase {
  id: string;
  /** Chapter title from the storyline document. */
  chapter: LocalizedText;
  /** Background art key under /public/scenes (exported from Figma). */
  background: string;
  figmaNode?: string;
}

export interface NarrativeScene extends SceneBase {
  kind: "narrative";
  /** Dialogue lines shown one after another on NEXT. */
  lines: readonly LocalizedText[];
  speaker?: LocalizedText;
}

export interface QuestionScene extends SceneBase {
  kind: "question";
  prompt: LocalizedText;
  speaker?: LocalizedText;
  choices: readonly Choice[];
}

export type Scene = NarrativeScene | QuestionScene;

const L = (en: string, ko: string): LocalizedText => ({ en, ko });

export const STORY: readonly Scene[] = [
  // 1. A Day at the Lab ------------------------------------------------------
  {
    id: "lab-intro",
    kind: "narrative",
    chapter: L("1. A Day at the Lab", "1. 연구실의 하루"),
    background: "scene_04_lab",
    figmaNode: "27:353",
    lines: [
      L(
        "{name}, an HCI researcher, heads to the lab for another day of research. Let's go! You've got this!",
        "HCI 연구자인 {name}은(는) 오늘도 열심히 연구실로 출근했다. 오늘도 아자아자 화이팅!",
      ),
    ],
  },
  {
    id: "q-tablets",
    kind: "question",
    chapter: L("1. A Day at the Lab", "1. 연구실의 하루"),
    background: "scene_03_lab_colleague",
    figmaNode: "27:365",
    speaker: L("Labmate", "연구 동료"),
    prompt: L(
      "We got a project with a senior center. They received 10 tablets, but no one uses them. What should we do?",
      "경로당 산학과제가 들어왔네.. 경로당에 태블릿 10대가 기증됐는데 아무도 쓰지 않는대. 어떡하지?",
    ),
    choices: [
      { id: "tv", poles: ["T", "V"], text: L("Build a voice interface and track usage.", "어르신용 음성 인터페이스를 만들고, 사용 시간이 몇 배 늘었는지 잰다") },
      { id: "ti", poles: ["T", "I"], text: L("Turn tablets into something else and observe.", "태블릿을 뜯어 전혀 다른 물건으로 바꿔 놓아두고 무슨 일이 생기는지 지켜본다") },
      { id: "pv", poles: ["P", "V"], text: L("Survey 100 seniors about non-use.", "어르신 100명에게 설문을 돌려 안 쓰는 이유 1위를 찾는다") },
      { id: "pi", poles: ["P", "I"], text: L("Spend a month chatting with seniors.", "한 달간 경로당에 출근해 화투판 옆에서 이야기를 듣는다") },
    ],
  },

  // 2. The Juniors Need Help -------------------------------------------------
  {
    id: "juniors-intro",
    kind: "narrative",
    chapter: L("2. The Juniors Need Help", "2. 후배들의 부탁"),
    background: "scene_juniors",
    figmaNode: "27:477",
    speaker: L("Junior A & B", "연구실 후배 A, B"),
    lines: [
      L("Research is so hard... Please be my mentor!", "ㅠㅠ 연구 너무 어렵다. 선배님 제 사수가 되어주세요..."),
      L("Me too!! I'm struggling even more!", "제 사수가 되어주세요!! 제가 더 힘들어요..."),
    ],
  },
  {
    id: "q-coauthor",
    kind: "question",
    chapter: L("2. The Juniors Need Help", "2. 후배들의 부탁"),
    background: "scene_juniors",
    figmaNode: "27:477",
    prompt: L(
      "Two juniors are researching devices for family communication. Whose project would you rather co-author?",
      "가족끼리 소통하는 기기와 관련한 산학 연구를 하는 후배 A, B가 있다. 어느 후배의 연구에 공저자로 참여하고 싶은가?",
    ),
    choices: [
      { id: "i", poles: ["I"], text: L("Study my own family closely and observe their stories over 3 years.", "1저자가 가족과 소통하는 기기를 직접 만들어 3년간 자기 집에서만 쓰고, 그 변화를 분석한다. 인터뷰 데이터 대부분은 연구자 본인과 부모님의 말이다.") },
      { id: "v", poles: ["V"], text: L("Track device usage across 200 families for 3 weeks.", "가족 소통 기기를 200가구에 나눠주고 3주간 사용 로그를 모아, 가족 간 유대가 강화되는지 알아본다.") },
    ],
  },

  // 3. Paper Reading Day -----------------------------------------------------
  {
    id: "q-reading-group",
    kind: "question",
    chapter: L("3. Paper Reading Day", "3. 논문 읽기 모임"),
    background: "scene_desk_thinking",
    figmaNode: "27:31248",
    prompt: L(
      "It's my turn to pick a paper for this week's lab reading group. What should I share?",
      "이번 주 우리 랩실의 논문 읽기 모임, 내가 같이 읽을 논문을 고를 차례다. 나는...",
    ),
    choices: [
      { id: "n", poles: ["N"], text: L("A classic HCI essay that feels new every time.", "읽을 때마다 새로운 HCI 고전 에세이") },
      { id: "x", poles: ["X"], text: L("An interesting column by a famous scholar from another field.", "전혀 다른 분야에서 건져온 유명 학자의 흥미로운 칼럼") },
    ],
  },

  // 4. My Next Research Topic ------------------------------------------------
  {
    id: "q-next-topic",
    kind: "question",
    chapter: L("4. My Next Research Topic", "4. 다음 연구 주제"),
    background: "scene_desk_thinking",
    figmaNode: "27:36493",
    prompt: L(
      "Technology keeps advancing. What direction should my next research take?",
      "기술이 발전하고 있는 이 시대에, 내 다음 연구 주제에 대한 고민이 깊어졌다. 어떤 식의 연구 접근을 해보아야 할까?",
    ),
    choices: [
      { id: "t", poles: ["T"], text: L("Study interactions between AI agents, without humans.", "기술 발전에 발맞춰, 인간을 제외한 AI 에이전트 간의 상호작용 방식을 관찰하고 연구한다") },
      { id: "p", poles: ["P"], text: L("Ask what people really need. Do we even need technology?", "기술이 포화된 시대일수록, 다시 진짜 우리에게 무엇이 필요한지 질문한다. 꼭 기술을 써야 하는지 되묻는다") },
    ],
  },

  // 5. AI Stole My Idea! -----------------------------------------------------
  {
    id: "ai-intro",
    kind: "narrative",
    chapter: L("5. AI Stole My Idea!", "5. AI가 내 아이디어를!"),
    background: "scene_desk_happy",
    figmaNode: "3:68",
    lines: [
      L("I've picked my topic! Let's get to work! Oh, but...", "앗 연구주제가 떠올랐다. 히히 열심히해봐야지! 앗 그런데..."),
    ],
  },
  {
    id: "q-ai",
    kind: "question",
    chapter: L("5. AI Stole My Idea!", "5. AI가 내 아이디어를!"),
    background: "scene_desk_frustrated",
    figmaNode: "29:40898",
    prompt: L(
      "I've picked my topic, but AI solved it overnight! What's next?",
      "AI가 내가 생각하고 있던 연구 주제를 하룻밤 만에 풀어버렸다. 내 다음 액션은...",
    ),
    choices: [
      { id: "s", poles: ["S"], text: L("Use AI as a tool and tackle a bigger problem.", "그 AI를 도구 삼아 더 큰 문제를 풀러 간다") },
      { id: "q", poles: ["Q"], text: L("Ask what we lose when AI does research for us.", "AI가 대신 연구하는 세상에서 우리가 잃는 것은 무엇인지 묻는다") },
    ],
  },

  // 6. A Late-Night Call -----------------------------------------------------
  {
    id: "call-intro",
    kind: "narrative",
    chapter: L("6. A Late-Night Call", "6. 새벽의 전화"),
    background: "scene_phone_ringing",
    figmaNode: "3:73",
    lines: [
      L("Research is tough... I guess I'm not alone. Ring ring!", "ㅠㅠ AI가 내 연구주제를 풀다니 연구 참 힘들다. 그치만 나만 힘든 건 아닌 것 같다. 띠리링 띠리링"),
    ],
  },
  {
    id: "q-call",
    kind: "question",
    chapter: L("6. A Late-Night Call", "6. 새벽의 전화"),
    background: "scene_phone_call",
    figmaNode: "29:44426",
    speaker: L("Fellow researcher", "연구 동료"),
    prompt: L(
      "A fellow researcher calls at 2 AM, crying about how hard research life is. What do I do?",
      "함께 연구하는 동료가 새벽 2시에 전화해서 요즘 연구생활이 힘들다고 운다. 나는...",
    ),
    choices: [
      { id: "sv", poles: ["S", "V"], text: L("\"Have you tried exercising and sleeping well?\"", "운동, 수면, 식사로 짠 검증된 회복 루틴을 보내준다") },
      { id: "si", poles: ["S", "I"], text: L("\"I know someone you should grab coffee with!\"", "\"이 사람이랑 대화해보면 어떨까\" 하고 내 촉으로 커피챗을 잡아준다") },
      { id: "qv", poles: ["Q", "V"], text: L("\"Let's look back on your day and find out why.\"", "요즘 연구 생활을 함께 되짚으며 삶이 왜 힘들어졌는지 찾아본다") },
      { id: "qi", poles: ["Q", "I"], text: L("\"What's being a researcher all about?\"", "\"나도 그래... 대체 연구자로 사는 것이란 뭘까?\"로 해 뜰 때까지 통화한다") },
    ],
  },

  // 7. Off to CHI! -----------------------------------------------------------
  {
    id: "chi-arrival",
    kind: "narrative",
    chapter: L("7. Off to CHI!", "7. CHI로 출발!"),
    background: "chi_01_arrival",
    figmaNode: "3:88",
    lines: [
      L("Yay! It's CHI time! Pittsburgh, here I come!", "히히 드디어 CHI 학회 가는 날 ~ 피츠버그 ~ 신난다."),
    ],
  },

  // 8. A Paper I Hate --------------------------------------------------------
  {
    id: "q-bad-paper",
    kind: "question",
    chapter: L("8. A Paper I Hate", "8. 마음에 안 드는 논문"),
    background: "chi_02_posters",
    figmaNode: "29:52487",
    prompt: L(
      "I really don't like this paper. How did it get accepted?",
      "아니 이 논문이 너무 마음에 안든다. 왜 붙은 걸까?",
    ),
    choices: [
      { id: "s", poles: ["S"], text: L("A paper that promises solutions but solves nothing.", "해결책을 내놓는다면서 실제로는 아무 문제도 풀지 못한 논문") },
      { id: "q", poles: ["Q"], text: L("A paper that solves everything but raises no new questions.", "문제는 깔끔하게 풀었는데 새로운 질문이 하나도 없는 논문") },
    ],
  },

  // 9. Conference Dinner -----------------------------------------------------
  {
    id: "q-dinner-table",
    kind: "question",
    chapter: L("9. Conference Dinner", "9. 학회 저녁 식사"),
    background: "chi_03_reception",
    figmaNode: "35:64276",
    prompt: L("Which table should I join?", "학회 저녁 식사 자리, 어느 테이블에 앉을까?"),
    choices: [
      { id: "tn", poles: ["T", "N"], text: L("HCI researchers discussing new prototypes.", "새 프로토타입 이야기로 시끄러운 HCI 연구자 테이블") },
      { id: "tx", poles: ["T", "X"], text: L("Engineers showcasing new gadgets.", "처음 보는 장비를 들고 온 다른 분야 엔지니어 테이블") },
      { id: "pn", poles: ["P", "N"], text: L("HCI researchers sharing interview stories.", "사용자 인터뷰 무용담을 나누는 HCI 연구자 테이블") },
      { id: "px", poles: ["P", "X"], text: L("Practitioners sharing field stories.", "현장에서 일하다 잠깐 들른 실무자들 테이블") },
    ],
  },

  // 10. What Makes a Good HCI Paper? ----------------------------------------
  {
    id: "q-good-paper",
    kind: "question",
    chapter: L("10. What Makes a Good HCI Paper?", "10. 좋은 HCI 논문이란?"),
    background: "chi_04_networking",
    figmaNode: "35:78962",
    prompt: L(
      "Over dinner, we debate what makes an HCI paper meaningful. What's my take?",
      "저녁 식사 자리, 테이블의 연구자들과 무엇이 좋은 HCI 논문인지에 대해 토론했다. 나의 의견은?",
    ),
    choices: [
      { id: "x", poles: ["X"], text: L("Being widely cited outside HCI matters more.", "HCI 바깥에서 널리 인용되는 것이 더 의미 있는 연구의 신호다") },
      { id: "n", poles: ["N"], text: L("Being widely cited within HCI matters more.", "HCI 커뮤니티 안에서 널리 인용되는 것이 더 의미 있는 연구의 신호다") },
    ],
  },
];

export const QUESTION_SCENES = STORY.filter(
  (s): s is QuestionScene => s.kind === "question",
);

export function getScene(id: string): Scene | undefined {
  return STORY.find((s) => s.id === id);
}

export function nextSceneId(id: string): string | null {
  const i = STORY.findIndex((s) => s.id === id);
  if (i < 0 || i + 1 >= STORY.length) return null;
  return STORY[i + 1].id;
}

/** Replace `{name}` placeholders in storyline text. */
export function fill(text: string, name: string): string {
  return text.replaceAll("{name}", name || "You");
}
