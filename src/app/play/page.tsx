"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoadingScreen } from "@/components/LoadingScreen";
import { SceneBackground } from "@/components/SceneBackground";
import { Band, Stage } from "@/components/Stage";
import { Caption, Counter, NextButton, Pills, RingRing, SpeechBubble } from "@/components/pixel-ui";
import {
  RETIRED_SCREENS,
  SCENARIO,
  chapterOf,
  TOTAL_QUESTIONS,
  fill,
  getScreen,
  nextScreenId,
  previousChoiceId,
  questionNumber,
  type Screen,
} from "@/content/story";
import { BUBBLES, CAPTION_STYLES, SFX } from "@/content/layout";
import { forVariant, parseVariant, sceneUrl, showsCounter, type PlayScreen, type SceneVariant } from "@/content/variants";
import { computeResult, isComplete } from "@/lib/scoring";
import { saveProgress, saveResult } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

/** Dip-to-black halves: `exit: "fade"` darkens over FADE_MS, `enter: "fade"` clears over FADE_MS. */
const FADE_MS = 500;
/** How long the screen stays black between the two halves (reads as time passing). */
const HOLD_MS = 450;
/** Wash (screen.wash): the screen floods with colour fast, holds while the scene
 *  cross-fades underneath (SceneBackground takes 450 ms), then clears. */
const WASH_IN_MS = 200;
const WASH_HOLD_MS = 300;
const WASH_OUT_MS = 370;
/** 시안2 page colour (the frames' fill), shown around a shrunk illustration. */
const SIMPLE_PAGE = "#fef4ff";
/**
 * How the scene and its bubbles adapt to the phone's height (see <Band>).
 * Original: full-bleed scenes cover the screen and move up with the captions
 * and choices (their dark lower strip is where the text sits), as far as the
 * topmost bubble shown on that scene image allows (kept below the counter,
 * y58). One value per image, so the art does not jump between its screens.
 * 시안2: illustration + bubbles (y127…550) fit between the counter (ends y64)
 * and the 4-option choices (y557, kept 8px clear).
 */
const SCENE_TOP: Readonly<Record<string, number>> = (() => {
  const top: Record<string, number> = {};
  for (const s of SCENARIO) {
    if (s.advance === "loading") continue;
    const ys = [...(s.bubbles ?? []).map((b) => BUBBLES[b.preset].art.y), ...(s.sfx ? SFX.map((x) => x.box.y) : [])];
    top[s.background] = Math.min(top[s.background] ?? Infinity, ...ys);
  }
  return top;
})();
/**
 * Where captions and choices may rise to on a short screen (original variant;
 * 시안2 keeps the frame's distances). Choices end 24px above the bottom edge;
 * a narration caption ends 16px above NEXT>> (which keeps its 44px); the
 * question line above the choices (3-2, 3-3) moves with its chapter's choices.
 */
function textBottoms(screen: PlayScreen, view: PlayScreen, variant: SceneVariant) {
  if (variant === "simple") return { pills: {}, caption: {} };
  const pillsEnd = (s: PlayScreen) => (s.advance === "choice" ? s.pillYs[s.pillYs.length - 1] + s.pillHeight : undefined);
  const chapterChoice = SCENARIO.find((s): s is PlayScreen => s.advance === "choice" && chapterOf(s.id) === chapterOf(screen.id));
  const pills = pillsEnd(view);
  const style = CAPTION_STYLES[view.captionStyle ?? "silk-white"];
  const question = view.captionStyle === "jersey-center-624" && chapterChoice ? pillsEnd(chapterChoice) : undefined;
  return {
    pills: pills !== undefined ? { contentBottom: pills, margin: 24 } : {},
    caption: question !== undefined ? { contentBottom: question, margin: 24 } : { contentBottom: style.box.y + style.box.h, margin: 874 - 798 + 16 },
  };
}

function sceneBand(screen: { background: string }, variant: SceneVariant) {
  if (variant === "simple") return { mode: "fit", region: [127, 550], minTop: 70, bottomGap: 874 - 557 + 8 } as const;
  return { mode: "cover", region: [SCENE_TOP[screen.background] ?? Infinity, 874], minTop: 58 } as const;
}

