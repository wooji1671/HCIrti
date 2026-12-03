"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { At, Stage } from "@/components/Stage";
import { DEMO_NAME, DEMO_TAPS, DEMO_TAP_GAP_MS, DEMO_TYPE, answersFor, demoCollection } from "@/content/demo";
import { START } from "@/content/layout";
import { lastChoiceId } from "@/content/story";
import { isSupabaseConfigured } from "@/lib/env";
import { preloadGame } from "@/lib/preload";
import { markEntered } from "@/lib/session";
import { adoptServerCard } from "@/lib/collect";
import { fetchMyCard, login } from "@/lib/sync";
import { useGame } from "@/store/game";

const MIN_PASSWORD = 4;
/** How long the "password too short" note stays. */
const SHORT_NOTE_MS = 2200;
/** Name and password are at most this long. */
const MAX_LENGTH = 20;
/** The name is typed in English: letters, digits, spaces and . ' - only. Anything else is dropped as it is typed. */
const NOT_NAME = /[^A-Za-z0-9 .'-]/g;
const cleanName = (value: string) => value.replace(NOT_NAME, "").slice(0, MAX_LENGTH);

/**
 * Figma frame "시작화면": logo, hero, name + password, START on the flat page.
 * Name + password is the player's account: the same pair resumes the same
 * progress on any device.
 */
export default function StartPage() {
  const router = useRouter();
  const g = useGame();
  const [name, setName] = useState(() => cleanName(g.name));
  /** The last keystroke was dropped (another alphabet): say why, until the next accepted one. */
  const [rejected, setRejected] = useState(false);
  /** START was tapped with a password shorter than MIN_PASSWORD: say so for a moment. */
  const [tooShort, setTooShort] = useState(false);
  const tooShortTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(tooShortTimer.current), []);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = name.trim().length > 0 && password.length >= MIN_PASSWORD && !busy;

  // Fetch every play-screen asset while the player types, so the game never
  // stalls between screens.
  useEffect(() => {
    void preloadGame();
  }, []);

  // Test shortcut: five quick taps on START while it is inactive (name or
  // password missing) open the result as if the game had been played, with
  // cards already in the collection. Local only; see content/demo.ts.
  const taps = useRef({ n: 0, at: 0 });
  function onInactiveTap() {
    // A name with a password that is too short: the reason START does nothing.
    if (name.trim() && password.length < MIN_PASSWORD) {
      setTooShort(true);
      window.clearTimeout(tooShortTimer.current);
      tooShortTimer.current = window.setTimeout(() => setTooShort(false), SHORT_NOTE_MS);
    }
    const now = Date.now();
    taps.current = { n: now - taps.current.at <= DEMO_TAP_GAP_MS ? taps.current.n + 1 : 1, at: now };
    if (taps.current.n < DEMO_TAPS) return;
    taps.current = { n: 0, at: 0 };
    g.loadDemo({ name: name.trim() || DEMO_NAME, currentSceneId: lastChoiceId(), answers: answersFor(DEMO_TYPE), typeCode: DEMO_TYPE, collected: demoCollection() });
    markEntered();
    router.push("/result");
  }

  async function onStart(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    const trimmed = name.trim();
    // With the account comes its card, if it has made one (on this device or another).
    const signIn = async () => {
      const result = await login(trimmed, password);
      return { result, mine: result.status === "ok" ? await fetchMyCard(result.account.token) : null };
    };
    const [{ result, mine }] = await Promise.all([signIn(), preloadGame()]);
    if (result.status === "error") {
      setBusy(false);
      setError("Couldn't reach the server. Please try again.");
      console.warn("[login]", result.message);
      return;
    }
    if (result.status === "ok") {
      const a = result.account;
      g.setAccount({ name: a.name, accountId: a.account_id, token: a.token });
      g.start({ currentSceneId: a.current_scene_id, answers: a.answers ?? {} });
      // The server's card is the published one: at login it replaces what this device has.
      if (mine) adoptServerCard(mine);
    } else {
      // No server configured: play locally.
      g.setAccount({ name: trimmed, accountId: null, token: null });
      g.start();
    }
    markEntered();
    router.push("/play");
  }

  return (
    <Stage background={START.background}>
      <form onSubmit={onStart} className="absolute inset-0">
        <At {...START.logo}>
          <Image src="/ui/logo.png" alt="HCI — What's your researcher type?" width={710} height={182} className="pixel h-full w-full" priority />
        </At>
        <At {...START.hero}>
          <Image src="/start-hero.png" alt="" width={642} height={702} className="pixel h-full w-full" priority />
        </At>

        <Field box={START.namePill} asset="name_pill">
          <input
            value={name}
            onChange={(e) => {
              const typed = e.target.value;
              const cleaned = cleanName(typed);
              setRejected(typed.replace(NOT_NAME, "") !== typed);
              setName(cleaned);
            }}
            placeholder="enter your name"
            maxLength={MAX_LENGTH}
            inputMode="text"
            lang="en"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            enterKeyHint="next"
            aria-label="Your name"
            className={inputClass}
          />
        </Field>
        <Field box={START.passwordPill} asset="password_pill">
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value.slice(0, MAX_LENGTH));
              setTooShort(false);
            }}
            placeholder="Password"
            minLength={MIN_PASSWORD}
            maxLength={MAX_LENGTH}
            autoComplete="current-password"
            enterKeyHint="go"
            aria-label="Your password"
            className={inputClass}
          />
        </Field>

        {tooShort && !error && (
          <At x={26} y={752} w={350} role="status" className="font-jersey25 text-center text-[16px] leading-[1.3] text-[#c2416b]">
            Password must be at least {MIN_PASSWORD} characters.
          </At>
        )}
        {rejected && !tooShort && !error && (
          <At x={26} y={752} w={350} role="status" className="font-jersey25 text-center text-[16px] leading-[1.3] text-[#c2416b]">
            Please type your name in English.
          </At>
        )}
        {error && (
          <At x={26} y={752} w={350} className="font-jersey25 text-center text-[16px] leading-[1.3] text-[#c2416b]">
            {error}
          </At>
        )}
        {!isSupabaseConfigured && !rejected && !tooShort && (
          <At x={26} y={752} w={350} className="font-jersey25 text-ink/45 text-center text-[14px] leading-[1.3]">
            offline mode: progress is kept on this device only
          </At>
        )}

        {/* Not `disabled` when inactive: it still has to count taps for the test shortcut. */}
        <button
          type="submit"
          aria-disabled={!ready}
          onClick={ready || busy ? undefined : onInactiveTap}
          className={`font-silk absolute text-[32px] leading-none transition-opacity ${ready ? "cursor-pointer" : "cursor-default opacity-40"}`}
          style={{ left: START.start.x - 10, top: START.start.y - 5, padding: 10, color: START.start.color }}
        >
          {busy ? "..." : "START"}
        </button>
      </form>
    </Stage>
  );
}

const inputClass =
  "font-silk h-full w-full bg-transparent px-5 text-center text-[16px] leading-[1.5] tracking-[-0.2px] text-[#545454] outline-none placeholder:text-[#545454]";

function Field({ box, asset, children }: { box: { x: number; y: number; w: number; h: number }; asset: string; children: React.ReactNode }) {
  return (
    <At {...box}>
      <Image src={`/ui/${asset}.png`} alt="" width={424} height={98} className="pixel h-full w-full" />
      <div className="absolute inset-0">{children}</div>
    </At>
  );
}
