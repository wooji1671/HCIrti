import { AXES, type AxisDef, type Pole, oppositePole } from "@/content/axes";
import { SCENARIO, type ChoiceScreen } from "@/content/story";
import { TYPES, type TypeCode, type TypeDef, isTypeCode } from "@/content/types";
import type { Answers } from "@/store/game";

/**
 * Scoring, as written up in the Figma Flow page → "채점 로직" section.
 *
 * Every choice gives 1 vote to one or two poles. Three questions count
 * double so that every axis receives an odd number of votes (5) and a tie
 * is impossible.
 */
export const QUESTION_WEIGHTS: Readonly<Record<string, number>> = {
  "q-tablets": 2, // 2-2 → T/P, V/I
  "q-reading-group": 2, // 4-2 → X/N
  "q-ai": 2, // 6-2 → S/Q
};

export const QUESTIONS: readonly ChoiceScreen[] = SCENARIO.filter(
  (s): s is ChoiceScreen => s.advance === "choice",
);

export type PoleCounts = Record<Pole, number>;

export interface AxisScore {
  axis: AxisDef;
  /** Winning pole. */
  pole: Pole;
  left: number;
  right: number;
  total: number;
  /** Votes for the winner (3, 4 or 5 of 5). */
  winnerVotes: number;
}

export interface GameResult {
  code: TypeCode;
  type: TypeDef;
  /** The type on the opposite pole of every axis. */
  complement: TypeDef;
  axes: AxisScore[];
  counts: PoleCounts;
}

export function emptyCounts(): PoleCounts {
  return { T: 0, P: 0, S: 0, Q: 0, V: 0, I: 0, X: 0, N: 0 };
}

export function weightOf(questionId: string): number {
  return QUESTION_WEIGHTS[questionId] ?? 1;
}

export function tally(answers: Answers): PoleCounts {
  const counts = emptyCounts();
  for (const q of QUESTIONS) {
    const choice = q.choices.find((c) => c.id === answers[q.questionId]);
    if (!choice) continue;
    for (const pole of choice.poles) counts[pole] += weightOf(q.questionId);
  }
  return counts;
}

export function isComplete(answers: Answers): boolean {
  return QUESTIONS.every((q) => answers[q.questionId] !== undefined);
}

/** The pole of `axis` a choice votes for, if it votes on that axis. */
export function poleOn(axis: AxisDef, choice: { poles: readonly Pole[] }): Pole | undefined {
  return choice.poles.find((p) => p === axis.left.pole || p === axis.right.pole);
}

/**
 * The questions that vote on an axis (those with a choice for one of its
 * poles), in story order, each with its number in the story (1 … 11). A
 * question whose choices name two poles is under both of their axes.
 */
export function questionsOn(axis: AxisDef): { n: number; q: ChoiceScreen }[] {
  return QUESTIONS.map((q, i) => ({ n: i + 1, q })).filter(({ q }) => q.choices.some((c) => poleOn(axis, c)));
}

/** Total votes an axis can receive once every question is answered. */
export function axisVoteTotal(axis: AxisDef): number {
  return questionsOn(axis).reduce((n, { q }) => n + weightOf(q.questionId), 0);
}

export function scoreAxes(counts: PoleCounts): AxisScore[] {
  return AXES.map((axis) => {
    const left = counts[axis.left.pole];
    const right = counts[axis.right.pole];
    if (left === right) {
      // Cannot happen with the current weights (every axis has an odd total);
      // fall back deterministically rather than crash.
      console.warn(`[scoring] tie on axis ${axis.id}`);
    }
    const pole = left >= right ? axis.left.pole : axis.right.pole;
    return { axis, pole, left, right, total: left + right, winnerVotes: Math.max(left, right) };
  });
}

export function codeFromAxes(axes: AxisScore[]): TypeCode {
  const code = axes.map((a) => a.pole).join("");
  if (!isTypeCode(code)) throw new Error(`Invalid type code: ${code}`);
  return code;
}

export function complementOf(code: TypeCode): TypeCode {
  const flipped = (code.split("") as Pole[]).map(oppositePole).join("");
  if (!isTypeCode(flipped)) throw new Error(`Invalid complement: ${flipped}`);
  return flipped;
}

export function computeResult(answers: Answers): GameResult {
  const counts = tally(answers);
  const axes = scoreAxes(counts);
  const code = codeFromAxes(axes);
  return { code, type: TYPES[code], complement: TYPES[complementOf(code)], axes, counts };
}

/**
 * Answers that yield a given type: pick, per question, the first choice
 * whose poles are all on the wanted side. Used by tests and the demo tool.
 */
export function answersForType(code: TypeCode): Answers {
  const wanted = new Set(code.split("") as Pole[]);
  const answers: Record<string, string> = {};
  for (const q of QUESTIONS) {
    const best = q.choices.find((c) => c.poles.every((p) => wanted.has(p))) ?? q.choices[0];
    answers[q.questionId] = best.id;
  }
  return answers;
}
