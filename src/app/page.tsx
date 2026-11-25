"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PixelButton } from "@/components/PixelButton";
import { useGame } from "@/store/game";
import { upsertProfile } from "@/lib/sync";

export default function StartPage() {
  const router = useRouter();
  const { name, setName, start, locale, setLocale } = useGame();
  const [draft, setDraft] = useState(name);

  function onStart(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    setName(trimmed);
    start();
    void upsertProfile(trimmed);
    router.push("/play");
  }

  return (
    <form onSubmit={onStart} className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
      <div className="text-center">
        <p className="font-pixel text-ink text-sm">What&apos;s your</p>
        <h1 className="font-pixel text-purple my-2 text-5xl">HCI</h1>
        <p className="font-pixel text-ink text-sm">researcher type?</p>
      </div>

      {/* Character art placeholder — export Figma node 27:346 ("image 49") to /public/start-hero.png */}
      <div className="border-ink/30 flex h-56 w-56 items-center justify-center border-2 border-dashed text-xs opacity-60">
        start-hero.png
      </div>

      <label className="w-full max-w-xs">
        <span className="sr-only">Your name</span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="enter your name"
          maxLength={40}
          className="pixel-border w-full bg-white px-4 py-3 text-center text-sm"
          autoComplete="name"
        />
      </label>

      <PixelButton type="submit" disabled={!draft.trim()}>
        Press start
      </PixelButton>

      <div className="flex gap-3 text-xs">
        {(["en", "ko"] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLocale(l)}
            className={locale === l ? "font-bold underline" : "opacity-60"}
          >
            {l === "en" ? "English" : "한국어"}
          </button>
        ))}
      </div>
    </form>
  );
}
