"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { At, Stage } from "@/components/Stage";
import { LIMITS, PROMPT_LISTS, SLOT_KINDS, cardLink, cardRefFromLink, englishOnly, oneLine, promptSlots, promptText, promptsProgress, toPublicCard, type PromptAnswer } from "@/content/card";
import { CARD } from "@/content/layout";
import type { Accent } from "@/content/palette";
import { Tinted } from "@/components/pixel-ui";
import { SubmissionSearch } from "@/components/SubmissionSearch";
import { TYPES, isTypeCode, type TypeDef } from "@/content/types";
import { computeResult, isComplete } from "@/lib/scoring";
import { loadSubmissions } from "@/lib/submissions";
import { saveCard } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const C = CARD;
/** Frame 16 is white in Figma; a warm off-white keeps the character art from glaring. */
const CREAM = "#fffdfa";

/** The line over each slot. */
const SLOTS = [{ label: "HCI research" }, { label: "beyond conference" }] as const;
/** What a slot's question row says before a question is picked: the same in both (the line over it says which list), and the title of the list it opens. */
const PICK = "pick a question";

/**
 * Figma frame "3-card setting": fill in the shareable card. Who I am (four
 * pills), then the two questions I answer (one about my HCI research, one from
 * "beyond conference"; SLOT_KINDS) and the title of my submission, which is
 * looked up in the conference programme while it is typed (<SubmissionSearch>).
 */
