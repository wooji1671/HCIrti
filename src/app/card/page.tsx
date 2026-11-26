"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Stage } from "@/components/Stage";
import { COLLAB_TRAITS, MAX_TRAITS_PER_GROUP, SELF_TRAITS, type TraitWord } from "@/content/traits";
import { isComplete } from "@/lib/scoring";
import { saveResult } from "@/lib/sync";
import { useGame } from "@/store/game";

function TraitPicker({
  title,
  words,
  selected,
  onChange,
}: {
  title: string;
  words: readonly TraitWord[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  function toggle(id: string) {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else if (selected.length < MAX_TRAITS_PER_GROUP) onChange([...selected, id]);
  }
  return (
    <section>
      <h2 className="font-silk text-ink text-[14px]">{title}</h2>
      <p className="font-jersey25 mt-1 text-[14px] opacity-60">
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
              className={`font-jersey25 rounded-full border-2 border-[#393638] px-3 py-1 text-[16px] ${on ? "bg-purple text-white" : "bg-white"}`}
            >
              {w.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Card builder. Not yet designed in the Flow page (see Asset page 32:53766 /
 * 32:53827), so this is a plain layout inside the stage for now.
 */
export default function CardPage() {
  const router = useRouter();
  const g = useGame();
  const complete = isComplete(g.answers);

  useEffect(() => {
    if (!complete) router.replace("/play");
  }, [complete, router]);
  if (!complete) return null;

  return (
    <Stage height={1500} background="#fef4ff">
      <div className="absolute inset-0 flex flex-col gap-6 px-6 py-8">
        <h1 className="font-press text-purple text-[18px]">Shareable card</h1>
        <TraitPicker title="Words that describe me" words={SELF_TRAITS} selected={g.selfTraits} onChange={(ids) => g.setTraits("self", ids)} />
        <TraitPicker title="Words that describe me with collaborators" words={COLLAB_TRAITS} selected={g.collabTraits} onChange={(ids) => g.setTraits("collab", ids)} />
        <label>
          <span className="font-silk text-ink text-[14px]">Message</span>
          <textarea
            value={g.cardMessage}
            onChange={(e) => g.setCardMessage(e.target.value)}
            maxLength={120}
            rows={3}
            placeholder="Hi, I'm ... nice to meet you!"
            className="font-jersey25 mt-2 w-full border-2 border-[#393638] bg-white p-3 text-[16px]"
          />
        </label>
        {/* TODO: render the card (Figma 32:53827) with a QR code to the player's public result, then export via html-to-image. */}
        <button
          type="button"
          className="font-silk bg-purple self-center px-6 py-3 text-[16px] text-white"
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
        </button>
      </div>
    </Stage>
  );
}
