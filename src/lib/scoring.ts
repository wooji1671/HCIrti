import { AXES, type AxisDef, type Pole, oppositePole } from "@/content/axes";
import { QUESTION_SCENES } from "@/content/story";
import { TYPES, type TypeCode, type TypeDef, isTypeCode } from "@/content/types";

/** sceneId -> choiceId */
export type Answers = Readonly<Record<string, string>>;

export type PoleCounts = Record<Pole, number>;

export interface AxisScore {
  axis: AxisDef;
  /** Winning pole for this axis. */
  pole: Pole;
  left: number;
  right: number;
  /** 0..1 share of the *left* pole. 0.5 means a tie (resolved toward `left`). */
  leftRatio: number;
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

export function tally(answers: Answers): PoleCounts {
  const counts = emptyCounts();
  for (const scene of QUESTION_SCENES) {
    const choiceId = answers[scene.id];
    if (!choiceId) continue;
    const choice = scene.choices.find((c) => c.id === choiceId);
    if (!choice) continue;
    for (const pole of choice.poles) counts[pole] += 1;
  }
  return counts;
}

export function isComplete(answers: Answers): boolean {
  return QUESTION_SCENES.every((s) => answers[s.id] !== undefined);
}

export function progress(answers: Answers): { answered: number; total: number } {
  const answered = QUESTION_SCENES.filter((s) => answers[s.id] !== undefined).length;
  return { answered, total: QUESTION_SCENES.length };
}

export function scoreAxes(counts: PoleCounts): AxisScore[] {
  return AXES.map((axis) => {
    const left = counts[axis.left.pole];
    const right = counts[axis.right.pole];
    const total = left + right;
    // Ties resolve toward the left pole (T, S, V, X). Every axis has an odd
    // number of votes in the current storyline, so ties should not occur.
    const pole = left >= right ? axis.left.pole : axis.right.pole;
    return { axis, pole, left, right, leftRatio: total === 0 ? 0.5 : left / total };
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