export default function PlayPage() {
  const router = useRouter();
  const g = useGame();
  const screen = getScreen(g.currentSceneId);
  const [fade, setFade] = useState<"none" | "out" | "in">(
    screen && screen.advance !== "loading" && screen.enter === "fade" ? "in" : "none",
  );
  const busy = useRef(false);
  // Pending transition timers, so Back can cancel a fade that is half way through.
  const timers = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  // Keep the last wash colour so the overlay can fade out in it after the screen changes,
  // and remember which screen washed so the next one delays its entrances until it clears.
  const [washColor, setWashColor] = useState<string | null>(null);
  const [washedId, setWashedId] = useState<string | null>(null);
  const wash = screen && screen.advance !== "loading" ? screen.wash : undefined;
  if (wash && wash !== washColor) setWashColor(wash);
  if (wash && screen && washedId !== screen.id) setWashedId(screen.id);
  const afterWash = !wash && !!screen && washedId !== null && nextScreenId(washedId) === screen.id;

  // Test links: /play?bg=1 or /play?bg=2 switch the scene art mid-game.
  const setSceneVariant = g.setSceneVariant;
  useEffect(() => {
    const v = parseVariant(new URLSearchParams(window.location.search).get("bg"));
    if (v) setSceneVariant(v);
  }, [setSceneVariant]);

  // Guard (after hydration): no account → start screen; unknown screen id (old save) → restart.
  const hydrated = useHydrated();
  useEffect(() => {
    if (!hydrated) return;
    if (!g.name) router.replace("/");
    else if (!screen) {
      // A save that stopped on a screen since removed resumes where that screen led; anything else restarts.
      const moved = RETIRED_SCREENS[g.currentSceneId];
      if (moved) g.goTo(moved);
      else g.start();
    }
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
        later(() => {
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
      later(go, FADE_MS + HOLD_MS);
    } else {
      go();
    }
  }, [screen, later]);

  // Phone / browser Back: every answer adds one /play history entry (pushed in
  // the tap itself, see choose(), so browsers never treat it as a trap and skip
  // it). Each Back pops one of them and returns to the question before the
  // current screen, with its answer highlighted. With no answers left to undo,
  // Back leaves to the account screen like any page. Nothing is pushed here,
  // so repeated Back presses work.
  useEffect(() => {
    if (!hydrated) return;
    const onPop = () => {
      if (window.location.pathname !== "/play") return;
      const live = useGame.getState();
      const prev = previousChoiceId(live.currentSceneId);
      if (!prev) return;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      busy.current = false;
      setFade("none");
      live.goTo(prev);
      void saveProgress(live.token, prev, live.answers);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [hydrated]);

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
    // Cancelled if the player presses Back while the bar fills.
    let cancelled = false;
    let t: number | undefined;
    void saveResult(live.token, result.code).then(() => {
      if (cancelled) return;
      const wait = Math.max(0, screen.durationMs - (Date.now() - started));
      t = window.setTimeout(() => router.push("/result"), wait);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [screen, router]);

  if (!hydrated || !screen) return null;
  if (screen.advance === "loading") return <LoadingScreen durationMs={screen.durationMs} />;

  function choose(s: Extract<Screen, { advance: "choice" }>, choiceId: string) {
    g.answer(s.questionId, choiceId);
    // One history entry per answer, so Back can undo it (see the popstate effect).
    window.history.pushState({ hcirti: "answer", question: s.id }, "", window.location.href);
    later(advance, 180);
  }

  const interactive = fade === "none";
  // What this screen looks like in the chosen scene variant (시나리오 or 시안2).
  const variant = g.sceneVariant;
  const view = forVariant(screen, variant);
  const text = textBottoms(screen, view, variant);
  const chrome = variant;

  return (
    <Stage background={variant === "simple" ? SIMPLE_PAGE : "#2a2238"} fill>
      {/* Phones fill the screen (Stage fill): the scene covers it, the counter
          stays at the top, captions / choices / NEXT keep their distance to the
          bottom edge. 시안2 shrinks its illustration + bubbles on short screens
          so they fit between the counter and the choices. */}
      <Band {...sceneBand(screen, variant)} sized>
        <SceneBackground name={sceneUrl(screen, variant)} />
      </Band>
      {showsCounter(screen, variant) && (
        <Counter value={questionNumber(screen.id)} total={TOTAL_QUESTIONS} chrome={chrome} />
      )}

      {/* Entrances wait for the fade-in from black, so bubbles pop once the scene is visible. */}
      <div
        style={
          {
            display: "contents",
            "--enter-delay": `${screen.enter === "fade" ? FADE_MS : afterWash ? WASH_HOLD_MS + WASH_OUT_MS / 2 : 0}ms`,
          } as React.CSSProperties
        }
      >
        <Band {...sceneBand(screen, variant)}>
          {view.bubbles?.map((b) => (
            <SpeechBubble key={`${b.preset}:${b.text}`} bubble={b} />
          ))}
          {view.sfx && <RingRing />}
        </Band>
        <Band mode="bottom" {...text.caption}>
          {view.caption && (
            <Caption style={view.captionStyle}>{fill(view.caption, g.name)}</Caption>
          )}
        </Band>
        <Band mode="bottom" {...text.pills}>
          {view.advance === "choice" && (
            <Pills
              choices={view.choices}
              height={view.pillHeight}
              colors={view.pillColors}
              ys={view.pillYs}
              selected={g.answers[view.questionId]}
              onSelect={interactive ? (id) => choose(view, id) : () => {}}
            />
          )}
        </Band>
      </div>
      <Band mode="bottom">
        {screen.advance === "next" && interactive && (
          <NextButton onClick={advance} chrome={chrome} />
        )}
      </Band>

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
