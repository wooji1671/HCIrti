"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { At, Stage } from "@/components/Stage";
import { AXIS_COLORS, AXIS_EMPTY, RESULT } from "@/content/layout";
import { TYPES, isTypeCode, type TypeDef } from "@/content/types";
import { isSupabaseConfigured } from "@/lib/env";
import { computeResult, isComplete, type AxisScore } from "@/lib/scoring";
import type { TypeStatRow } from "@/lib/supabase/database.types";
import { fetchTypeStats } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const R = RESULT;

/** Figma frame "15-Result" (402×1507). */
export default function ResultPage() {
  const router = useRouter();
  const g = useGame();
  const complete = isComplete(g.answers);
  const result = useMemo(() => (complete ? computeResult(g.answers) : null), [complete, g.answers]);
  const [stats, setStats] = useState<TypeStatRow[] | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const hydrated = useHydrated();
  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!complete) router.replace("/play");
  }, [hydrated, g.name, complete, router]);

  useEffect(() => {
    if (!result) return;
    void fetchTypeStats().then(setStats);
  }, [result]);

  if (!hydrated || !result) return null;
  const { type, complement, axes } = result;

  return (
    <Stage height={R.h} background="#fef4ff">
      <At {...R.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        {g.name}&apos;s HCIrti type is...
      </At>
      <At {...R.code} className="font-press text-purple text-center text-[44px] leading-[1.5] tracking-[-0.5px]">
        {type.code}
      </At>
      <At {...R.name} className="font-silk text-bubble-text text-center text-[16px] leading-[1.5] font-bold tracking-[-0.2px] uppercase">
        {type.name}
      </At>

      <Avatar type={type} box={R.avatar} scale={R.avatarScale.main} priority />
      <At {...R.description} className="font-jersey25 text-ink text-[18px] leading-[1.5] tracking-[-0.2px]">
        {type.description}
      </At>

      {axes.map((a, i) => (
        <AxisRow key={a.axis.id} score={a} index={i} />
      ))}

      <PixelButton box={R.cardButton} asset="button_270x65" label="Create Shareable Card" onClick={() => setNote("Coming soon!")} />
      {note && (
        <At x={0} y={R.cardButton.y + 70} w={402} className="font-jersey25 text-purple text-center text-[16px]">
          {note}
        </At>
      )}

      <At {...R.complementTitle} className="font-jersey25 text-purple text-[20px] leading-[1.5] tracking-[-0.2px]">
        Find Your Complementary HCIrti Researcher!
      </At>
      <At {...R.complementDescription} className="font-jersey25 text-ink text-[18px] leading-[1.5] tracking-[-0.2px]">
        {complement.description}
      </At>
      <Avatar type={complement} box={R.complementAvatar} scale={R.avatarScale.complement} />
      <At {...R.complementCode} className="font-press text-purple text-center text-[22px] leading-[1.5] tracking-[-0.2px]">
        {complement.code}
      </At>

      <At {...R.statsTitle} className="font-silk text-ink text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        CHI 2027 HCIrti Stats
      </At>
      <At x={0} y={R.cards.y} w={402} h={R.cards.h} className="overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
        <div className="flex h-full" style={{ paddingLeft: R.cards.x, paddingRight: R.cards.x, gap: R.cards.gap, width: "max-content" }}>
          {stats && stats.length > 0 ? (
            stats.map((s) => <StatCard key={s.type_code} stat={s} />)
          ) : (
            <p className="font-jersey25 text-ink/60 self-center text-[16px]">
              {isSupabaseConfigured ? (stats === null ? "Loading..." : "No results yet.") : "Stats appear once the server is configured."}
            </p>
          )}
        </div>
      </At>

      <PixelButton
        box={R.againButton}
        asset="button_270x65_b"
        label="Test again"
        onClick={() => {
          g.start();
          router.push("/play");
        }}
      />
    </Stage>
  );
}

/** Character cut-out fitted into its Figma box, bottom-aligned, pixel-crisp. */
/** A character cut-out drawn at one fixed scale (same for all 16 types), bottom-centred in its slot. */
function Avatar({ type, box, scale, priority = false }: { type: TypeDef; box: { x: number; y: number; w: number; h: number }; scale: number; priority?: boolean }) {
  const w = Math.round(type.avatarSize.w * scale);
  const h = Math.round(type.avatarSize.h * scale);
  return (
    <At {...box} className="flex items-end justify-center overflow-visible">
      <Image src={type.avatar} alt={type.name} width={type.avatarSize.w} height={type.avatarSize.h} className="pixel block max-w-none shrink-0" style={{ width: w, height: h }} priority={priority} />
    </At>
  );
}

function PixelButton({ box, asset, label, onClick }: { box: { x: number; y: number; w: number; h: number }; asset: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute cursor-pointer active:translate-y-[2px]"
      style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
    >
      <Image src={`/ui/${asset}.png`} alt="" width={box.w * 2} height={box.h * 2} className="pixel absolute inset-0 h-full w-full" />
      <span className="font-silk absolute inset-0 flex items-center justify-center text-[16px] tracking-[-0.2px] text-white uppercase">{label}</span>
    </button>
  );
}

/** One axis: VT323 label, the 4-cell pixel meter filled from the winning side, pole names either side. */
function AxisRow({ score, index }: { score: AxisScore; index: number }) {
  const L = R.axes[index];
  const { axis } = score;
  const leftWins = score.pole === axis.left.pole;
  // 5 votes → 3/4/5 for the winner → 2/3/4 cells, from the winner's side.
  const filled = Math.max(1, Math.min(R.cell.count, score.winnerVotes - 1));
  const cells = Array.from({ length: R.cell.count }, (_, i) => (leftWins ? i < filled : i >= R.cell.count - filled));
  return (
    <>
      <At x={L.bar.x} y={L.label.y} w={L.bar.w} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e] whitespace-nowrap">
        {axis.question}
      </At>
      <At x={L.left.x} y={L.left.y} w={84} className={`font-jersey25 text-ink text-[16px] leading-[1.5] tracking-[-0.2px] ${leftWins ? "" : "opacity-45"}`}>
        {axis.left.label}
      </At>
      <At x={L.right.x - 84} y={L.right.y} w={84} className={`font-jersey25 text-ink text-right text-[16px] leading-[1.5] tracking-[-0.2px] ${leftWins ? "opacity-45" : ""}`}>
        {axis.right.label}
      </At>
      <At {...L.bar} role="meter" aria-valuemin={0} aria-valuemax={R.cell.count} aria-valuenow={filled} aria-label={`${axis.left.label} vs ${axis.right.label}`}>
        <Image src="/ui/axis_bar_185x30.png" alt="" width={370} height={60} className="pixel absolute inset-0 h-full w-full" />
        {cells.map((on, i) => (
          <div
            key={i}
            className="absolute"
            style={{ left: R.cell.dx + i * R.cell.step, top: R.cell.dy, width: R.cell.w, height: R.cell.h, background: on ? AXIS_COLORS[index] : AXIS_EMPTY }}
          />
        ))}
      </At>
    </>
  );
}

function StatCard({ stat }: { stat: TypeStatRow }) {
  const C = R.card;
  const t = isTypeCode(stat.type_code) ? TYPES[stat.type_code] : null;
  return (
    <div className="relative shrink-0" style={{ width: R.cards.w, height: R.cards.h }}>
      <Image src="/ui/card_135x180.png" alt="" width={270} height={360} className="pixel absolute inset-0 h-full w-full" />
      {t && <Avatar type={t} box={C.avatar} scale={R.avatarScale.card} />}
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
