"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { At, Stage } from "@/components/Stage";
import { AXIS_COLORS, RESULT } from "@/content/layout";
import { TYPES, isTypeCode } from "@/content/types";
import { isSupabaseConfigured } from "@/lib/env";
import { computeResult, isComplete, type AxisScore } from "@/lib/scoring";
import type { TypeStatRow } from "@/lib/supabase/database.types";
import { fetchTypeStats, saveResult } from "@/lib/sync";
import { useGame } from "@/store/game";

/** Figma frame "13-Result" (402×1345). */
export default function ResultPage() {
  const router = useRouter();
  const g = useGame();
  const complete = isComplete(g.answers);
  const result = useMemo(() => (complete ? computeResult(g.answers) : null), [complete, g.answers]);
  const [stats, setStats] = useState<TypeStatRow[] | null>(null);

  useEffect(() => {
    if (!complete) router.replace("/play");
  }, [complete, router]);

  useEffect(() => {
    if (!result) return;
    // The loading screen already saved; this upsert covers reloads, then stats include the player.
    void saveResult({ sessionId: g.sessionId, answers: g.answers }).then(fetchTypeStats).then(setStats);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.code]);

  if (!result) return null;
  const { type, complement, axes } = result;
  const R = RESULT;

  return (
    <Stage height={R.h} background="#fef4ff">
      <At {...R.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px]">
        {g.name || "Your"}&apos;s HCIrti type is...
      </At>
      <At {...R.code} className="font-press text-purple text-center text-[44px] leading-[1.5] tracking-[-0.5px]">
        {type.code}
      </At>
      <At {...R.name} className="font-silk text-purple text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        {type.name}
      </At>
      <At {...R.avatar}>
        <Image src={type.avatar} alt={type.name} width={222} height={286} className="pixel h-full w-full object-contain object-bottom" priority />
      </At>
      <At {...R.description} className="font-jersey25 text-ink text-[18px] leading-[1.5] tracking-[-0.2px]">
        {type.description}
      </At>

      {axes.map((a, i) => (
        <AxisRow key={a.axis.id} score={a} index={i} />
      ))}

      <At {...R.complementTitle} className="font-jersey25 text-purple text-[20px] leading-[1.5] tracking-[-0.2px]">
        Find Your Complementary HCIrti Researcher!
      </At>
      <At {...R.complementDescription} className="font-jersey25 text-ink text-[18px] leading-[1.5] tracking-[-0.2px]">
        {complement.description}
      </At>
      <At {...R.complementAvatar}>
        <Image src={complement.avatar} alt={complement.name} width={222} height={286} className="pixel h-full w-full object-contain object-bottom" />
      </At>
      <At {...R.complementCode} className="font-press text-purple text-center text-[22px] leading-[1.5] tracking-[-0.2px]">
        {complement.code}
      </At>

      <At {...R.statsTitle} className="font-silk text-ink text-[16px] leading-[1.5] tracking-[-0.2px]">
        CHI 2027 HCIrti Stats
      </At>
      <At x={0} y={R.cards.y} w={402} h={R.cards.h} className="overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
        <div className="flex h-full" style={{ paddingLeft: R.cards.x, paddingRight: R.cards.x, gap: R.cards.gap, width: "max-content" }}>
          {stats && stats.length > 0 ? (
            stats.map((s) => <StatCard key={s.type_code} stat={s} />)
          ) : (
            <p className="font-jersey25 text-ink/60 self-center text-[16px]">
              {isSupabaseConfigured ? "Loading..." : "Stats appear once the server is configured."}
            </p>
          )}
        </div>
      </At>

      <button
        type="button"
        onClick={() => router.push("/card")}
        className="absolute cursor-pointer active:translate-y-[2px]"
        style={{ left: R.button.x, top: R.button.y, width: R.button.w, height: R.button.h }}
      >
        <Image src="/ui/button_270x65.png" alt="" width={540} height={130} className="pixel absolute inset-0 h-full w-full" />
        <span className="font-silk absolute inset-0 flex items-center justify-center text-[16px] tracking-[-0.2px] text-white">
          Create Shareable Card
        </span>
      </button>
    </Stage>
  );
}

/** One axis: VT323 label, 4-segment pixel meter filled from the winning side, pole names either side. */
function AxisRow({ score, index }: { score: AxisScore; index: number }) {
  const L = RESULT.axes[index];
  const { axis } = score;
  const total = score.left + score.right;
  const leftWins = score.pole === axis.left.pole;
  const share = total === 0 ? 0 : Math.max(score.left, score.right) / total;
  const filled = Math.round(share * 4);
  const segs = Array.from({ length: 4 }, (_, i) => (leftWins ? i < filled : i >= 4 - filled));
  return (
    <>
      <At {...L.label} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
        {axis.question}
      </At>
      <At {...L.left} className={`font-jersey25 text-ink text-[16px] leading-[1.5] tracking-[-0.2px] ${leftWins ? "" : "opacity-50"}`}>
        {axis.left.label}
      </At>
      <At {...L.right} className={`font-jersey25 text-ink text-right text-[16px] leading-[1.5] tracking-[-0.2px] ${leftWins ? "opacity-50" : ""}`}>
        {axis.right.label}
      </At>
      <At {...L.bar} role="meter" aria-valuemin={0} aria-valuemax={4} aria-valuenow={filled} aria-label={`${axis.left.label} vs ${axis.right.label}`}>
        {/* Figma "Group 19": 6px ink frame, white gutters, four 34px cells */}
        <div className="absolute inset-0 bg-[#393638]" />
        <div className="absolute inset-y-[6px] inset-x-[6px] flex gap-[7px] bg-white px-[7px] py-[3px]">
          {segs.map((on, i) => (
            <div key={i} className="flex-1" style={{ background: on ? AXIS_COLORS[index] : "#d9d9d9" }} />
          ))}
        </div>
      </At>
    </>
  );
}

function StatCard({ stat }: { stat: TypeStatRow }) {
  const C = RESULT.card;
  const t = isTypeCode(stat.type_code) ? TYPES[stat.type_code] : null;
  return (
    <div className="relative shrink-0" style={{ width: RESULT.cards.w, height: RESULT.cards.h }}>
      <Image src="/ui/card_135x180.png" alt="" width={270} height={360} className="pixel absolute inset-0 h-full w-full" />
      {t && (
        <At {...C.avatar}>
          <Image src={t.avatar} alt="" width={222} height={286} className="pixel h-full w-full object-contain object-bottom" />
        </At>
      )}
      <At x={C.code.x} y={C.code.y} className="font-press text-purple text-[16px] leading-[1.5] tracking-[-0.2px]">
        {stat.type_code}
      </At>
      <At x={C.pct.x} y={C.pct.y} className="font-jersey25 text-[16px] leading-[1.5] tracking-[-0.2px] text-[#ff3d3d]">
        {Math.round(stat.share * 100)}%
      </At>
      <At x={C.name.x} y={C.name.y} w={C.name.w} className="font-jersey25 text-ink truncate text-[16px] leading-[1.5] tracking-[-0.2px]">
        {t?.name}
      </At>
    </div>
  );
}
