"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { COLLAB_TRAITS, MAX_TRAITS_PER_GROUP, SELF_TRAITS, type TraitWord } from "@/content/traits";
import { PixelButton } from "@/components/PixelButton";
import { isComplete } from "@/lib/scoring";
import { saveResult } from "@/lib/sync";
import { useGame } from "@/store/game";

function TraitPicker({
  title,
  words,
  selected,
  onChange,
  locale,
}: {
  title: string;
  words: readonly TraitWord[];
  selected: string[];
  onChange: (ids: string[]) => void;
  locale: "en" | "ko";
}) {
  function toggle(id: string) {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else if (selected.length < MAX_TRAITS_PER_GROUP) onChange([...selected, id]);
  }
  return (
    <section className="px-4">
      <h2 className="font-pixel text-[10px]">{title}</h2>
      <p className="mt-1 text-[10px] opacity-60">
        {selected.length}/{MAX_TRAITS_PER_GROUP}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {words.map((w) => {
          const on = selected.includes(w.id);
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => toggle(w.id)}
              aria-pressed={on}
              className={`border-ink rounded-full border-2 px-3 py-1 text-xs ${on ? "bg-purple text-white" : "bg-white"}`}
            >
              {w[locale]}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function CardPage() {
  const router = useRouter();
  const g = useGame();
  const complete = isComplete(g.answers);

  useEffect(() => {
    if (!complete) router.replace("/play");
  }, [complete, router]);
  if (!complete) return null;

  return (
    <div className="flex flex-col gap-6 py-8">
      <h1 className="font-pixel text-purple px-4 text-sm">Shareable card</h1>
      <TraitPicker
        title={g.locale === "ko" ? "나를 표현하는 말을 골라주세요" : "Words that describe me"}
        words={SELF_TRAITS}
        selected={g.selfTraits}
        onChange={(ids) => g.setTraits("self", ids)}
        locale={g.locale}
      />
      <TraitPicker
        title={
          g.locale === "ko" ? "동료들과 함께 하는 나를 표현하는 말" : "Words that describe me with collaborators"
        }
        words={COLLAB_TRAITS}
        selected={g.collabTraits}
        onChange={(ids) => g.setTraits("collab", ids)}
        locale={g.locale}
      />
      <label className="px-4">
        <span className="font-pixel text-[10px]">Message</span>
        <textarea
          value={g.cardMessage}
          onChange={(e) => g.setCardMessage(e.target.value)}
          maxLength={120}
          rows={3}
          placeholder="Hi, I'm ... nice to meet you!"
          className="pixel-border mt-2 w-full bg-white p-3 text-sm"
        />
      </label>
      {/* TODO: render the card (Figma 32:53827) with a QR code to the player's public result, then export via html-to-image. */}
      <div className="flex justify-center">
        <PixelButton
          onClick={() =>
            void saveResult({
              sessionId: g.sessionId,
              answers: g.answers,
              selfTraits: g.selfTraits,
              collabTraits: g.collabTraits,
              cardMessage: g.cardMessage,
            })
          }
        >
          Save card
        </PixelButton>
      </div>
    </div>
  );
}
