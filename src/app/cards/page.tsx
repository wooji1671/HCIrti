"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CARD_SIZE, MyCard } from "@/components/MyCard";
import { PixelButton, Tinted } from "@/components/pixel-ui";
import { At, Stage } from "@/components/Stage";
import { cardLink, cardRefKey, cardRefPath, matchesSearch } from "@/content/card";
import { COLLECTION, MYCARD } from "@/content/layout";
import { TYPES, TYPE_CODES, isTypeCode, type TypeCode } from "@/content/types";
import { fetchCollection } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const CREAM = "#fffdfa";
const C = COLLECTION;

/**
 * Cards collected by scanning other players' QR codes. Search by name or
 * affiliation, filter by HCIrti type; tap a card to see it full size.
 */
export default function CollectionPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const type = g.typeCode && isTypeCode(g.typeCode) ? TYPES[g.typeCode] : null;
  const deep = type?.accent.deep ?? "#785ce2";
  const soft = type?.accent.soft ?? "#e3d7fd";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TypeCode | null>(null);

  useEffect(() => {
    if (hydrated && !g.name) router.replace("/");
  }, [hydrated, g.name, router]);

  // Cards collected on other devices with this account come from the server.
  useEffect(() => {
    if (!hydrated || !g.token) return;
    void fetchCollection(g.token).then((rows) =>
      useGame.getState().addCollected(rows.map((r) => ({ key: cardRefKey({ kind: "id", id: r.slug }), ref: { kind: "id", id: r.slug }, card: r.card, at: r.at }))),
    );
  }, [hydrated, g.token]);

  const all = g.collected;
  /** Types present in the collection, in the usual order, with counts. */
  const present = useMemo(() => TYPE_CODES.map((code) => ({ code, n: all.filter((c) => c.card.type === code).length })).filter((t) => t.n > 0), [all]);
  const active = filter && present.some((t) => t.code === filter) ? filter : null;
  const shown = all.filter((c) => (!active || c.card.type === active) && matchesSearch(c.card, query));

  if (!hydrated) return null;
  const tileW = Math.round(CARD_SIZE.w * C.scale);
  const tileH = Math.round(CARD_SIZE.h * C.scale);
  const narrowing = query.trim() !== "" || active !== null;
  const gridTop = all.length ? C.top : C.emptyTop;
  const rows = Math.ceil(shown.length / 2);
  const gridEnd = shown.length ? gridTop + rows * (tileH + C.gapY) : gridTop + 150;
  const height = Math.max(874, gridEnd + 2 * 75 + 40);
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const subtitle = all.length === 0 ? "No cards yet" : narrowing ? `Showing ${shown.length} of ${all.length}` : `${all.length} ${all.length === 1 ? "card" : "cards"} collected at CHI 2027`;

  return (
    <Stage height={height} background={type?.accent.pale ?? CREAM}>
      <At {...MYCARD.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        my card collection
      </At>
      <At {...MYCARD.subtitle} className="font-vt323 text-center text-[12px] leading-[1.5] tracking-[-0.1px] text-[#8e8e8e]">
        {subtitle}
      </At>

      {all.length > 0 && (
        <>
          {/* search: name and affiliation only */}
          <label className="absolute block cursor-text" style={{ left: C.search.x, top: C.search.y, width: C.search.w, height: C.search.h }}>
            <Tinted asset="pill_352x49" color={soft} />
            <span className="font-silk pointer-events-none absolute inset-y-0 left-5 flex items-center text-[12px] tracking-[-0.1px] text-[#545454]/70 uppercase">search</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="name or affiliation"
              maxLength={40}
              enterKeyHint="search"
              aria-label="Search by name or affiliation"
              className="font-jersey25 text-ink-soft absolute inset-y-0 bg-transparent text-right text-[18px] leading-[1.5] tracking-[-0.2px] outline-none placeholder:text-[#8e8e8e] [&::-webkit-search-cancel-button]:hidden"
              style={{ left: 92, right: query ? 48 : 20 }}
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={(e) => {
                  e.preventDefault();
                  setQuery("");
                }}
                className="font-silk absolute inset-y-0 right-4 flex w-[28px] cursor-pointer items-center justify-center text-[16px] text-[#545454]"
              >
                ×
              </button>
            )}
          </label>

          {/* type filters: only the types in the collection, one at a time */}
          <div
            className="absolute left-0 flex w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ top: C.filters.y, height: C.filters.h, gap: C.filters.gap, paddingLeft: C.filters.x, paddingRight: C.filters.x, overscrollBehaviorX: "contain" }}
            role="group"
            aria-label="Filter by HCIrti type"
          >
            <FilterChip label="All" n={all.length} on={active === null} soft={soft} deep={deep} onClick={() => setFilter(null)} />
            {present.map((t) => (
              <FilterChip key={t.code} label={t.code} n={t.n} on={active === t.code} soft={TYPES[t.code].accent.soft} deep={TYPES[t.code].accent.deep} onClick={() => setFilter(active === t.code ? null : t.code)} code />
            ))}
          </div>
        </>
      )}

      {all.length === 0 && (
        <At x={40} y={gridTop + 20} w={322} className="font-jersey25 text-ink-soft text-center text-[18px] leading-[1.5] tracking-[-0.2px]">
          Scan a friend&apos;s card QR to start your collection!
        </At>
      )}
      {all.length > 0 && shown.length === 0 && (
        <At x={40} y={gridTop + 20} w={322} className="font-jersey25 text-ink-soft text-center text-[18px] leading-[1.5] tracking-[-0.2px]">
          No cards match. Try another name, affiliation or type.
        </At>
      )}
      {shown.map((c, i) => (
        <button
          key={c.key}
          type="button"
          aria-label={`${c.card.name}'s card`}
          onClick={() => router.push(cardRefPath(c.ref))}
          className="absolute cursor-pointer overflow-hidden active:translate-y-[1px]"
          style={{ left: C.cols[i % 2], top: gridTop + Math.floor(i / 2) * (tileH + C.gapY), width: tileW, height: tileH }}
        >
          <div style={{ width: CARD_SIZE.w, height: CARD_SIZE.h, transform: `scale(${C.scale})`, transformOrigin: "top left" }}>
            <MyCard card={c.card} link={c.ref.kind === "id" ? cardLink(origin, c.card, c.ref.id) : `${origin}/c#${c.ref.hash}`} />
          </div>
        </button>
      ))}

      <PixelButton x={66} y={gridEnd + 10} color={deep} label="scan a friend's qr" onClick={() => router.push("/scan")} />
      <PixelButton x={66} y={gridEnd + 85} color={deep} label="back to my card" onClick={() => router.push(g.cardLink ? "/card/mine" : "/card")} />
    </Stage>
  );
}

function FilterChip({ label, n, on, soft, deep, onClick, code = false }: { label: string; n: number; on: boolean; soft: string; deep: string; onClick: () => void; code?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="pixel-chip flex shrink-0 cursor-pointer items-center gap-[6px] whitespace-nowrap transition-colors active:translate-y-[1px]"
      style={{ height: 34, paddingLeft: 10, paddingRight: 10, background: on ? deep : soft, color: on ? "#fff" : "#393638" }}
    >
      <span className={code ? "font-press text-[11px] leading-none" : "font-jersey25 text-[18px] leading-none"}>{label}</span>
      <span className="font-jersey25 text-[16px] leading-none opacity-70">{n}</span>
    </button>
  );
}