export default function CardSettingsPage() {
  const router = useRouter();
  const g = useGame();
  const hydrated = useHydrated();
  const complete = isComplete(g.answers);
  const type = useMemo<TypeDef | null>(() => {
    if (g.typeCode && isTypeCode(g.typeCode)) return TYPES[g.typeCode];
    return complete ? computeResult(g.answers).type : null;
  }, [g.typeCode, g.answers, complete]);
  const [making, setMaking] = useState(false);
  /** The slot whose question is being picked (the popup is open), or null. */
  const [picking, setPicking] = useState<number | null>(null);
  const answerInputs = useRef<(HTMLInputElement | null)[]>([]);
  /** The search for my submission is open. */
  const [searching, setSearching] = useState(false);
  const searchInput = useRef<HTMLInputElement | null>(null);
  // Next 16 keeps this page's state while it is hidden (React Activity), so the
  // "making..." flag from the last press must be cleared when the page is left,
  // or it is still set after "edit my card" brings the player back here. The
  // same goes for the question popup and the submission search, which live
  // outside the page (in <body>).
  useEffect(
    () => () => {
      setMaking(false);
      setPicking(null);
      setSearching(false);
    },
    [],
  );
  // The programme the submission is looked up in (0.5 MB): fetched while the rest of the card is filled in.
  useEffect(() => {
    void loadSubmissions();
  }, []);

  /**
   * Publish the card and open it with its QR code. The server keeps one short
   * id per account, so editing and re-creating never changes the QR. If the
   * save fails, an existing short link is kept rather than swapped for a
   * self-contained one.
   */
  async function createCard(code: string) {
    setMaking(true);
    const live = useGame.getState();
    const card = toPublicCard(live.card, code);
    const slug = await saveCard(live.token, card);
    const previous = live.cardLink ? cardRefFromLink(live.cardLink) : null;
    const link = slug ? cardLink(window.location.origin, card, slug) : previous?.kind === "id" ? live.cardLink : cardLink(window.location.origin, card, null);
    live.setCardLink(link);
    router.push("/card/mine");
  }

  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!type) router.replace("/play");
  }, [hydrated, g.name, type, router]);

  // Suggest the account name once per visit; clearing the field afterwards shows the example instead.
  const prefilled = useRef(false);
  useEffect(() => {
    if (!hydrated || prefilled.current) return;
    prefilled.current = true;
    if (!g.card.name && g.name) g.setCard({ name: g.name });
  }, [hydrated, g]);

  if (!hydrated || !type) return null;
  const card = g.card;
  const prompts = promptSlots(card.prompts);
  // A card needs both of its questions answered.
  const answered = promptsProgress(prompts) === "complete";
  const ready = card.name.trim().length > 0 && answered;

  function setPrompt(slot: number, patch: Partial<PromptAnswer>) {
    g.setCard({ prompts: prompts.map((p, i) => (i === slot ? { ...p, ...patch } : p)) });
  }

  /** Open the question list for a slot; the keyboard of a field being typed in goes away first. */
  function openPicker(slot: number) {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setPicking(slot);
  }

  /** A question was chosen: close the list and put the cursor in that slot's answer, still inside the tap (phones open the keyboard only then). */
  function pick(slot: number, q: string) {
    flushSync(() => {
      setPrompt(slot, { q });
      setPicking(null);
    });
    answerInputs.current[slot]?.focus();
  }

  /** Open the search for my submission with the cursor in its field, still inside the tap. Typing replaces a title that is there. */
  function openSearch() {
    flushSync(() => setSearching(true));
    searchInput.current?.focus();
    searchInput.current?.select();
  }

  /** The title is one line of text, however it was typed or pasted. */
  function closeSearch() {
    setSearching(false);
    g.setCard({ paper: oneLine(useGame.getState().card.paper ?? "") });
  }

  return (
    <Stage fit="page" height={C.h} background={CREAM} compactMute>
      <At {...C.title} className="font-silk text-ink text-center text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">
        {g.name}&apos;s HCIrti type is...
      </At>
      <At {...C.code} className="font-press text-center text-[44px] leading-[1.5] tracking-[-0.5px]" style={{ color: type.accent.deep }}>
        {type.code}
      </At>
      <At {...C.name} className="font-silk text-ink text-center text-[16px] leading-[1.5] font-bold tracking-[-0.2px] uppercase">
        {type.name}
      </At>
      <Avatar type={type} />

      <PillInput y={C.pills.ys[0]} tint={type.accent.soft} label="name" placeholder="Jane Doe" value={card.name} maxLength={LIMITS.name} autoComplete="name" onChange={(name) => g.setCard({ name })} />
      <PillInput y={C.pills.ys[1]} tint={type.accent.soft} label="affiliation" placeholder="University HCI Lab" value={card.affiliation} maxLength={LIMITS.affiliation} autoComplete="organization" onChange={(affiliation) => g.setCard({ affiliation })} />
      <PillInput y={C.pills.ys[2]} tint={type.accent.soft} label="contact" placeholder="jane@university.edu" value={card.contact} maxLength={LIMITS.contact} autoComplete="email" inputMode="email" onChange={(contact) => g.setCard({ contact })} />
      <PillInput y={C.pills.ys[3]} tint={type.accent.soft} label="a little about me" placeholder="nice to meet you!" value={card.about} maxLength={LIMITS.about} onChange={(about) => g.setCard({ about })} />

      <SectionTitle {...C.prompts.label}>get to know me</SectionTitle>
      {prompts.map((p, i) => (
        <PromptSlot
          key={i}
          y={C.prompts.slot.ys[i]}
          n={i + 1}
          label={SLOTS[i].label}
          pick={PICK}
          prompt={p}
          accent={type.accent}
          onOpen={() => openPicker(i)}
          // Typed in English: anything else is dropped as it is typed, without a word (the owner did not want a note).
          onAnswer={(a) => setPrompt(i, { a: englishOnly(a) })}
          inputRef={(el) => {
            answerInputs.current[i] = el;
          }}
        />
      ))}

      <SectionTitle {...C.paper.label}>my CHI’27 submission</SectionTitle>
      <Hint {...C.paper.hint}>Presenting? Add your submission and invite people to your session.</Hint>
      <SubmissionBox accent={type.accent} value={card.paper ?? ""} onOpen={openSearch} />

      <button
        type="button"
        disabled={!ready || making}
        onClick={() => void createCard(type.code)}
        className="absolute cursor-pointer transition-opacity active:translate-y-[2px] disabled:cursor-default disabled:opacity-40"
        style={{ left: C.button.x, top: C.button.y, width: C.button.w, height: C.button.h }}
      >
        <Tinted asset="button_270x65" color={type.accent.deep} />
        <span className="font-silk absolute inset-0 flex items-center justify-center text-[16px] tracking-[-0.2px] text-white uppercase">{making ? "making..." : "create my card"}</span>
      </button>

      {picking !== null && (
        <PromptPicker
          lists={PROMPT_LISTS.filter((l) => SLOT_KINDS[picking].includes(l.kind))}
          current={prompts[picking].q}
          accent={type.accent}
          onPick={(q) => pick(picking, q)}
          onClose={() => setPicking(null)}
        />
      )}
      {searching && (
        <SubmissionSearch
          value={card.paper ?? ""}
          owner={card.name}
          accent={type.accent}
          inputRef={searchInput}
          onChange={(paper) => g.setCard({ paper })}
          onPick={(paper) => {
            g.setCard({ paper });
            setSearching(false);
          }}
          onClose={closeSearch}
        />
      )}
    </Stage>
  );
}

