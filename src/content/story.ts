import type { Pole } from "./axes";

/**
 * The HCIrti scenario, screen by screen.
 *
 * Source of truth: Figma page "Flow", section "시나리오" (frames 0 … 13-Result).
 * Columns are chapters, rows are the order inside a chapter. Frames named
 * "(transition)" / "(fadeout)" / "(fadein)" only connect scenes and carry no
 * text; "(loading)" frames show while the result is computed.
 *
 * How a screen advances (from the design brief):
 *   - `choice`: tapping a choice records the answer and moves on
 *   - `next`:   the NEXT>> button moves on
 *   - `auto`:   no button; moves on after `durationMs`
 *
 * Screen ids and choice ids are persisted (localStorage + DB): never rename
 * them, only add new ones.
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

export interface Bubble {
  text: LocalizedText;
  /** Dark bubble = the player's thoughts (desk scenes); light = spoken dialogue. */
  tone: "dark" | "light";
  /** Where the bubble floats over the scene. */
  placement: "top-left" | "top-right" | "top-center" | "mid-left";
  /** Optional portrait shown beside the bubble (e.g. the caller), under /public/sprites. */
  portrait?: string;
}

interface ScreenBase {
  id: string;
  /** Figma frame name, for cross-referencing the design. */
  figma: string;
  /** File under /public/scenes (without .png). */
  background: string;
  /** Fade from black when this screen appears. */
  fadeIn?: boolean;
  /** Fade to black before leaving this screen. */
  fadeOut?: boolean;
  bubbles?: readonly Bubble[];
  /** Narration / caption at the bottom of the screen (pixel font). */
  caption?: LocalizedText;
  /** Large floating sound effect text ("Ring ring!"). */
  sfx?: LocalizedText;
}

export interface NextScreen extends ScreenBase {
  advance: "next";
}

export interface AutoScreen extends ScreenBase {
  advance: "auto";
  durationMs: number;
}

export interface ChoiceScreen extends ScreenBase {
  advance: "choice";
  /** Which question this screen answers; several screens never share one. */
  questionId: string;
  choices: readonly Choice[];
}

export interface LoadingScreen {
  id: string;
  figma: string;
  advance: "loading";
  durationMs: number;
}

export type Screen = NextScreen | AutoScreen | ChoiceScreen | LoadingScreen;

const L = (en: string, ko: string): LocalizedText => ({ en, ko });

const BEAT = 1400; // ms for a "(transition)" frame: the scene alone, no text
const LINGER = 3000; // ms for a caption with no NEXT button

// Questions ----------------------------------------------------------------

