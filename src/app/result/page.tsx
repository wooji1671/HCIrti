"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { At, Stage } from "@/components/Stage";
import { AXIS_COLORS, AXIS_EMPTY, RESULT } from "@/content/layout";
import { lastChoiceId } from "@/content/story";
import { Highlighted, Tinted } from "@/components/pixel-ui";
import { TYPES, TYPE_CODES, type TypeCode, type TypeDef } from "@/content/types";
import { isSupabaseConfigured } from "@/lib/env";
import { computeResult, isComplete, type AxisScore } from "@/lib/scoring";
import type { TypeStatRow } from "@/lib/supabase/database.types";
import { markEntered } from "@/lib/session";
import { findMyCard } from "@/lib/collect";
import { fetchTypeStats } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const R = RESULT;
const TITLE_REST = "'s HCIrti type is...";
/** Width of a Silkscreen character with this tracking, in em (measured: 39 characters are 406px at 18px). */
const SILK_ADVANCE = 0.58;

/** One stats card per type: share of all players, 0 for types nobody has got yet. */
interface TypeStat {
  code: TypeCode;
  count: number;
  share: number;
}

function tallyStats(rows: TypeStatRow[]): { stats: TypeStat[]; total: number } {
  const counts = new Map<string, number>(rows.map((r) => [r.type_code, r.player_count]));
  const total = rows.reduce((n, r) => n + r.player_count, 0);
  const stats = TYPE_CODES.map((code) => {
    const count = counts.get(code) ?? 0;
    return { code, count, share: total ? count / total : 0 };
  }).sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
  return { stats, total };
}

