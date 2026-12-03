"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { At, Stage } from "@/components/Stage";
import { LIMITS, PROMPT_LISTS, REQUIRED_SLOTS, SLOT_KINDS, cardLink, cardRefFromLink, englishOnly, oneLine, promptSlots, promptText, promptsProgress, toPublicCard, type PromptAnswer } from "@/content/card";
import { CARD } from "@/content/layout";
import type { Accent } from "@/content/palette";
import { Tinted } from "@/components/pixel-ui";
import { TYPES, isTypeCode, type TypeDef } from "@/content/types";
import { computeResult, isComplete } from "@/lib/scoring";
import { saveCard } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

const C = CARD;
/** Frame 16 is white in Figma; a warm off-white keeps the character art from glaring. */
const CREAM = "#fffdfa";

/** The line over each slot, what its question row says before a question is picked, and the line under the title of its question list (the third slot's list has its two lists' names instead). */
const SLOTS: readonly { label: string; pick: string; about?: string }[] = [
  { label: "HCI research", pick: "pick a research question", about: "Something about your HCI research." },
  { label: "icebreaker", pick: "pick an icebreaker", about: "Finish the sentence: your answer goes after it." },
  { label: "one more", pick: "pick a question" },
];
/** The fields that are typed in English: the answers (by slot) and the paper title. */
type EnglishField = number | "paper";