const Q = {
  tablets: [
    { id: "tv", poles: ["T", "V"], text: L("Build a voice interface and track usage.", "어르신용 음성 인터페이스를 만들고, 사용 시간이 몇 배 늘었는지 잰다") },
    { id: "ti", poles: ["T", "I"], text: L("Turn tablets into something else and observe.", "태블릿을 뜯어 전혀 다른 물건으로 바꿔 놓아두고 무슨 일이 생기는지 지켜본다") },
    { id: "pv", poles: ["P", "V"], text: L("Survey 100 seniors about non-use.", "어르신 100명에게 설문을 돌려 안 쓰는 이유 1위를 찾는다") },
    { id: "pi", poles: ["P", "I"], text: L("Spend a month chatting with seniors.", "한 달간 경로당에 출근해 화투판 옆에서 이야기를 듣는다") },
  ],
  coauthor: [
    { id: "i", poles: ["I"], text: L("Study my own family closely and observe their stories over 3 years.", "내 가족과 3년간 직접 써보며 그 변화를 가까이서 관찰한다") },
    { id: "v", poles: ["V"], text: L("Track device usage across 200 families for 3 weeks.", "200가구에 기기를 나눠주고 3주간 사용 로그를 추적한다") },
  ],
  reading: [
    { id: "n", poles: ["N"], text: L("A classic HCI essay that feels new every time", "읽을 때마다 새로운 HCI 고전 에세이") },
    { id: "x", poles: ["X"], text: L("An interesting column by a famous scholar from another field", "전혀 다른 분야 유명 학자의 흥미로운 칼럼") },
  ],
  topic: [
    { id: "t", poles: ["T"], text: L("Study interactions between AI agents, without humans.", "인간을 제외한 AI 에이전트 간 상호작용을 연구한다") },
    { id: "p", poles: ["P"], text: L("Ask what people really need. Do we even need technology?", "사람들에게 정말 필요한 게 뭔지 묻는다. 꼭 기술이어야 할까?") },
  ],
  ai: [
    { id: "s", poles: ["S"], text: L("Use AI as a tool and tackle a bigger problem.", "그 AI를 도구 삼아 더 큰 문제를 풀러 간다") },
    { id: "q", poles: ["Q"], text: L("Ask what we lose when AI does research for us.", "AI가 대신 연구하는 세상에서 우리가 잃는 것은 무엇인지 묻는다") },
  ],
  call: [
    { id: "sv", poles: ["S", "V"], text: L("\"Have you tried exercising and sleeping well?\"", "\"운동이랑 잠은 잘 챙기고 있어?\"") },
    { id: "si", poles: ["S", "I"], text: L("\"I know someone you should grab coffee with!\"", "\"너랑 커피챗 하면 좋을 사람이 있어!\"") },
    { id: "qv", poles: ["Q", "V"], text: L("\"Let's look back on your day and find out why.\"", "\"요즘 하루를 같이 되짚어보고 이유를 찾아보자.\"") },
    { id: "qi", poles: ["Q", "I"], text: L("\"What's being a researcher all about?\"", "\"대체 연구자로 사는 것이란 뭘까?\"") },
  ],
  badPaper: [
    { id: "s", poles: ["S"], text: L("A paper that promises solutions but solves nothing.", "해결책을 내놓는다면서 실제로는 아무것도 풀지 못한 논문") },
    { id: "q", poles: ["Q"], text: L("A paper that solves everything but raises no new questions.", "문제는 다 풀었는데 새로운 질문이 하나도 없는 논문") },
  ],
  table: [
    { id: "tn", poles: ["T", "N"], text: L("HCI researchers discussing new prototypes.", "새 프로토타입 이야기로 시끄러운 HCI 연구자 테이블") },
    { id: "tx", poles: ["T", "X"], text: L("Engineers showcasing new gadgets.", "처음 보는 장비를 들고 온 다른 분야 엔지니어 테이블") },
    { id: "pn", poles: ["P", "N"], text: L("HCI researchers sharing interview stories.", "사용자 인터뷰 무용담을 나누는 HCI 연구자 테이블") },
    { id: "px", poles: ["P", "X"], text: L("Practitioners sharing field stories.", "현장에서 잠깐 들른 실무자들 테이블") },
  ],
  goodPaper: [
    { id: "x", poles: ["X"], text: L("Being widely cited outside HCI matters more.", "HCI 바깥에서 널리 인용되는 것이 더 중요하다") },
    { id: "n", poles: ["N"], text: L("Being widely cited within HCI matters more.", "HCI 안에서 널리 인용되는 것이 더 중요하다") },
  ],
} as const satisfies Record<string, readonly Choice[]>;

// Recurring lines ------------------------------------------------------------

const tabletsPrompt = L(
  "We got a project with a senior center. They received 10 tablets, but no one uses them. What should we do?",
  "경로당 산학과제가 들어왔네. 태블릿 10대가 기증됐는데 아무도 안 쓴대. 어떡하지?",
);
const juniorBubbles: readonly Bubble[] = [
  { tone: "light", placement: "top-right", text: L("Research is so hard... Please be my mentor!", "연구 너무 어려워요... 제 사수가 되어주세요!") },
  { tone: "light", placement: "mid-left", text: L("Me too!!", "저도요!!") },
];
const coauthorCaption = L(
  "Whose family communication device study would you co-author?",
  "가족 소통 기기 연구, 어느 후배의 공저자가 될래?",
);
const readingPrompt = L("It's my turn to pick a paper for this week's lab reading group. What should I share?", "이번 주 랩 논문 읽기 모임, 내가 논문을 고를 차례다. 뭘 가져갈까?");
const topicPrompt = L("Technology keeps advancing. What direction should my next research take?", "기술은 계속 발전하는데, 내 다음 연구는 어느 방향으로 가야 할까?");
const aiPrompt = L("I've picked my topic, but AI solved it overnight! What's next?", "주제를 정했는데 AI가 하룻밤 만에 풀어버렸다! 이제 어쩌지?");
const callBubble: Bubble = {
  tone: "light",
  placement: "top-right",
  portrait: "caller",
  text: L("“Hey, buddy... Research life has been so hard lately...”", "“야... 요즘 연구 생활 너무 힘들다...”"),
};
const badPaperBubble: Bubble = { tone: "light", placement: "top-left", text: L("Hmm... I'm not quite convinced by this paper.", "흠... 이 논문은 영 설득이 안 되는데.") };
const tableBubble: Bubble = { tone: "light", placement: "top-center", text: L("Which table should I join?", "어느 테이블에 앉을까?") };
const goodPaperBubble: Bubble = { tone: "light", placement: "top-right", text: L("What do you think makes an HCI paper meaningful?", "HCI 논문이 의미 있으려면 뭐가 중요할까?") };

