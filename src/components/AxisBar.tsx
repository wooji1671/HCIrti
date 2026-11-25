import type { AxisScore } from "@/lib/scoring";
import type { Locale } from "@/store/game";

const FILL: Record<string, string> = {
  approach: "bg-axis-tech",
  outcome: "bg-axis-solve",
  argument: "bg-axis-validate",
  community: "bg-axis-external",
};

export function AxisBar({ score, locale }: { score: AxisScore; locale: Locale }) {
  const { axis, leftRatio } = score;
  const pct = Math.round(leftRatio * 100);
  return (
    <div className="px-4">
      <div className="font-pixel text-ink/60 mb-1 text-center text-[8px]">{axis.question[locale]}</div>
      <div className="flex items-center gap-2 text-xs">
        <span className={`w-16 ${score.pole === axis.left.pole ? "font-bold" : "opacity-60"}`}>
          {axis.left.label[locale]}
        </span>
        <div
          className="border-ink relative h-4 flex-1 border-2 bg-white"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label={`${axis.left.label.en} ${pct}%`}
        >
          <div className={`h-full ${FILL[axis.id]}`} style={{ width: `${pct}%` }} />
        </div>
        <span className={`w-16 text-right ${score.pole === axis.right.pole ? "font-bold" : "opacity-60"}`}>
          {axis.right.label[locale]}
        </span>
      </div>
    </div>
  );
}
