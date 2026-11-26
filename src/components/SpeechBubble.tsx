import Image from "next/image";
import type { Bubble } from "@/content/story";
import type { Locale } from "@/store/game";

const PLACE: Record<Bubble["placement"], string> = {
  "top-left": "left-4 top-14 max-w-[72%]",
  "top-right": "right-4 top-14 max-w-[64%]",
  "top-center": "left-1/2 top-16 -translate-x-1/2 max-w-[70%]",
  "mid-left": "left-5 top-[42%] max-w-[50%]",
};

const TONE: Record<Bubble["tone"], string> = {
  light: "bg-cream text-ink",
  dark: "bg-[#534267] text-white",
};

export function SpeechBubble({ bubble, locale }: { bubble: Bubble; locale: Locale }) {
  return (
    <div className={`absolute z-10 flex items-start gap-2 ${PLACE[bubble.placement]}`}>
      {bubble.portrait && (
        <Image
          src={`/sprites/${bubble.portrait}.png`}
          alt=""
          width={96}
          height={85}
          className="pixel mt-1 h-16 w-auto shrink-0"
        />
      )}
      <div
        className={`font-pixel rounded-xl px-4 py-3 text-[9px] leading-[1.7] shadow-[3px_3px_0_0_#1f1a33] ${TONE[bubble.tone]}`}
      >
        {bubble.text[locale]}
      </div>
    </div>
  );
}