// The scenario -----------------------------------------------------------------

export const SCENARIO: readonly Screen[] = [
  // 1 · A day at the lab
  { id: "1", figma: "1", background: "lab_walk", advance: "next",
    caption: L("{name}, an HCI researcher, heads to the lab for another day of research.", "HCI 연구자 {name}, 오늘도 연구하러 연구실로 향한다.") },

  // 2 · The senior-center tablets
  { id: "2-1a", figma: "2-1", background: "lab_colleague", advance: "auto", durationMs: LINGER,
    caption: L("hmm... something tells you today's going to be busy day...", "흠... 왠지 오늘은 바쁜 하루가 될 것 같은데...") },
  { id: "2-1b", figma: "2-1", background: "lab_colleague", advance: "next",
    bubbles: [{ tone: "light", placement: "top-left", text: tabletsPrompt }] },
  { id: "2-2", figma: "2-2", background: "lab_colleague", advance: "choice", questionId: "q-tablets",
    bubbles: [{ tone: "light", placement: "top-left", text: tabletsPrompt }], choices: Q.tablets },

  // 3 · The juniors
  { id: "3-0", figma: "3-0", background: "lab_walk", advance: "auto", durationMs: BEAT },
  { id: "3-1", figma: "3-1", background: "lab_juniors", advance: "next",
    caption: L("OH? You spot two junior lab members heading your way.", "오? 연구실 후배 둘이 이쪽으로 오고 있다.") },
  { id: "3-2", figma: "3-2", background: "lab_juniors", advance: "next", bubbles: juniorBubbles, caption: coauthorCaption },
  { id: "3-3", figma: "3-3", background: "lab_juniors", advance: "choice", questionId: "q-coauthor",
    bubbles: juniorBubbles, caption: coauthorCaption, choices: Q.coauthor },

  // 4 · Paper reading day
  { id: "4-0", figma: "4-0 (fadeout/fadein)", background: "desk_happy", advance: "auto", durationMs: BEAT, fadeIn: true },
  { id: "4-1", figma: "4-1", background: "desk_happy", advance: "next",
    bubbles: [{ tone: "dark", placement: "top-left", text: readingPrompt }] },
  { id: "4-2", figma: "4-2", background: "desk_happy", advance: "choice", questionId: "q-reading-group",
    bubbles: [{ tone: "dark", placement: "top-left", text: readingPrompt }], choices: Q.reading },

  // 5 · My next research topic
  { id: "5-0", figma: "5-0 (transition)", background: "desk_thinking", advance: "auto", durationMs: BEAT },
  { id: "5-1", figma: "5-1", background: "desk_thinking", advance: "next",
    bubbles: [{ tone: "dark", placement: "top-left", text: topicPrompt }] },
  { id: "5-2", figma: "5-2", background: "desk_thinking", advance: "choice", questionId: "q-next-topic",
    bubbles: [{ tone: "dark", placement: "top-left", text: topicPrompt }], choices: Q.topic },

  // 6 · AI stole my idea
  { id: "6-0a", figma: "6-0", background: "desk_happy", advance: "next",
    caption: L("this could be an exciting new direction. let's see where it takes me!", "꽤 설레는 방향인데? 어디까지 가나 한번 보자!") },
  { id: "6-0b", figma: "6-0 (transition)", background: "desk_happy", advance: "auto", durationMs: BEAT },
  { id: "6-1", figma: "6-1", background: "desk_frustrated", advance: "next",
    bubbles: [{ tone: "dark", placement: "top-left", text: aiPrompt }] },
  { id: "6-2", figma: "6-2", background: "desk_frustrated", advance: "choice", questionId: "q-ai",
    bubbles: [{ tone: "dark", placement: "top-left", text: aiPrompt }], choices: Q.ai },

  // 7 · A late-night call
  { id: "7-0", figma: "7-0", background: "desk_phone_ringing", advance: "next", sfx: L("Ring ring!", "띠리링!") },
  { id: "7-1", figma: "7-1", background: "desk_phone_call", advance: "next", bubbles: [callBubble] },
  { id: "7-2", figma: "7-2", background: "desk_phone_call", advance: "choice", questionId: "q-call",
    bubbles: [callBubble], choices: Q.call },
  { id: "7-3", figma: "7-3", background: "desk_phone_call", advance: "next", fadeOut: true,
    caption: L("Research is tough... but I'm glad we're in this together!", "연구는 힘들지만... 같이 하는 사람이 있어서 다행이야!") },

  // 8 · Off to CHI
  { id: "8-0", figma: "8-0 (fadein)", background: "chi_01_arrival", advance: "auto", durationMs: BEAT, fadeIn: true },
  { id: "8-1", figma: "8-1", background: "chi_01_arrival", advance: "next",
    caption: L("yay! it's chi time! pittsburgh, here i come!", "와! 드디어 CHI! 피츠버그, 간다!") },
  { id: "8-2", figma: "8-2", background: "chi_01_arrival", advance: "next",
    caption: L("So much to see! Where should I start?", "볼 게 너무 많다! 어디부터 가지?") },

  // 9 · A paper I hate
  { id: "9-0", figma: "9-0 (transition)", background: "chi_01_arrival", advance: "auto", durationMs: BEAT },
  { id: "9-1", figma: "9-1", background: "chi_02_posters", advance: "next", bubbles: [badPaperBubble] },
  { id: "9-2", figma: "9-2", background: "chi_02_posters", advance: "choice", questionId: "q-bad-paper",
    bubbles: [badPaperBubble], choices: Q.badPaper },

  // 10 · Conference dinner
  { id: "10-0a", figma: "10-0 (transition)", background: "chi_03_reception", advance: "auto", durationMs: BEAT },
  { id: "10-0b", figma: "10-0", background: "chi_03_reception", advance: "next",
    caption: L("Wow! The room is buzzing with researchers!", "와! 연구자들로 북적북적하다!") },
  { id: "10-1", figma: "10-1", background: "chi_03_reception", advance: "next", bubbles: [tableBubble] },
  { id: "10-2", figma: "10-2", background: "chi_03_reception", advance: "choice", questionId: "q-dinner-table",
    bubbles: [tableBubble], choices: Q.table },

  // 11 · What makes a good HCI paper?
  { id: "11-0", figma: "11-0 (transition)", background: "chi_04_networking", advance: "auto", durationMs: BEAT },
  { id: "11-1a", figma: "11-1", background: "chi_04_networking", advance: "next", bubbles: [goodPaperBubble] },
  { id: "11-1b", figma: "11-1", background: "chi_04_networking", advance: "auto", durationMs: LINGER,
    bubbles: [goodPaperBubble, { tone: "light", placement: "mid-left", text: L("I think...", "내 생각엔...") }] },
  { id: "11-2", figma: "11-2", background: "chi_04_networking", advance: "choice", questionId: "q-good-paper",
    bubbles: [goodPaperBubble, { tone: "light", placement: "mid-left", text: L("I think...", "내 생각엔...") }], choices: Q.goodPaper },

  // 12 · Loading
  { id: "12-0", figma: "12-0 (transition)", background: "chi_04_networking", advance: "auto", durationMs: BEAT, fadeOut: true },
  { id: "12-loading", figma: "12-1 / 12-2 (loading)", advance: "loading", durationMs: 3200 },
];

// Helpers -------------------------------------------------------------------------

export interface QuestionScene {
  id: string;
  choices: readonly Choice[];
}

/** One entry per question, in play order. Used by the scoring engine. */
export const QUESTION_SCENES: readonly QuestionScene[] = SCENARIO.filter(
  (s): s is ChoiceScreen => s.advance === "choice",
).map((s) => ({ id: s.questionId, choices: s.choices }));

export function screenIndex(id: string): number {
  return SCENARIO.findIndex((s) => s.id === id);
}

export function getScreen(id: string): Screen | undefined {
  return SCENARIO[screenIndex(id)];
}

export function nextScreenId(id: string): string | null {
  const i = screenIndex(id);
  if (i < 0 || i + 1 >= SCENARIO.length) return null;
  return SCENARIO[i + 1].id;
}

export const FIRST_SCREEN_ID = SCENARIO[0].id;

/** Replace `{name}` placeholders in storyline text. */
export function fill(text: string, name: string): string {
  return text.replaceAll("{name}", name || "You");
}