/**
 * Figma frame "3-card setting": fill in the shareable card. Who I am (four
 * pills), then the questions I answer (one about my HCI research, one
 * icebreaker, and one more if I add it; SLOT_KINDS) and the title of my paper.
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
  /** The field whose last keystroke was dropped (another alphabet): it says why, until the next accepted one or until it is left. */
  const [rejected, setRejected] = useState<EnglishField | null>(null);
  // Next 16 keeps this page's state while it is hidden (React Activity), so the
  // "making..." flag from the last press must be cleared when the page is left,
  // or it is still set after "edit my card" brings the player back here. The
  // same goes for the question popup, which lives outside the page (in <body>).
  useEffect(
    () => () => {
      setMaking(false);
      setPicking(null);
      setRejected(null);
    },
    [],
  );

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
  // A card needs its research question and its icebreaker answered; a third question, once added, too.
  const answered = promptsProgress(prompts) === "complete";
  const ready = card.name.trim().length > 0 && answered;
  /** The third slot is there once it has a question; until then a button stands in its place and the rest of the page is higher. */
  const more = prompts[2].q !== "";
  const up = more ? 0 : -C.prompts.addShift;

  function setPrompt(slot: number, patch: Partial<PromptAnswer>) {
    g.setCard({ prompts: prompts.map((p, i) => (i === slot ? { ...p, ...patch } : p)) });
  }

  /** What was typed in a field, in English only: the rest is dropped and the field says so. */
  function english(field: EnglishField, typed: string): string {
    const kept = englishOnly(typed);
    setRejected(kept === typed ? null : field);
    return kept;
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

  function removePrompt(slot: number) {
    setPrompt(slot, { q: "", a: "" });
    setPicking(null);
  }

  return (
    <Stage fit="page" height={C.h + up} background={CREAM} compactMute>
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
      <Hint {...C.prompts.hint}>Pick a question from each list and answer it. You can add one more.</Hint>
      {prompts.map((p, i) =>
        i < REQUIRED_SLOTS || more ? (
          <PromptSlot
            key={i}
            y={C.prompts.slot.ys[i]}
            n={i + 1}
            label={SLOTS[i].label}
            pick={SLOTS[i].pick}
            prompt={p}
            accent={type.accent}
            onOpen={() => openPicker(i)}
            onAnswer={(a) => setPrompt(i, { a: english(i, a) })}
            onLeave={() => setRejected(null)}
            rejected={rejected === i}
            onRemove={i < REQUIRED_SLOTS ? undefined : () => removePrompt(i)}
            inputRef={(el) => {
              answerInputs.current[i] = el;
            }}
          />
        ) : (
          <At key={i} {...C.prompts.add} data-prompt-slot={i + 1}>
            <button type="button" onClick={() => openPicker(i)} className="pixel-chip font-silk absolute inset-0 flex cursor-pointer items-center justify-center gap-[8px] text-[12px] leading-none tracking-[-0.1px] uppercase active:translate-y-[1px]" style={{ background: type.accent.pale, color: type.accent.deep, boxShadow: `inset 0 0 0 2px ${type.accent.soft}` }}>
              <Plus />
              add one more question
            </button>
          </At>
        ),
      )}

      <SectionTitle x={C.paper.label.x} y={C.paper.label.y + up}>
        my CHI’27 paper
      </SectionTitle>
      <Hint {...C.paper.hint} y={C.paper.hint.y + up}>
        {rejected === "paper" ? <EnglishNote /> : "Presenting? Add your paper’s title and invite people to your session."}
      </Hint>
      <PaperInput
        y={C.paper.box.y + up}
        tint={type.accent.soft}
        value={card.paper ?? ""}
        onType={(typed) => g.setCard({ paper: english("paper", typed) })}
        onLeave={(paper) => {
          g.setCard({ paper });
          setRejected(null);
        }}
      />

      <button
        type="button"
        disabled={!ready || making}
        onClick={() => void createCard(type.code)}
        className="absolute cursor-pointer transition-opacity active:translate-y-[2px] disabled:cursor-default disabled:opacity-40"
        style={{ left: C.button.x, top: C.button.y + up, width: C.button.w, height: C.button.h }}
      >
        <Tinted asset="button_270x65" color={type.accent.deep} />
        <span className="font-silk absolute inset-0 flex items-center justify-center text-[16px] tracking-[-0.2px] text-white uppercase">{making ? "making..." : "create my card"}</span>
      </button>

      {picking !== null && (
        <PromptPicker
          about={SLOTS[picking].about}
          lists={PROMPT_LISTS.filter((l) => SLOT_KINDS[picking].includes(l.kind))}
          current={prompts[picking].q}
          taken={prompts.filter((_, i) => i !== picking).map((p) => p.q)}
          accent={type.accent}
          onPick={(q) => pick(picking, q)}
          onRemove={picking < REQUIRED_SLOTS ? undefined : () => removePrompt(picking)}
          onClose={() => setPicking(null)}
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

/** Why a keystroke did nothing, in the words and colour of the start screen's note. */
function EnglishNote() {
  return (
    <span role="status" className="font-jersey25 text-[16px] leading-none tracking-[-0.2px] whitespace-nowrap text-[#c2416b] normal-case">
      Please type in English.
    </span>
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
 * hint. The third slot's line also has "remove". The answer is typed in
 * English; when a keystroke is dropped the line says so.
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
  onLeave,
  rejected,
  onRemove,
  inputRef,
}: {
  y: number;
  /** 1 … 3, for the accessible names. */
  n: number;
  /** The list this slot's question comes from, as the line over it says. */
  label: string;
  /** The question row's words before a question is picked. */
  pick: string;
  prompt: PromptAnswer;
  accent: Accent;
  onOpen: () => void;
  /** What the field holds after a keystroke, as typed. */
  onAnswer: (a: string) => void;
  /** The field lost the cursor. */
  onLeave: () => void;
  /** The last keystroke was not English. */
  rejected: boolean;
  /** The optional slot can be taken away again. */
  onRemove?: () => void;
  inputRef: React.Ref<HTMLInputElement>;
}) {
  const P = C.prompts;
  const question = promptText(prompt.q);
  return (
    <>
      <At x={P.kind.x} y={y - P.kind.h} w={P.kind.w} h={P.kind.h} className="font-silk flex items-start justify-between text-[12px] leading-none tracking-[-0.1px] uppercase" style={{ color: accent.deep }}>
        <span className="flex items-baseline gap-[10px]">
          {label}
          {rejected && <EnglishNote />}
        </span>
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label="Remove this question" className="-mt-[10px] -mr-[6px] cursor-pointer px-[6px] pt-[10px] pb-[6px] text-[#545454] uppercase underline underline-offset-4">
            remove
          </button>
        )}
      </At>
      <At x={P.slot.x} y={y} w={P.slot.w} h={P.slot.h} className="pixel-chip" style={{ background: accent.soft }} data-prompt-slot={n}>
        <div className="pixel-chip absolute" style={{ left: P.answer.x, top: P.answer.y, width: P.answer.w, height: P.answer.h, background: CREAM, opacity: question ? 1 : 0.55 }}>
          <input
            ref={inputRef}
            value={prompt.a}
            onChange={(e) => onAnswer(e.target.value)}
            onBlur={onLeave}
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

/** A pixel plus (10×10) for "add one more question". */
function Plus() {
  return (
    <svg aria-hidden width={10} height={10} viewBox="0 0 10 10" shapeRendering="crispEdges" className="shrink-0" fill="currentColor">
      <rect x={4} y={0} width={2} height={10} />
      <rect x={0} y={4} width={10} height={2} />
    </svg>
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

/** The title of the player's paper: a pixel box of three lines (titles are long), kept as one line of text, typed in English (`onType` gets it as typed, `onLeave` tidied). */
function PaperInput({ y, tint, value, onType, onLeave }: { y: number; tint: string; value: string; onType: (v: string) => void; onLeave: (v: string) => void }) {
  return (
    <At {...C.paper.box} y={y} className="pixel-chip" style={{ background: tint }}>
      <textarea
        value={value}
        onChange={(e) => onType(e.target.value.replace(/\s*\n\s*/g, " "))}
        onBlur={(e) => onLeave(oneLine(e.target.value))}
        onKeyDown={(e) => {
          // A title has no line breaks: Enter closes the keyboard instead.
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
        aria-label="Paper title"
        placeholder="The title of the paper I’m presenting"
        lang="en"
        maxLength={LIMITS.paper}
        rows={3}
        enterKeyHint="done"
        className="font-jersey25 text-ink-soft absolute inset-0 h-full w-full resize-none bg-transparent px-[16px] py-[10px] text-[18px] leading-[22px] tracking-[-0.2px] outline-none select-text placeholder:text-[#8e8e8e]"
      />
    </At>
  );
}

/**
 * The question list for one slot: the research questions, the icebreakers, or
 * (for the third slot) both under their names. Rendered into <body> so it
 * stays on screen wherever the page is scrolled (like the axes popup of the
 * Result Explanation); tap outside, the x, or press Escape to close.
 * Questions used in the other slots cannot be picked twice.
 */
function PromptPicker({
  about,
  lists,
  current,
  taken,
  accent,
  onPick,
  onRemove,
  onClose,
}: {
  /** One line under the title about what this slot asks for, if it has one. */
  about?: string;
  lists: typeof PROMPT_LISTS;
  /** The slot's question id, "" if none yet. */
  current: string;
  /** Question ids used by the other slots. */
  taken: string[];
  accent: Accent;
  onPick: (q: string) => void;
  /** Only the optional slot's question can be removed. */
  onRemove?: () => void;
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
          <h2 className="font-silk text-ink text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">pick a question</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="font-press -mr-[8px] flex h-[40px] w-[40px] cursor-pointer items-center justify-center text-[16px] leading-none" style={{ color: accent.deep }}>
            x
          </button>
        </div>
        {about && <p className="font-vt323 mb-[10px] text-[20px] leading-[1.1] tracking-[-0.2px] text-[#8e8e8e]">{about}</p>}
        {lists.map((list) => (
          <section key={list.kind} aria-label={list.label} className="mb-[10px] last:mb-0">
            {lists.length > 1 && (
              <h3 className="font-silk mb-[6px] text-[12px] leading-[1.5] tracking-[-0.1px] uppercase" style={{ color: accent.deep }}>
                {list.label}
              </h3>
            )}
            <ul className="flex flex-col gap-[6px]">
              {list.prompts.map((p) => {
                const mine = p.id === current;
                const used = taken.includes(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      disabled={used}
                      aria-current={mine ? "true" : undefined}
                      onClick={() => onPick(p.id)}
                      className={`pixel-chip font-jersey25 block w-full cursor-pointer px-[12px] py-[8px] text-left text-[18px] leading-[1.2] tracking-[-0.2px] active:translate-y-[1px] disabled:cursor-default disabled:opacity-40 ${mine ? "text-white" : "text-ink-soft"}`}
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
        {current && onRemove && (
          <button type="button" onClick={onRemove} className="font-silk mt-[10px] cursor-pointer self-center px-[12px] py-[8px] text-[12px] leading-none tracking-[-0.1px] text-[#545454] uppercase underline underline-offset-4">
            remove this question
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