/** The player's character in the frame's 203×207 slot, same fixed scale rule as the result screen. */
function Avatar({ type }: { type: TypeDef }) {
  const box = C.avatar;
  const s = Math.min(C.avatarScale, (box.h - C.avatarInset + C.avatarRoom) / type.avatarSize.h);
  return (
    <At {...box} className="flex items-end justify-center overflow-visible" style={{ paddingBottom: C.avatarInset }}>
      <Image src={type.avatar} alt={type.name} width={type.avatarSize.w} height={type.avatarSize.h} className="smooth block max-w-none shrink-0" style={{ width: Math.round(type.avatarSize.w * s), height: Math.round(type.avatarSize.h * s) }} priority />
    </At>
  );
}

/** Pixel pill text field, typed by the player: a Silkscreen label on the left, the text to its right. */
function PillInput({ y, tint, label, placeholder, value, maxLength, onChange, ...rest }: { y: number; tint: string; label: string; placeholder: string; value: string; maxLength: number; onChange: (v: string) => void } & Pick<React.InputHTMLAttributes<HTMLInputElement>, "autoComplete" | "inputMode">) {
  return (
    <label className="absolute block cursor-text select-text" style={{ left: C.pills.x, top: y, width: C.pills.w, height: C.pills.h }}>
      <Tinted asset="pill_352x49" color={tint} />
      <span className="font-silk pointer-events-none absolute inset-y-0 left-5 flex items-center text-[12px] tracking-[-0.1px] whitespace-nowrap text-[#545454]/70 uppercase">
        {label}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="font-jersey25 text-ink-soft absolute inset-y-0 right-5 bg-transparent text-right text-[18px] leading-[1.5] tracking-[-0.2px] outline-none placeholder:text-[#8e8e8e]"
        style={{ left: label.length * 9 + 28, width: `calc(100% - ${label.length * 9 + 48}px)` }}
        {...rest}
      />
    </label>
  );
}