/** Figma frame "15-Result" (402×2090). */
export default function ResultPage() {
  const router = useRouter();
  const g = useGame();
  const complete = isComplete(g.answers);
  const result = useMemo(() => (complete ? computeResult(g.answers) : null), [complete, g.answers]);
  const [rows, setRows] = useState<TypeStatRow[] | null>(null);
  const [flashed, setFlashed] = useState<{ button: string; text: string } | null>(null);
  const flashTimer = useRef<number | undefined>(undefined);

  const hydrated = useHydrated();
  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!complete) router.replace("/play");
  }, [hydrated, g.name, complete, router]);

  useEffect(() => {
    if (!result) return;
    void fetchTypeStats().then(setRows);
    // A card made on another device since this one logged in: "create" becomes "share my card".
    void findMyCard();
  }, [result]);

  // Once the result is on screen, "where the player is" in the story becomes the
  // last question (on this device only; the server keeps the finished state).
  // Phone Back returns to /play, which then shows 12-2 to answer again instead
  // of the loading screen, which would bounce straight back here.
  useEffect(() => {
    if (!hydrated || !complete) return;
    const live = useGame.getState();
    if (live.currentSceneId !== lastChoiceId()) live.goTo(lastChoiceId());
  }, [hydrated, complete]);

  if (!hydrated || !result) return null;
  const { type, complement, axes } = result;
  const { stats, total } = rows ? tallyStats(rows) : { stats: null, total: 0 };

  const hasCard = !!g.cardLink;
  const below = hasCard ? R.buttonStep : 0;

  /** Briefly swap a button's label for feedback (no text pops up elsewhere on the page). */
  function flash(button: string, text: string) {
    setFlashed({ button, text });
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlashed(null), 1600);
  }
  const labelOf = (button: string, label: string) => (flashed?.button === button ? flashed.text : label);

  /** Phone: the system share sheet. Elsewhere: copy the link and say so on the button. */
  async function shareLink() {
    const url = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    if (navigator.share) {
      try {
        await navigator.share({ title: "HCIrti", text: "What's your HCI researcher type?", url });
      } catch {
        // dismissed: nothing to report
      }
      return;
    }
    flash("share", (await copyText(url)) ? "Link copied!" : "Couldn't copy");
  }

  return (
    <Stage fit="page" height={R.h + below} background={type.accent.pale} compactMute>
      {/* One line always: a long name (up to 20 characters) makes the 18px line a little smaller instead of wrapping onto the code. */}
      <At
        {...R.title}
        className="font-silk text-ink text-center leading-[27px] tracking-[-0.2px] whitespace-nowrap uppercase"
        style={{ fontSize: Math.min(18, 386 / ((g.name.length + TITLE_REST.length) * SILK_ADVANCE)) }}
      >
        {g.name}
        {TITLE_REST}
      </At>
      <At {...R.code} className="font-press text-center text-[44px] leading-[1.5] tracking-[-0.5px]" style={{ color: type.accent.deep }}>
        {type.code}
      </At>
      <At {...R.name} className="font-silk text-bubble-text text-center text-[20px] leading-[1.5] font-bold tracking-[-0.2px] uppercase">
        {type.name}
      </At>

      <Avatar type={type} box={R.avatar} scale={R.avatarScale.main} room={R.avatarRoom.main} inset={R.avatarInset.main} maxW={R.avatarMaxW.main} centerY={R.introCenterY} priority />
      <EndsAt slide={false} right={R.description.x + R.description.w} centerY={R.introCenterY} x={R.description.x} w={R.description.w} h={R.description.h} className="font-jersey25 text-ink text-[24px] leading-[1.5] tracking-[-0.26px] whitespace-pre-line">
        <Highlighted text={type.description} phrases={type.highlights} style={{ color: type.accent.deep }} />
      </EndsAt>

      {axes.map((a, i) => (
        <AxisRow key={a.axis.id} score={a} index={i} />
      ))}

      {/* Once the card exists, this opens it instead of the settings, and the collection gets a button of its own. */}
      {/* Until then it is the one thing here that moves: the card is what the page is for next. */}
      <PixelButton
        box={R.cardButton}
        label={hasCard ? "share my card" : "Create Shareable Card"}
        color={type.accent.deep}
        attention={!hasCard}
        onClick={() => router.push(hasCard ? "/card/mine" : "/card")}
      />
      {hasCard && (
        <PixelButton
          box={{ ...R.cardButton, y: R.cardButton.y + R.buttonStep }}
          label={g.collected.length ? `my card collection (${g.collected.length})` : "my card collection"}
          color={type.accent.deep}
          onClick={() => {
            // The collection's "<<" comes back here.
            g.setCollectionFrom("result");
            router.push("/cards");
          }}
        />
      )}

      {/* Everything from here down sits one button lower when that third button is there. */}
      <div className="absolute left-0" style={{ top: below, width: 402 }}>
      <PixelButton box={R.explainButton} label="Result Explanation" color={type.accent.deep} onClick={() => router.push("/result/explain")} />

      <At {...R.complementTitle} className="font-jersey25 text-center text-[20px] leading-[1.5] tracking-[-0.2px]" style={{ color: type.accent.deep }}>
        Find Your Complementary HCIrti !
      </At>
      <ComplementPair type={complement} />

      <At {...R.statsTitle} className="font-silk text-ink text-[20px] leading-[1.5] tracking-[-0.22px] uppercase">
        CHI 2027 HCIrti Stats
      </At>
      <At x={0} y={R.cards.y} w={402} h={R.cards.h} className="overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
        <div className="flex h-full" style={{ paddingLeft: R.cards.x, paddingRight: R.cards.x, gap: R.cards.gap, width: "max-content" }}>
          {stats ? (
            stats.map((s) => <StatCard key={s.code} stat={s} />)
          ) : (
            <p className="font-jersey25 text-ink/60 self-center text-[16px]">
              {isSupabaseConfigured ? "Loading..." : "Stats appear once the server is configured."}
            </p>
          )}
        </div>
      </At>
      <At {...R.statsTotal} className="font-silk text-center text-[20px] leading-[1.5] tracking-[-0.22px] text-black/25 uppercase">
        <span style={{ color: type.accent.deep }}>
          {total} {total === 1 ? "person" : "people"}
        </span>{" "}
        at CHI’27
        <br />
        have discovered their type!
      </At>

      <PixelButton box={R.shareButton} label={labelOf("share", "share test link")} color={type.accent.deep} onClick={() => void shareLink()} />
      <PixelButton
        box={R.againButton}
        label="Test again"
        color={type.accent.deep}
        onClick={() => {
          g.start();
          markEntered();
          router.push("/play");
        }}
      />
      </div>
    </Stage>
  );
}

/**
 * A ragged-right text block whose middle sits on `centerY` (shared with the
 * character beside it). With `slide`, it also moves right so its longest line
 * ends exactly at `right`. The 2090-tall frame left-aligns the description at
 * x198 instead, so the result screen passes slide={false}. Measured once the
 * fonts are in.
 */
function EndsAt({ right, centerY, x, w, h, slide = true, className, children }: { right: number; centerY: number; x: number; w: number; h: number; slide?: boolean; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const [height, setHeight] = useState(h);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0);
      if (rects.length === 0) return;
      const box = el.getBoundingClientRect();
      const k = box.width / el.offsetWidth || 1; // the Stage scales everything
      const used = (Math.max(...rects.map((r) => r.right)) - box.left) / k;
      setShift(slide ? Math.max(0, Math.floor(el.offsetWidth - used)) : 0);
      setHeight(el.offsetHeight);
    };
    measure();
    void document.fonts?.ready.then(measure);
    return () => {
      alive = false;
    };
  }, [children, w, slide]);
  return (
    <At x={x} y={Math.round(centerY - height / 2)} w={right - x} className={className} style={{ transform: `translateX(${shift}px)` }}>
      <div ref={ref}>{children}</div>
    </At>
  );
}

