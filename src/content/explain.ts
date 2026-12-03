import type { AxisId } from "@/content/axes";

/**
 * The result explanation's card for each axis: what the axis is about, in the
 * words of the Figma Flow page's section "결과 설명" (226:185), and its picture.
 *
 * The section has one line per axis, "T/P: Where to start. from a new
 * capability, or a human need.": the title up to the full stop, and the rest,
 * which the card breaks at its comma (the first half is the axis's left pole,
 * the second its right). "Where to Start" has its capital from the owner's
 * sketch of the card, like the other three titles have theirs in the section.
 *
 * The pictures are the section's four (one character's run from START to GOAL),
 * built by `scripts/assets/build-explain.py`: one scale, one ground line, saved
 * at three times the size given here (frame pixels). Which picture goes with
 * which axis is by what they show, as their names in the file run (image 148 …
 * 151): the START sign for where to start, the "?" and the target for what to
 * aim for, the chart and the magnifier for how to argue, the GOAL for where to
 * contribute.
 */
export interface Explainer {
  title: string;
  lines: readonly [string, string];
  picture: { src: string; w: number; h: number };
}

export const EXPLAINERS: Readonly<Record<AxisId, Explainer>> = {
  approach: {
    title: "Where to Start",
    lines: ["from a new capability,", "or a human need."],
    picture: { src: "/explain/start.webp", w: 71, h: 59 },
  },
  outcome: {
    title: "What to Aim for",
    lines: ["a solution,", "or a deeper question."],
    picture: { src: "/explain/aim.webp", w: 80, h: 82 },
  },
  argument: {
    title: "How to Argue",
    lines: ["through evidence,", "or interpretation."],
    picture: { src: "/explain/argue.webp", w: 85, h: 82 },
  },
  community: {
    title: "Where to Contribute",
    lines: ["across other fields,", "or HCI itself."],
    picture: { src: "/explain/goal.webp", w: 78, h: 76 },
  },
};
