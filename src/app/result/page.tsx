"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AxisBar } from "@/components/AxisBar";
import { PixelButton } from "@/components/PixelButton";
import { TYPES, isTypeCode } from "@/content/types";
import { computeResult, isComplete } from "@/lib/scoring";
import type { TypeStatRow } from "@/lib/supabase/database.types";
import { fetchTypeStats, saveResult } from "@/lib/sync";
import { isSupabaseConfigured } from "@/lib/env";
import { useGame } from "@/store/game";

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
    // Save first so the player's own type is included in the stats.
    void saveResult({ sessionId: g.sessionId, answers: g.answers })
      .then(fetchTypeStats)
      .then(setStats);
    // Save once per completed answer set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.code]);

  if (!result) return null;
  const { type, complement, axes } = result;

  return (
    <div className="flex flex-col gap-8 px-0 py-8">
      <header className="text-center">
        <p className="font-pixel text-[10px]">{g.name || "Your"}&apos;s HCIrti type is...</p>
        <h1 className="font-pixel text-purple mt-3 text-4xl">{type.code}</h1>
        <p className="font-pixel mt-2 text-[11px] uppercase">{type.name[g.locale]}</p>
      </header>

      <section className="flex gap-4 px-4">
        {/* Avatar placeholder: {type.avatar} */}
        <div className="border-ink/30 h-32 w-28 shrink-0 border-2 border-dashed" />
        <p className="text-sm leading-relaxed">{type.description[g.locale]}</p>
      </section>

      <section className="flex flex-col gap-4">
        {axes.map((a) => (
          <AxisBar key={a.axis.id} score={a} locale={g.locale} />
        ))}
      </section>

      <section className="px-4">
        <h2 className="font-pixel text-purple text-[10px]">Find Your Complementary HCIrti Researcher!</h2>
        <div className="mt-3 flex gap-4">
          <p className="flex-1 text-sm leading-relaxed">{complement.description[g.locale]}</p>
          <div className="text-center">
            <div className="border-ink/30 h-28 w-24 border-2 border-dashed" />
            <div className="font-pixel text-purple mt-2 text-sm">{complement.code}</div>
          </div>
        </div>
      </section>

      <section className="px-4">
        <h2 className="font-pixel text-[10px]">CHI 2027 HCIrti Stats</h2>
        {stats ? (
          <ul className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {stats.map((s) => {
              const t = isTypeCode(s.type_code) ? TYPES[s.type_code] : null;
              return (
                <li key={s.type_code} className="bg-lavender-deep min-w-28 rounded p-3 text-center">
                  <div className="font-pixel text-purple text-xs">{s.type_code}</div>
                  <div className="font-pixel mt-1 text-[8px]">{Math.round(s.share * 100)}%</div>
                  <div className="mt-1 text-[10px]">{t?.name[g.locale]}</div>
                </li>
              );
            })}
          </ul>
        ) : isSupabaseConfigured ? (
          <p className="font-pixel mt-3 text-[8px] opacity-60" aria-live="polite">
            Loading...
          </p>
        ) : (
          <p className="mt-2 text-xs opacity-60">
            Stats appear once the server is configured (see README).
          </p>
        )}
      </section>

      <div className="flex flex-col items-center gap-3">
        <Link href="/card">
          <PixelButton>Create shareable card</PixelButton>
        </Link>
        <PixelButton
          variant="ghost"
          onClick={() => {
            g.reset();
            router.push("/");
          }}
        >
          Play again
        </PixelButton>
      </div>
    </div>
  );
}
