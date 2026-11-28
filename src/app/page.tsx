"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { At, Stage } from "@/components/Stage";
import { DEMO_NAME, DEMO_TAPS, DEMO_TAP_GAP_MS, DEMO_TYPE, answersFor, demoCollection } from "@/content/demo";
import { START } from "@/content/layout";
import { lastChoiceId } from "@/content/story";
import { SCENE_VARIANTS, VARIANT_LABEL, parseVariant } from "@/content/variants";
import { isSupabaseConfigured } from "@/lib/env";
import { preloadGame } from "@/lib/preload";
import { login } from "@/lib/sync";
import { useGame } from "@/store/game";

const MIN_PASSWORD = 4;

/**
 * Figma frame "0": blurred lab, logo, hero, name + password, START.
 * Name + password is the player's account: the same pair resumes the same
 * progress on any device.
 */
export default function StartPage() {
  const router = useRouter();
  const g = useGame();
  const [name, setName] = useState(g.name);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = name.trim().length > 0 && password.length >= MIN_PASSWORD && !busy;

  // Fetch every play-screen asset while the player types, so the game never
  // stalls between screens.
  useEffect(() => {
    void preloadGame();
  }, []);

  // Test links: /?bg=1 (original scenes) or /?bg=2 (시안2, simplified scenes).
  const setSceneVariant = g.setSceneVariant;
  useEffect(() => {
    const v = parseVariant(new URLSearchParams(window.location.search).get("bg"));
    if (v) setSceneVariant(v);
  }, [setSceneVariant]);

  // Test shortcut: five quick taps on START while it is inactive (name or
  // password missing) open the result as if the game had been played, with
  // cards already in the collection. Local only; see content/demo.ts.
  const taps = useRef({ n: 0, at: 0 });
  function onInactiveTap() {
    const now = Date.now();
    taps.current = { n: now - taps.current.at <= DEMO_TAP_GAP_MS ? taps.current.n + 1 : 1, at: now };
    if (taps.current.n < DEMO_TAPS) return;
    taps.current = { n: 0, at: 0 };
    g.loadDemo({ name: name.trim() || DEMO_NAME, currentSceneId: lastChoiceId(), answers: answersFor(DEMO_TYPE), typeCode: DEMO_TYPE, collected: demoCollection() });
    router.push("/result");
  }

  async function onStart(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    const trimmed = name.trim();
    const [result] = await Promise.all([login(trimmed, password), preloadGame()]);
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
    } else {
      // No server configured: play locally.
      g.setAccount({ name: trimmed, accountId: null, token: null });
      g.start();
    }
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

        <Field box={START.namePill} asset="name_pill">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="enter your name"
            maxLength={40}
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
            onChange={(e) => setPassword(e.target.value)}
            placeholder="your Password"
            minLength={MIN_PASSWORD}
            maxLength={64}
            autoComplete="current-password"
            enterKeyHint="go"
            aria-label="Your password"
            className={inputClass}
          />
        </Field>

        {error && (
          <At x={26} y={752} w={350} className="font-jersey25 text-center text-[16px] leading-[1.3] text-[#ffb4b4]">
            {error}
          </At>
        )}
        {!isSupabaseConfigured && (
          <At x={26} y={752} w={350} className="font-jersey25 text-center text-[14px] leading-[1.3] text-white/60">
            offline mode: progress is kept on this device only
          </At>
        )}

        {/* Test switch: which scene art the story uses (Figma 시나리오 vs 시나리오_시안2). */}
        <div
          role="radiogroup"
          aria-label="Background version"
          className="font-silk absolute flex items-center gap-2 text-[14px] leading-none text-white"
          style={{ left: 0, right: 0, top: 96, justifyContent: "center" }}
        >
          <span className="opacity-80">BG</span>
          {SCENE_VARIANTS.map((v) => {
            const on = g.sceneVariant === v;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setSceneVariant(v)}
                className="cursor-pointer border-2 border-white px-2 py-1 transition-colors"
                style={{ background: on ? "#ffffff" : "transparent", color: on ? "#2a2238" : "#ffffff" }}
              >
                {VARIANT_LABEL[v]}
              </button>
            );
          })}
        </div>

        {/* Not `disabled` when inactive: it still has to count taps for the test shortcut. */}
        <button
          type="submit"
          aria-disabled={!ready}
          onClick={ready || busy ? undefined : onInactiveTap}
          className={`font-silk absolute text-[32px] leading-none text-white transition-opacity ${ready ? "cursor-pointer" : "cursor-default opacity-40"}`}
          style={{ left: START.start.x - 10, top: START.start.y - 10, padding: 10 }}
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