function SectionTitle({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  return (
    <At x={x} y={y} className="font-silk text-[16px] leading-[1.5] tracking-[-0.2px] whitespace-nowrap text-[#545454] uppercase">
      {children}
    </At>
  );
}

/** A section's helper line under its title: VT323 20px grey, like the "long-press" hint on my card. */
function Hint({ x, y, w, children }: { x: number; y: number; w: number; children: React.ReactNode }) {
  return (
    <At x={x} y={y} w={w} className="font-vt323 text-[20px] leading-[24px] tracking-[-0.2px] text-[#8e8e8e]">
      {children}
    </At>
  );
}

/**
 * One question of the card: a line naming its list, then the slot, which is
 * the question (tap to pick or change it) over the answer field. Until a
 * question is picked the whole slot is the button and the field is only a
 * hint.
 */
function PromptSlot({
  y,
  n,
  label,
  pick,
  prompt,
  accent,
  onOpen,
  onAnswer,
  inputRef,
}: {
  y: number;
  /** 1 or 2, for the accessible names. */
  n: number;
  /** The list this slot's question comes from, as the line over it says. */
  label: string;
  /** The question row's words before a question is picked. */
  pick: string;
  prompt: PromptAnswer;
  accent: Accent;
  onOpen: () => void;
  onAnswer: (a: string) => void;
  inputRef: React.Ref<HTMLInputElement>;
}) {
  const P = C.prompts;
  const question = promptText(prompt.q);
  return (
    <>
      <At x={P.kind.x} y={y - P.kind.h} w={P.kind.w} h={P.kind.h} className="font-silk text-[12px] leading-none tracking-[-0.1px] uppercase" style={{ color: accent.deep }}>
        {label}
      </At>
      <At x={P.slot.x} y={y} w={P.slot.w} h={P.slot.h} className="pixel-chip" style={{ background: accent.soft }} data-prompt-slot={n}>
        <div className="pixel-chip absolute" style={{ left: P.answer.x, top: P.answer.y, width: P.answer.w, height: P.answer.h, background: CREAM, opacity: question ? 1 : 0.55 }}>
          <input
            ref={inputRef}
            value={prompt.a}
            onChange={(e) => onAnswer(e.target.value)}
            // Enter ("done" on a phone keyboard) puts the keyboard away.
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            disabled={!question}
            lang="en"
            aria-label={`Answer ${n}`}
            placeholder="my answer"
            maxLength={LIMITS.answer}
            autoComplete="off"
            enterKeyHint="done"
            className="font-jersey25 text-ink-soft absolute inset-0 w-full bg-transparent px-[12px] text-[18px] leading-[1.5] tracking-[-0.2px] outline-none select-text placeholder:text-[#8e8e8e]"
          />
        </div>
        <button
          type="button"
          onClick={onOpen}
          aria-label={question ? `${label}: ${question} Change the question` : `${label}: ${pick}`}
          className="absolute inset-x-0 top-0 flex cursor-pointer items-center gap-[10px] px-[14px] text-left active:translate-y-[1px]"
          style={{ height: question ? P.question.h : P.slot.h, paddingBottom: question ? 0 : P.slot.h - P.question.h }}
        >
          <span className={`font-jersey25 min-w-0 flex-1 text-[18px] leading-[1.2] tracking-[-0.2px] ${question ? "text-ink-soft" : "text-[#545454]/70"}`}>{question ?? pick}</span>
          <Caret color={accent.deep} />
        </button>
      </At>
    </>
  );
}

/** A pixel "open the list" arrow (12×8): four 2px rows stepping in toward the tip. */
function Caret({ color }: { color: string }) {
  return (
    <svg aria-hidden width={12} height={8} viewBox="0 0 12 8" shapeRendering="crispEdges" className="shrink-0" fill={color}>
      <rect x={0} y={0} width={12} height={2} />
      <rect x={2} y={2} width={8} height={2} />
      <rect x={4} y={4} width={4} height={2} />
      <rect x={5} y={6} width={2} height={2} />
    </svg>
  );
}

/**
 * The title of my submission: a pixel box of three lines (titles are long).
 * It is a button: the title is typed, and looked up in the programme, in the
 * search it opens (<SubmissionSearch>).
 */
function SubmissionBox({ accent, value, onOpen }: { accent: Accent; value: string; onOpen: () => void }) {
  return (
    <At {...C.paper.box} className="pixel-chip" style={{ background: accent.soft }}>
      <button
        type="button"
        data-submission
        onClick={onOpen}
        aria-label={value ? `My CHI’27 submission: ${value} Change it` : "Find my CHI’27 submission"}
        className="absolute inset-0 flex w-full cursor-pointer items-start gap-[10px] px-[16px] py-[10px] text-left active:translate-y-[1px]"
      >
        <span className={`font-jersey25 line-clamp-3 min-w-0 flex-1 text-[18px] leading-[22px] tracking-[-0.2px] ${value ? "text-ink-soft" : "text-[#545454]/70"}`}>{value || "Type your title or name"}</span>
        <Magnifier color={accent.deep} />
      </button>
    </At>
  );
}

/** A pixel magnifying glass (12×12): a 2px ring and its handle. */
function Magnifier({ color }: { color: string }) {
  return (
    <svg aria-hidden width={12} height={12} viewBox="0 0 12 12" shapeRendering="crispEdges" className="mt-[5px] shrink-0" fill={color}>
      <rect x={2} y={0} width={4} height={2} />
      <rect x={0} y={2} width={2} height={4} />
      <rect x={6} y={2} width={2} height={4} />
      <rect x={2} y={6} width={4} height={2} />
      <rect x={7} y={7} width={3} height={3} />
      <rect x={9} y={9} width={3} height={3} />
    </svg>
  );
}

/**
 * The question list for one slot: the research questions or the "beyond
 * conference" ones, and nothing else under the title (the owner took the line
 * about the slot out). Rendered into <body> so it stays on screen wherever the
 * page is scrolled (like the axes popup of the Result Explanation); tap
 * outside, the x, or press Escape to close.
 */
function PromptPicker({
  lists,
  current,
  accent,
  onPick,
  onClose,
}: {
  lists: typeof PROMPT_LISTS;
  /** The slot's question id, "" if none yet. */
  current: string;
  accent: Accent;
  onPick: (q: string) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-[16px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pick a question"
        onClick={(e) => e.stopPropagation()}
        className="pixel-chip pop-in relative flex max-h-full w-full max-w-[370px] flex-col overflow-y-auto overscroll-contain px-[14px] pt-[6px] pb-[14px] select-none"
        style={{ background: accent.pale }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-silk text-ink text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">{PICK}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="font-press -mr-[8px] flex h-[40px] w-[40px] cursor-pointer items-center justify-center text-[16px] leading-none" style={{ color: accent.deep }}>
            x
          </button>
        </div>
        {lists.map((list) => (
          <section key={list.kind} aria-label={list.label}>
            <ul className="flex flex-col gap-[6px]">
              {list.prompts.map((p) => {
                const mine = p.id === current;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-current={mine ? "true" : undefined}
                      onClick={() => onPick(p.id)}
                      className={`pixel-chip font-jersey25 block w-full cursor-pointer px-[12px] py-[8px] text-left text-[18px] leading-[1.2] tracking-[-0.2px] active:translate-y-[1px] ${mine ? "text-white" : "text-ink-soft"}`}
                      style={{ background: mine ? accent.deep : accent.soft }}
                    >
                      {p.text}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>,
    document.body,
  );
}