/**
 * The complementary type: its description on the left, and the character with
 * its code underneath as one group on the right. The group is as large as the
 * frame allows (Figma scale, capped by the slot's width and height) and is
 * vertically centred on the description, but never rises into the title.
 */
function ComplementPair({ type }: { type: TypeDef }) {
  const P = R.complement;
  const text = useRef<HTMLDivElement>(null);
  const [textH, setTextH] = useState<number>(P.text.h);
  useLayoutEffect(() => {
    const el = text.current;
    if (!el) return;
    let alive = true;
    const measure = () => alive && setTextH(el.offsetHeight);
    measure();
    void document.fonts?.ready.then(measure);
    return () => {
      alive = false;
    };
  }, [type.code]);

  const s = Math.min(P.scale, P.avatar.w / type.avatarSize.w, P.avatar.maxH / type.avatarSize.h);
  const w = Math.round(type.avatarSize.w * s);
  const h = Math.round(type.avatarSize.h * s);
  const groupH = h + P.codeGap + P.code.h;
  const centre = P.text.y + textH / 2;
  const top = Math.round(Math.min(Math.max(centre - groupH / 2, P.minTop), P.maxBottom - groupH));
  return (
    <>
      <At x={P.text.x} y={P.text.y} w={P.text.w} className="font-jersey25 text-[20px] leading-[1.5] tracking-[-0.22px] text-black/60 whitespace-pre-wrap">
        {/* Key phrases in the complement's own colour, like its code under the character. */}
        <div ref={text}>
          <Highlighted text={type.description} phrases={type.highlights} style={{ color: type.accent.deep }} />
        </div>
      </At>
      <At x={P.avatar.x} y={top} w={P.avatar.w} h={h} className="flex justify-center overflow-visible">
        <Image src={type.avatar} alt={type.name} width={type.avatarSize.w} height={type.avatarSize.h} className="smooth block max-w-none shrink-0" style={{ width: w, height: h }} />
      </At>
      <At x={P.avatar.x} y={top + h + P.codeGap} w={P.avatar.w} h={P.code.h} className="font-press text-center text-[22px] leading-[1.5] tracking-[-0.2px]" style={{ color: type.accent.deep }}>
        {type.code}
      </At>
    </>
  );
}

/**
 * A character cut-out drawn at one fixed scale (same for all 16 types),
 * bottom-centred in its slot; it may overflow upward by `room`, beyond that
 * it is shrunk to fit.
 */
function Avatar({ type, box, scale, room, inset, maxW, centerY, priority = false }: { type: TypeDef; box: { x: number; y: number; w: number; h: number }; scale: number; room: number; inset: number; maxW: number; centerY?: number; priority?: boolean }) {
  const s = Math.min(scale, (box.h - inset + room) / type.avatarSize.h, maxW / type.avatarSize.w);
  const w = Math.round(type.avatarSize.w * s);
  const h = Math.round(type.avatarSize.h * s);
  if (centerY !== undefined) {
    // Centred on a shared line with the text beside it, instead of standing on the slot floor.
    return (
      <At x={box.x} y={Math.round(centerY - h / 2)} w={box.w} h={h} className="flex justify-center overflow-visible">
        <Image src={type.avatar} alt={type.name} width={type.avatarSize.w} height={type.avatarSize.h} className="smooth block max-w-none shrink-0" style={{ width: w, height: h }} priority={priority} />
      </At>
    );
  }
  return (
    <At {...box} className="flex items-end justify-center overflow-visible" style={{ paddingBottom: inset }}>
      <Image src={type.avatar} alt={type.name} width={type.avatarSize.w} height={type.avatarSize.h} className="smooth block max-w-none shrink-0" style={{ width: w, height: h }} priority={priority} />
    </At>
  );
}

/**
 * Pixel sparkles around the button that asks for attention: where each one's
 * centre pixel is, from the button's top-left corner, the size of its pixels
 * and when in the 1.8s cycle it lights up. All of them are outside the button
 * and inside the 402 frame; the 16px between this button and the next is left
 * empty.
 */
const SPARKLES = [
  { x: -20, y: -10, u: 4, delay: 0 },
  { x: 294, y: 46, u: 4, delay: 900 },
  { x: 285, y: -13, u: 3, delay: 450 },
  { x: -31, y: 42, u: 3, delay: 1350 },
  { x: 204, y: -19, u: 3, delay: 1125 },
] as const;

