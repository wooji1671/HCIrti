"use client";

import type { Choice } from "@/content/story";
import type { Locale } from "@/store/game";

const COLORS = ["bg-choice-orange", "bg-choice-pink", "bg-choice-blue", "bg-choice-green"];

export function ChoiceList({
  choices,
  locale,
  selected,
  onSelect,
}: {
  choices: readonly Choice[];
  locale: Locale;
  selected?: string;
  onSelect: (choiceId: string) => void;
}) {
  return (
    <ul className="flex flex-col gap-2.5 px-4">
      {choices.map((c, i) => {
        const isSelected = selected === c.id;
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              aria-pressed={isSelected}
              className={`pixel-border w-full rounded-sm px-4 py-2.5 text-left text-[13px] leading-snug transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${COLORS[i % COLORS.length]} ${isSelected ? "ring-purple ring-4" : ""}`}
            >
              {c.text[locale]}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
