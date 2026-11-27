"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoadingScreen } from "@/components/LoadingScreen";
import { SceneBackground } from "@/components/SceneBackground";
import { Stage } from "@/components/Stage";
import { Caption, Counter, NextButton, Pills, RingRing, SpeechBubble } from "@/components/pixel-ui";
import { TOTAL_QUESTIONS, fill, getScreen, nextScreenId, questionNumber, type Screen } from "@/content/story";
import { computeResult, isComplete } from "@/lib/scoring";
import { saveProgress, saveResult } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

/** Dip-to-black halves: `exit: "fade"` darkens over FADE_MS, `enter: "fade"` clears over FADE_MS. */
const FADE_MS = 500;
/** How long the screen stays black between the two halves (reads as time passing). */
const HOLD_MS = 450;
/** Wash (screen.wash): the screen floods with colour fast, holds while the scene
 *  cross-fades underneath (SceneBackground takes 450 ms), then clears. */
const WASH_IN_MS = 300;
const WASH_HOLD_MS = 450;
const WASH_OUT_MS = 550;

export default function PlayPage() {
  const router = useRouter();
  const g = useGame();
  const screen = getScreen(g.currentSceneId);
  const [fade, setFade] = useState<"none" | "out" | "in">(
    screen && screen.advance !== "loading" && screen.enter === "fade" ? "in" : "none",
  );
  const busy = useRef(false);
  // Keep the last wash colour so the overlay can fade out in it after the screen changes,
  // and remember which screen washed so the next one delays its entrances until it clears.
  const [washColor, setWashColor] = useState<string | null>(null);
  const [washedId, setWashedId] = useState<string | null>(null);
  const wash = screen && screen.advance !== "loading" ? screen.wash : undefined;
  if (wash && wash !== washColor) setWashColor(wash);
  if (wash && screen && washedId !== screen.id) setWashedId(screen.id);
  const afterWash = !wash && !!screen && washedId !== null && nextScreenId(washedId) === screen.id;

  // Guard (after hydration): no account → start screen; unknown screen id (old save) → restart.
  const hydrated = useHydrated();
  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!screen) g.start();
  }, [hydrated, g, g.name, screen, router]);

  const advance = useCallback(() => {
    if (!screen || screen.advance === "loading" || busy.current) return;
    busy.current = true;
    // Read the store directly: an answer recorded a moment ago must be in the save.
    const live = useGame.getState();
    const next = nextScreenId(screen.id);
    const target = next ? getScreen(next) : undefined;

    const go = () => {
      if (!next || !target) {
        busy.current = false;
        return;
      }
      live.goTo(next);
      void saveProgress(live.token, next, live.answers);
      if (target.advance !== "loading" && target.enter === "fade") {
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

  // Loading: compute and save the result while the bar fills, then show it.
  useEffect(() => {
    if (!screen || screen.advance !== "loading") return;
    const live = useGame.getState();
    if (!isComplete(live.answers)) {
      live.start();
      return;
    }
    const started = Date.now();
    const result = computeResult(live.answers);
    live.setResult(result.code);
    void saveResult(live.token, result.code).then(() => {
      const wait = Math.max(0, screen.durationMs - (Date.now() - started));
      setTimeout(() => router.push("/result"), wait);
    });
  }, [screen, router]);

  if (!hydrated || !screen) return null;
  if (screen.advance === "loading") return <LoadingScreen durationMs={screen.durationMs} />;

  function choose(s: Extract<Screen, { advance: "choice" }>, choiceId: string) {
    g.answer(s.questionId, choiceId);
    setTimeout(advance, 180);
  }

  const interactive = fade === "none";

  return (
    <Stage background="#2a2238">
      <SceneBackground name={screen.background} />
      <Counter value={questionNumber(screen.id)} total={TOTAL_QUESTIONS} />

      {/* Entrances wait for the fade-in from black, so bubbles pop once the scene is visible. */}
      <div
        style={{ display: "contents", "--enter-delay": `${screen.enter === "fade" ? FADE_MS : afterWash ? WASH_HOLD_MS + WASH_OUT_MS / 2 : 0}ms` } as React.CSSProperties}
      >
        {screen.bubbles?.map((b) => (
          <SpeechBubble key={`${b.preset}:${b.text}`} bubble={b} />
        ))}
        {screen.sfx && <RingRing />}
        {screen.caption && <Caption style={screen.captionStyle}>{fill(screen.caption, g.name)}</Caption>}

        {screen.advance === "choice" && (
          <Pills
            choices={screen.choices}
            height={screen.pillHeight}
            colors={screen.pillColors}
            ys={screen.pillYs}
            selected={g.answers[screen.questionId]}
            onSelect={interactive ? (id) => choose(screen, id) : () => {}}
          />
        )}
      </div>
      {screen.advance === "next" && interactive && <NextButton onClick={advance} />}

      {/* Figma 10-0 "Rectangle 50": the screen turns lavender while moving between places */}
      {/* Always mounted, so the first wash fades in instead of popping. */}
      <div
        className="pointer-events-none absolute"
        style={{
          inset: -2,
          background: washColor ?? "transparent",
          opacity: wash ? 1 : 0,
          transitionProperty: "opacity",
          transitionDuration: `${wash ? WASH_IN_MS : WASH_OUT_MS}ms`,
          transitionDelay: `${wash ? 0 : WASH_HOLD_MS}ms`,
          transitionTimingFunction: wash ? "ease-out" : "ease-in-out",
        }}
      />

      {/* Figma "Rectangle 50": dip to black between chapters */}
      <div
        className="pointer-events-none absolute inset-0 bg-black transition-opacity ease-in-out"
        style={{ opacity: fade === "out" ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
      />
      {fade === "in" && <FadeInOverlay />}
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
