"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { LIMITS, englishOnly } from "@/content/card";
import type { Accent } from "@/content/palette";
import { ATTRIBUTION, authorLine, cardTitle, loadSubmissions, searchSubmissions, submissionsBy, type Entry } from "@/lib/submissions";

/** The card settings' off-white, for the field. */
const CREAM = "#fffdfa";

/**
 * "my CHI’27 submission" on the card settings: the title is typed here, and
 * while it is typed the conference programme is searched for it (by the words
 * of the title or an author's name; `lib/submissions.ts`). Tapping a
 * suggestion takes the programme's title; what was typed stays the title
 * otherwise, since a submission may not be in the programme. Before anything
 * is typed, the submissions by the card's own name are offered.
 *
 * Like the question list it is rendered into <body> so that it stays on screen
 * wherever the page is scrolled, but at the top of the screen: the field and
 * the first suggestions are then above the phone's keyboard. Dragging the list
 * puts the keyboard away, as lists on phones do, and shows the rest. Tap
 * outside, the x, or press Enter ("done") or Escape to close.
 *
 * Under the suggestions is the credit the programme's licence asks for.
 */
export function SubmissionSearch({
  value,
  owner,
  accent,
  inputRef,
  onChange,
  onPick,
  onClose,
}: {
  /** The title so far. */
  value: string;
  /** The name on the card. */
  owner: string;
  accent: Accent;
  /** The field: the page puts the cursor in it inside the tap that opens the search (phones open the keyboard only then). */
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (title: string) => void;
  onPick: (title: string) => void;
  onClose: () => void;
}) {
  const [index, setIndex] = useState<readonly Entry[]>([]);
  useEffect(() => {
    let open = true;
    void loadSubmissions().then((entries) => open && setIndex(entries));
    return () => {
      open = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const hits = useMemo(() => (value.trim() ? searchSubmissions(index, value) : submissionsBy(index, owner)), [index, value, owner]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-[16px] pb-[16px]" style={{ paddingTop: "max(16px, env(safe-area-inset-top, 0px))" }} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="My CHI’27 submission"
        onClick={(e) => e.stopPropagation()}
        className="pixel-chip pop-in relative flex max-h-full w-full max-w-[370px] flex-col px-[14px] pt-[6px] pb-[12px] select-none"
        style={{ background: accent.pale, "--pop-origin": "50% 0%" } as React.CSSProperties}
      >
        <div className="flex shrink-0 items-center justify-between">
          <h2 className="font-silk text-ink text-[16px] leading-[1.5] tracking-[-0.2px] uppercase">my CHI’27 submission</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="font-press -mr-[8px] flex h-[40px] w-[40px] cursor-pointer items-center justify-center text-[16px] leading-none" style={{ color: accent.deep }}>
            x
          </button>
        </div>
        <div className="pixel-chip relative h-[46px] shrink-0" style={{ background: CREAM }}>
          <input
            ref={inputRef}
            value={value}
            // Typed in English, like the answers: anything else is dropped as it is typed, without a word.
            onChange={(e) => onChange(englishOnly(e.target.value))}
            onKeyDown={(e) => e.key === "Enter" && onClose()}
            lang="en"
            aria-label="Submission title"
            placeholder="Type your title or name"
            maxLength={LIMITS.paper}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            className="font-jersey25 text-ink-soft absolute inset-0 w-full bg-transparent px-[12px] text-[18px] leading-[1.5] tracking-[-0.2px] outline-none select-text placeholder:text-[#8e8e8e]"
          />
        </div>
        <div className="mt-[8px] min-h-0 flex-1 overflow-y-auto overscroll-contain" onTouchMove={() => inputRef.current?.blur()}>
          {hits.length > 0 && (
            <ul className="mb-[8px] flex flex-col gap-[6px]">
              {hits.map((hit) => {
                const title = cardTitle(hit.item.title);
                const mine = title === value;
                return (
                  <li key={`${hit.item.kind}\n${hit.item.title}`}>
                    <button
                      type="button"
                      aria-current={mine ? "true" : undefined}
                      onClick={() => onPick(title)}
                      className="pixel-chip block w-full cursor-pointer px-[12px] py-[8px] text-left active:translate-y-[1px]"
                      style={{ background: mine ? accent.deep : accent.soft }}
                    >
                      <span className={`font-jersey25 line-clamp-3 text-[18px] leading-[1.2] tracking-[-0.2px] ${mine ? "text-white" : "text-ink-soft"}`}>{hit.item.title}</span>
                      <span className="font-vt323 mt-[3px] block truncate text-[16px] leading-[1.15] tracking-[-0.1px]" style={{ color: mine ? "#fff" : "#6a6a6a" }}>
                        <span style={{ color: mine ? "#fff" : accent.deep }}>{hit.item.kind}</span> · {authorLine(hit)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="font-vt323 px-[2px] text-[15px] leading-[1.15] tracking-[-0.1px] text-[#8e8e8e]">{ATTRIBUTION}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
