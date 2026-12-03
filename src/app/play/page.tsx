"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Scene } from "@/components/Scene";
import { Stage } from "@/components/Stage";
import { Caption, Counter, NextButton, Pills, SpeechBubble } from "@/components/pixel-ui";
import { DIP, SPRITES, STAGE_EDGE } from "@/content/layout";
import { FIRST_SCREEN_ID, TOTAL_QUESTIONS, fill, follows, getScreen, nextScreenId, previousChoiceId, questionNumber, resumeScreenId, spoken, type PlayScreen, type Screen } from "@/content/story";
import { computeResult, isComplete } from "@/lib/scoring";
import { hasEntered } from "@/lib/session";
import { saveProgress, saveResult } from "@/lib/sync";
import { useGame, useHydrated } from "@/store/game";

/** The dip between chapters (the "(transition)" frames): `exit: "fade"` covers the scene over FADE_MS, `enter: "fade"` clears over FADE_MS. */
const FADE_MS = 500;
/** How long the screen stays covered between the two halves (reads as time passing). */
const HOLD_MS = 450;
/** The overlays reach this far past the frame, over the scene beside it. */
const OUTSIDE = 4000;

export default function PlayPage() {
  const router = useRouter();
  const g = useGame();
  const screen = getScreen(g.currentSceneId);
  const [fade, setFade] = useState<"none" | "out" | "in">(
    screen && screen.advance !== "loading" && screen.enter === "fade" ? "in" : "none",
  );
  const busy = useRef(false);
  /** Whether the history entry for "past the opening screen" exists (see onNext). */
  const introEntry = useRef(false);
  // Pending transition timers, so Back can cancel a fade that is half way through.
  const timers = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  // Guard (after hydration): no account → start screen. A save from an earlier
  // scenario (unknown screen, or one past an unanswered question) continues
  // where the answers say; see resumeScreenId.
  const hydrated = useHydrated();
  const checked = useRef(false);
  // A reload during play (or opening /play directly) goes back to the start screen:
  // only START enters the game. ?hold=1 / ?direct=1 let the test scripts open a screen
  // (those are full page loads, so the address is already right on the first render).
  const allowed = hydrated && !!g.name && (hasEntered() || /[?&](hold|direct)=1(&|$)/.test(window.location.search));
  useEffect(() => {
    if (!hydrated) return;
    if (!allowed) {
      router.replace("/");
      return;
    }
    if (checked.current && screen) return;
    checked.current = true;
    const live = useGame.getState();
    const at = resumeScreenId(live.currentSceneId, live.answers);
    if (at !== live.currentSceneId) live.goTo(at);
  }, [hydrated, allowed, screen, router]);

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
      // Before the first question there is no question to return to: Back goes to the opening screen
      // (the entry popped here was pushed by the first NEXT>> tap, see onNext).
      const question = previousChoiceId(live.currentSceneId);
      const prev = question ?? (live.currentSceneId !== FIRST_SCREEN_ID ? FIRST_SCREEN_ID : null);
      if (!question) introEntry.current = false;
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
    // /play?hold=1 keeps auto screens still, for the screenshot script (scripts/e2e/screens.cjs).
    if (new URLSearchParams(window.location.search).get("hold") === "1") return;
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

  if (!hydrated || !allowed || !screen) return null;
  if (screen.advance === "loading") return <LoadingScreen durationMs={screen.durationMs} />;

  // NEXT>> before the first question adds one history entry (once), so Back there has
  // something to pop and returns to the opening screen instead of leaving the game.
  // Pushed inside the tap, like the answers' entries.
  function onNext() {
    if (screen && previousChoiceId(screen.id) === null && !introEntry.current && !busy.current) {
      introEntry.current = true;
      window.history.pushState({ hcirti: "intro" }, "", window.location.href);
    }
    advance();
  }

  function choose(s: Extract<Screen, { advance: "choice" }>, choiceId: string) {
    g.answer(s.questionId, choiceId);
    // One history entry per answer, so Back can undo it (see the popstate effect).
    window.history.pushState({ hcirti: "answer", question: s.id }, "", window.location.href);
    later(advance, 180);
  }

  const interactive = fade === "none";

  return (
    <Stage background={STAGE_EDGE} bleed>
      <Scene backdrop={screen.background} sprites={screen.sprites.map((name) => SPRITES[name])} cut={screen.enter === "fade"} />
      {screen.counter !== false && <Counter value={questionNumber(screen.id)} total={TOTAL_QUESTIONS} />}
      <Told screen={screen} name={g.name} />

      {/* Entrances wait for the dip to clear, so bubbles pop once the scene is visible. */}
      <div style={{ display: "contents", "--enter-delay": `${screen.enter === "fade" ? FADE_MS : 0}ms` } as React.CSSProperties}>
        {/* A screen reader has the bubbles and the caption from <Told>, with who says what. */}
        <div aria-hidden style={{ display: "contents" }}>
          {screen.bubbles?.map((b) => (
            // Keyed by content: a bubble carried to the next screen stays put, a new line pops in
            // (the thought bubble keeps its place through chapters 3–7 and pops for each new thought).
            <SpeechBubble key={`${b.preset}:${b.text}`} bubble={b} />
          ))}
          {screen.caption && <Caption style={screen.captionStyle}>{fill(screen.caption, g.name)}</Caption>}
        </div>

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
      {screen.advance === "next" && interactive && <NextButton onClick={onNext} y={screen.nextY} />}

      {/* Figma "Rectangle 50" on the (transition) frames: the scene dips into dusk between chapters */}
      <div
        className="pointer-events-none absolute z-30 transition-opacity ease-in-out"
        style={{ inset: -OUTSIDE, background: DIP.color, opacity: fade === "out" ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
      />
      {fade === "in" && <FadeInOverlay />}
    </Stage>
  );
}

/** Starts fully covered and clears once mounted (second half of the dip). */
function FadeInOverlay() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = requestAnimationFrame(() => setOn(false));
    return () => cancelAnimationFrame(t);
  }, []);
  return (
    <div
      className="pointer-events-none absolute z-30 transition-opacity ease-in-out"
      style={{ inset: -OUTSIDE, background: DIP.color, opacity: on ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
    />
  );
}

/**
 * The screen as a screen reader tells it (`spoken` in content/story.ts): the
 * place, the picture, who says what, the caption. The pictures and the
 * bubbles say nothing to it, and nothing tells it that the screen changed.
 *
 * The paragraph lies unseen over the picture, down to the first button, so a
 * finger exploring the screen finds the story where the picture is. A new
 * screen is told once, in one of two ways:
 *   - the button that was pressed is still there (NEXT>> twice in a row):
 *     the focus stays on it and the text is announced (the live region);
 *   - the focus was lost (the choice that was tapped is gone, the page was
 *     just entered): the focus goes to the paragraph, which is then read.
 * Never both, or the screen would be heard twice.
 */
function Told({ screen, name }: { screen: PlayScreen; name: string }) {
  // Came here by playing on, or otherwise (the game taken up again, Back)? Then the place is told again.
  const [seen, setSeen] = useState({ id: screen.id, fresh: true });
  if (seen.id !== screen.id) setSeen({ id: screen.id, fresh: !follows(seen.id, screen.id) });
  const text = spoken(screen.id, name, seen.id === screen.id ? seen.fresh : !follows(seen.id, screen.id));
  const story = useRef<HTMLParagraphElement>(null);
  const live = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!text || !story.current || !live.current) return;
    const lost = !document.activeElement || document.activeElement === document.body;
    live.current.textContent = lost ? "" : text;
    if (lost) story.current.focus({ preventScroll: true });
  }, [text]);

  /** Down to the first thing that can be pressed: nothing of it lies over a button. */
  const bottom = screen.advance === "choice" ? Math.min(...screen.pillYs) : screen.advance === "next" ? (screen.nextY ?? 802) - 12 : 874;
  return (
    <>
      <p ref={story} tabIndex={-1} data-told className="told" style={{ height: bottom }}>
        {text}
      </p>
      <div ref={live} aria-live="polite" data-told-live className="sr-only" />
    </>
  );
}
