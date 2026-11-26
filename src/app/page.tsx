"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { At, Stage } from "@/components/Stage";
import { START } from "@/content/layout";
import { upsertProfile } from "@/lib/sync";
import { useGame } from "@/store/game";

/** Figma frame "0": blurred lab, logo, hero, name pill, START. */
export default function StartPage() {
  const router = useRouter();
  const { name, setName, start } = useGame();
  const [draft, setDraft] = useState(name);
  const ready = draft.trim().length > 0;

  function onStart(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    const trimmed = draft.trim();
    setName(trimmed);
    start();
    void upsertProfile(trimmed);
    router.push("/play");
  }

  return (
    <Stage background="#2a2238">
      <form onSubmit={onStart} className="absolute inset-0">
        {/* image 55 with the 2.5px layer blur from the design */}
        <div
          className="absolute inset-[-6px]"
          style={{ backgroundImage: "url(/scenes/start_room.png)", backgroundSize: "cover", backgroundPosition: "center", filter: "blur(2.5px)" }}
        />
        <At {...START.logo}>
          <Image src="/ui/logo.png" alt="HCI — What's your researcher type?" width={710} height={182} className="pixel h-full w-full" priority />
        </At>
        <At {...START.hero}>
          <Image src="/start-hero.png" alt="" width={642} height={702} className="pixel h-full w-full" priority />
        </At>
        <At {...START.namePill}>
          <Image src="/ui/name_pill.png" alt="" width={424} height={98} className="pixel h-full w-full" />
          <label className="absolute inset-0">
            <span className="sr-only">Your name</span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="enter your name"
              maxLength={24}
              autoComplete="name"
              enterKeyHint="go"
              className="font-silk h-full w-full bg-transparent px-5 text-center text-[16px] leading-[1.5] tracking-[-0.2px] text-[#545454] outline-none placeholder:text-[#545454]"
            />
          </label>
        </At>
        <button
          type="submit"
          disabled={!ready}
          className="font-silk absolute cursor-pointer text-[32px] leading-none text-white transition-opacity disabled:cursor-default disabled:opacity-40"
          style={{ left: START.start.x - 10, top: START.start.y - 10, padding: 10 }}
        >
          START
        </button>
      </form>
    </Stage>
  );
}
