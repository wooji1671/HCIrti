"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { SceneBackground } from "@/components/SceneBackground";
import { At, Stage } from "@/components/Stage";
import { Caption, Counter, NextButton, Pills, SpeechBubble } from "@/components/pixel-ui";
import { TOTAL_QUESTIONS, fill, getScreen, nextScreenId, questionNumber, type Screen } from "@/content/story";
import { saveProgress } from "@/lib/sync";
import { useGame } from "@/store/game";

/** Length of an exit animation (see .walk-right in globals.css). */
const EXIT_MS = 1700;

export default function PlayPage() {
  const router = useRouter();
  const g = useGame();
  const screen = getScreen(g.currentSceneId);
  const [ended, setEnded] = useState(false);
  const [exiting, setExiting] = useState(false);
  const busy = useRef(false);

  // Guard: no account → start screen; unknown screen id (old save) → restart.
  useEffect(() => {
    if (!g.name) router.replace("/");
    else if (!screen) g.start();
  }, [g, g.name, screen, router]);

  const advance = useCallback(() => {
    if (!screen || busy.current) return;
    busy.current = true;
    // Read the store directly: an answer recorded a moment ago must be in the save.
    const live = useGame.getState();
    const next = nextScreenId(screen.id);
    if (screen.exit && !exiting) {
      // Play the exit animation first, then move on.
      setExiting(true);
      setTimeout(() => {
        setExiting(false);
        busy.current = false;
        if (next) {
          live.goTo(next);
          void saveProgress(live.token, next, live.answers);
        }
      }, EXIT_MS);
      return;
    }
    if (!next) {
      // Frames after 2-2 are not built yet.
      void saveProgress(live.token, screen.id, live.answers);
      setEnded(true);
      busy.current = false;
      return;
    }
    live.goTo(next);
    busy.current = false;
    void saveProgress(live.token, next, live.answers);
  }, [screen, exiting]);

  useEffect(() => {
    if (!screen || screen.advance !== "auto") return;
    const t = setTimeout(advance, screen.durationMs);
    return () => clearTimeout(t);
  }, [screen, advance]);

  if (!screen) return null;

  function choose(s: Extract<Screen, { advance: "choice" }>, choiceId: string) {
    g.answer(s.questionId, choiceId);
    setTimeout(advance, 180);
  }

  return (
    <Stage background="#2a2238">
      <SceneBackground name={screen.background} />
      {screen.actor && (
        <At
          {...screen.actor.box}
          className={exiting && screen.exit === "walk-right" ? "walk-right" : ""}
          style={{ "--walk-ms": `${EXIT_MS - 100}ms` } as React.CSSProperties}
        >
          <div className="bob h-full w-full">
            <Image src={`/sprites/${screen.actor.asset}.png`} alt="" width={283} height={450} className="pixel h-full w-full" priority />
          </div>
        </At>
      )}
      <Counter value={questionNumber(screen.id)} total={TOTAL_QUESTIONS} />

      {screen.bubbles?.map((b, i) => (
        <SpeechBubble key={`${screen.id}-${i}`} bubble={b} />
      ))}
      {screen.caption && <Caption>{fill(screen.caption, g.name)}</Caption>}

      {screen.advance === "choice" && (
        <Pills
          choices={screen.choices}
          colors={screen.pillColors}
          ys={screen.pillYs}
          selected={g.answers[screen.questionId]}
          onSelect={(id) => choose(screen, id)}
        />
      )}
      {screen.advance === "next" && !exiting && <NextButton onClick={advance} />}

      {ended && <EndOfDemo onRestart={() => { g.start(); setEnded(false); }} onSignOut={() => { g.signOut(); router.replace("/"); }} />}
    </Stage>
  );
}

/** Placeholder until the frames after 2-2 are implemented. */
function EndOfDemo({ onRestart, onSignOut }: { onRestart: () => void; onSignOut: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-black/70">
      <At x={26} y={360} w={350} className="font-silk text-center text-[18px] leading-[1.5] text-white">
        to be continued...
      </At>
      <At x={26} y={420} w={350} className="font-jersey25 text-center text-[16px] leading-[1.4] text-white/70">
        Your answer is saved. The next scenes are coming soon.
      </At>
      <button type="button" onClick={onRestart} className="font-silk absolute left-[120px] top-[520px] w-[162px] cursor-pointer text-[16px] text-white underline underline-offset-4">
        play again
      </button>
      <button type="button" onClick={onSignOut} className="font-silk absolute left-[120px] top-[570px] w-[162px] cursor-pointer text-[14px] text-white/60">
        switch account
      </button>
    </div>
  );
}
