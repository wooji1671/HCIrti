"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { SceneBackground } from "@/components/SceneBackground";
import { At, Stage } from "@/components/Stage";
import { Caption, Counter, NextButton, Pills, RingRing, SpeechBubble } from "@/components/pixel-ui";
import { TOTAL_QUESTIONS, fill, getScreen, nextScreenId, questionNumber, type Screen } from "@/content/story";
import { saveProgress } from "@/lib/sync";
import { useGame } from "@/store/game";

/** Dip-to-black halves: `exit: "fade"` darkens over FADE_MS, `enter: "fade"` clears over FADE_MS. */
const FADE_MS = 500;
/** How long the screen stays black between the two halves (reads as time passing). */
const HOLD_MS = 450;

export default function PlayPage() {
  const router = useRouter();
  const g = useGame();
  const screen = getScreen(g.currentSceneId);
  const [ended, setEnded] = useState(false);
  const [fade, setFade] = useState<"none" | "out" | "in">(screen?.enter === "fade" ? "in" : "none");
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
    const target = next ? getScreen(next) : undefined;

    const go = () => {
      if (!next || !target) {
        // Frames after the last built one are not implemented yet.
        void saveProgress(live.token, screen.id, live.answers);
        setEnded(true);
        busy.current = false;
        return;
      }
      live.goTo(next);
      void saveProgress(live.token, next, live.answers);
      if (target.enter === "fade") {
        setFade("in");
        setTimeout(() => {
          setFade("none");
          busy.current = false;
        }, FADE_MS);
      } else {
        setFade("none");
        busy.current = false;
      }
    };

    if (screen.exit === "fade") {
      setFade("out");
      setTimeout(go, FADE_MS + HOLD_MS);
    } else {
      go();
    }
  }, [screen]);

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

  const interactive = fade === "none" && !ended;

  return (
    <Stage background="#2a2238">
      <SceneBackground name={screen.background} />
      <Counter value={questionNumber(screen.id)} total={TOTAL_QUESTIONS} />

      {/* Entrances wait for the fade-in from black, so bubbles pop once the scene is visible. */}
      <div style={{ display: "contents", "--enter-delay": `${screen.enter === "fade" ? FADE_MS : 0}ms` } as React.CSSProperties}>
      {screen.bubbles?.map((b) => (
        <SpeechBubble key={`${b.preset}:${b.text}`} bubble={b} />
      ))}
      {screen.sfx && <RingRing />}
      {screen.caption && <Caption style={screen.captionStyle}>{fill(screen.caption, g.name)}</Caption>}

      {screen.advance === "choice" && interactive && (
        <Pills
          choices={screen.choices}
          height={screen.pillHeight}
          colors={screen.pillColors}
          ys={screen.pillYs}
          selected={g.answers[screen.questionId]}
          onSelect={(id) => choose(screen, id)}
        />
      )}
      {screen.advance === "choice" && !interactive && (
        <Pills choices={screen.choices} height={screen.pillHeight} colors={screen.pillColors} ys={screen.pillYs} selected={g.answers[screen.questionId]} onSelect={() => {}} />
      )}
      </div>
      {screen.advance === "next" && interactive && <NextButton onClick={advance} />}

      {/* Figma "Rectangle 50": dip to black between chapters */}
      <div
        className="pointer-events-none absolute inset-0 bg-black transition-opacity ease-in-out"
        style={{ opacity: fade === "out" ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
      />
      {fade === "in" && <FadeInOverlay />}

      {ended && (
        <EndOfDemo
          onRestart={() => {
            g.start();
            setEnded(false);
          }}
          onSignOut={() => {
            g.signOut();
            router.replace("/");
          }}
        />
      )}
    </Stage>
  );
}

/** Starts fully black and clears once mounted (second half of the dip). */
function FadeInOverlay() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = requestAnimationFrame(() => setOn(false));
    return () => cancelAnimationFrame(t);
  }, []);
  return (
    <div
      className="pointer-events-none absolute inset-0 bg-black transition-opacity ease-in-out"
      style={{ opacity: on ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
    />
  );
}

/** Placeholder until the loading and result screens are implemented. */
function EndOfDemo({ onRestart, onSignOut }: { onRestart: () => void; onSignOut: () => void }) {
  return (
    <div className="absolute inset-0 bg-black/70">
      <At x={26} y={360} w={350} className="font-silk text-center text-[18px] leading-[1.5] text-white">
        to be continued...
      </At>
      <At x={26} y={420} w={350} className="font-jersey25 text-center text-[16px] leading-[1.4] text-white/70">
        Your answers are saved. The next scenes are coming soon.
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
