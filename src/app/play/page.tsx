"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Caption, NextButton } from "@/components/Caption";
import { ChoiceList } from "@/components/ChoiceList";
import { LoadingScreen } from "@/components/LoadingScreen";
import { SceneBackground } from "@/components/SceneBackground";
import { SpeechBubble } from "@/components/SpeechBubble";
import { fill, getScreen, nextScreenId, type Screen } from "@/content/story";
import { isComplete } from "@/lib/scoring";
import { saveProgress, saveResult } from "@/lib/sync";
import { useGame } from "@/store/game";

const FADE_MS = 500;

export default function PlayPage() {
  const router = useRouter();
  const g = useGame();
  const screen = getScreen(g.currentSceneId);
  const [fade, setFade] = useState<"in" | "out" | "none">(screen?.advance !== "loading" && screen?.fadeIn ? "in" : "none");
  const busy = useRef(false);

  // Guard: no name → start screen; unknown screen id (old save) → restart.
  useEffect(() => {
    if (!g.name) router.replace("/");
    else if (!screen) g.start();
  }, [g, g.name, screen, router]);

  const go = useCallback(
    (next: string | null) => {
      if (!next) {
        router.push("/result");
        return;
      }
      g.goTo(next);
      const target = getScreen(next);
      setFade(target && target.advance !== "loading" && target.fadeIn ? "in" : "none");
      busy.current = false;
      void saveProgress({ sessionId: g.sessionId, currentSceneId: next, answers: g.answers, locale: g.locale })
        .then((id) => id && g.setSessionId(id));
    },
    [g, router],
  );

  const advance = useCallback(() => {
    if (!screen || busy.current) return;
    busy.current = true;
    const next = nextScreenId(screen.id);
    if (screen.advance !== "loading" && screen.fadeOut) {
      setFade("out");
      setTimeout(() => go(next), FADE_MS);
    } else {
      go(next);
    }
  }, [screen, go]);

  // Fade-in finishes on its own; auto screens advance after their duration.
  useEffect(() => {
    if (fade !== "in") return;
    const t = setTimeout(() => setFade("none"), FADE_MS);
    return () => clearTimeout(t);
  }, [fade, screen?.id]);

  useEffect(() => {
    if (!screen || screen.advance !== "auto") return;
    const t = setTimeout(advance, screen.durationMs);
    return () => clearTimeout(t);
  }, [screen, advance]);

  // Loading: persist the result while the bar fills, then show it.
  useEffect(() => {
    if (!screen || screen.advance !== "loading") return;
    const started = Date.now();
    const save = isComplete(g.answers)
      ? saveResult({ sessionId: g.sessionId, answers: g.answers })
      : Promise.resolve();
    void save.then(() => {
      const wait = Math.max(0, screen.durationMs - (Date.now() - started));
      setTimeout(() => router.push("/result"), wait);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen?.id]);

  if (!screen) return null;
  if (screen.advance === "loading") return <LoadingScreen durationMs={screen.durationMs} />;

  function choose(s: Extract<Screen, { advance: "choice" }>, choiceId: string) {
    g.answer(s.questionId, choiceId);
    setTimeout(advance, 220); // let the selected pill highlight first
  }

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col">
      <SceneBackground name={screen.background} />

      {screen.bubbles?.map((b, i) => (
        <SpeechBubble key={i} bubble={b} locale={g.locale} />
      ))}

      {screen.sfx && (
        <div className="font-pixel absolute top-[38%] right-6 z-10 -rotate-6 text-xl text-[#ffd84d] [text-shadow:2px_2px_0_#1f1a33]">
          {screen.sfx[g.locale]}
        </div>
      )}

      <div className="relative z-10 mt-auto flex flex-col gap-4 pb-4">
        {screen.caption && <Caption>{fill(screen.caption[g.locale], g.name)}</Caption>}

        {screen.advance === "choice" && (
          <ChoiceList
            choices={screen.choices}
            locale={g.locale}
            selected={g.answers[screen.questionId]}
            onSelect={(id) => choose(screen, id)}
          />
        )}

        {screen.advance === "next" ? (
          <NextButton onClick={advance} />
        ) : (
          <div className="h-11" aria-hidden />
        )}
      </div>

      {/* Fade to / from black between chapters */}
      <div
        className="pointer-events-none absolute inset-0 z-20 bg-black transition-opacity ease-in-out"
        style={{ opacity: fade === "none" ? 0 : fade === "out" ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
        data-fade={fade}
      />
      {fade === "in" && <FadeInOverlay />}
    </div>
  );
}

/** Starts fully black and fades away once mounted. */
function FadeInOverlay() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = requestAnimationFrame(() => setOn(false));
    return () => cancelAnimationFrame(t);
  }, []);
  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 bg-black transition-opacity ease-in-out"
      style={{ opacity: on ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
    />
  );
}