/**
 * Pixelated Rectangle 8 (270×65) in the type's colour with a Silkscreen label.
 * With `attention` it wiggles for a moment every few seconds, a glint
 * crosses it in between, and pixel sparkles twinkle around it (`.cta-wiggle`,
 * `.cta-shine`, `.cta-sparkle` in globals.css; still, with the sparkles lit,
 * under prefers-reduced-motion). The sparkles are beside the button, not in
 * it, so they do not wiggle or take taps.
 */
function PixelButton({ box, label, color, onClick, attention = false }: { box: { x: number; y: number; w: number; h: number }; label: string; color: string; onClick: () => void; attention?: boolean }) {
  return (
    <>
      {attention && (
        <span aria-hidden data-sparkles className="pointer-events-none absolute" style={{ left: box.x, top: box.y, width: box.w, height: box.h, color }}>
          {SPARKLES.map((s) => (
            <span key={s.delay} className="cta-sparkle" style={{ left: s.x, top: s.y, "--u": `${s.u}px`, "--twinkle-delay": `${s.delay}ms` } as React.CSSProperties} />
          ))}
        </span>
      )}
      <button
        type="button"
        onClick={onClick}
        data-attention={attention || undefined}
        className={`absolute cursor-pointer active:translate-y-[2px] ${attention ? "cta-wiggle" : ""}`}
        style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
      >
        <Tinted asset="button_270x65" color={color} />
        {/* The glint, cut to the button's pixel outline by the same mask. */}
        {attention && <Tinted asset="button_270x65" color="transparent" className="cta-shine" />}
        <span className="font-silk absolute inset-0 flex items-center justify-center text-[16px] tracking-[-0.2px] text-white uppercase">{label}</span>
      </button>
    </>
  );
}

/**
 * One axis: VT323 question, the 10-cell meter (5 per pole) with one cell per
 * vote stacked from the centre toward the winning pole, pole names either side (the
 * losing pole's name at 80%).
 */
function AxisRow({ score, index }: { score: AxisScore; index: number }) {
  const L = R.axes[index];
  const { axis } = score;
  const leftWins = score.pole === axis.left.pole;
  // Five cells per pole; votes stack outward from the centre line toward the winning pole.
  const half = R.cell.count / 2;
  const filled = Math.min(half, score.winnerVotes);
  const cells = Array.from({ length: R.cell.count }, (_, i) => (leftWins ? i >= half - filled && i < half : i >= half && i < half + filled));
  return (
    <>
      <At x={0} y={L.label.y} w={402} className="font-vt323 text-center text-[20px] leading-[1.5] tracking-[-0.22px] text-[#8e8e8e] whitespace-nowrap">
        {axis.question}
      </At>
      <At x={L.left.x} y={L.left.y} w={84} className={`font-jersey25 text-ink-soft text-[20px] leading-[1.5] tracking-[-0.22px] whitespace-nowrap ${leftWins ? "" : "opacity-80"}`}>
        {axis.left.label}
      </At>
      <At x={L.right.x - 84} y={L.right.y} w={84} className={`font-jersey25 text-ink-soft text-right text-[20px] leading-[1.5] tracking-[-0.22px] whitespace-nowrap ${leftWins ? "opacity-80" : ""}`}>
        {axis.right.label}
      </At>
      <At
        {...L.bar}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={R.cell.count / 2}
        aria-valuenow={filled}
        aria-label={`${axis.left.label} ${score.left} vs ${axis.right.label} ${score.right}`}
      >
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

/** Pixelated Rectangle 50 (135×180): avatar, code, share, name. */
function StatCard({ stat }: { stat: TypeStat }) {
  const C = R.card;
  const t = TYPES[stat.code];
  return (
    <div className="relative shrink-0" style={{ width: R.cards.w, height: R.cards.h }}>
      <Tinted asset="card_135x180" color={t.accent.soft} />
      <Avatar type={t} box={C.avatar} scale={R.avatarScale.card} room={R.avatarRoom.card} inset={R.avatarInset.card} maxW={R.avatarMaxW.card} />
      <At x={C.code.x} y={C.code.y} className="font-press text-[16px] leading-[1.5] tracking-[-0.2px]" style={{ color: t.accent.deep }}>
        {stat.code}
      </At>
      <At x={C.pct.x} y={C.pct.y} className="font-jersey25 text-[16px] leading-[1.5] tracking-[-0.2px] text-[#8f92ad]">
        {Math.round(stat.share * 100)}%
      </At>
      <At x={C.name.x} y={C.name.y} w={C.name.w} className="font-jersey25 text-ink truncate text-[16px] leading-[1.5] tracking-[-0.2px]">
        {t.name}
      </At>
    </div>
  );
}


/** Clipboard API, with the old textarea + execCommand path for browsers that block it. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    el.remove();
    return ok;
  }
}
