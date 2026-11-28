"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { At, Band, Stage } from "@/components/Stage";
import { START } from "@/content/layout";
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
    <Stage background="#2a2238" fill>
      <form onSubmit={onStart} className="absolute inset-0">
        {/* image 55 with the 2.5px layer blur from the design */}
        <div
          className="absolute inset-[-6px]"
          style={{
            backgroundImage: "url(/scenes/start_room.png)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "blur(2.5px)",
          }}
        />
        {/* Phones fill the screen (Stage fill): the blurred room covers it and the
            rest stays centred, shrunk a little on short screens. */}
        <Band mode="fit" region={[96, 830]} minTop={16} bottomGap={16}>
          <At {...START.logo}>
            <Image
              src="/ui/logo.png"
              alt="HCI — What's your researcher type?"
              width={710}
              height={182}
              className="pixel h-full w-full"
              priority
            />
          </At>
          <At {...START.hero}>
            <Image
              src="/start-hero.png"
              alt=""
              width={642}
              height={702}
              className="pixel h-full w-full"
              priority
            />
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
            <At
              x={26}
              y={752}
              w={350}
              className="font-jersey25 text-center text-[16px] leading-[1.3] text-[#ffb4b4]"
            >
              {error}
            </At>
          )}
          {!isSupabaseConfigured && (
            <At
              x={26}
              y={752}
              w={350}
              className="font-jersey25 text-center text-[14px] leading-[1.3] text-white/60"
            >
              offline mode: progress is kept on this device only
            </At>
          )}

          {/* Test switch: which scene art the story uses (Figma 시나리오 vs 시나리오_시안2). */}
          <div
            role="radiogroup"
            aria-label="Background version"
            className="font-silk absolute flex items-center gap-2 text-[14px] leading-none text-white"
            style={{ left: 0, width: 402, top: 96, justifyContent: "center" }}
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
                  style={{
                    background: on ? "#ffffff" : "transparent",
                    color: on ? "#2a2238" : "#ffffff",
                  }}
                >
                  {VARIANT_LABEL[v]}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={!ready}
            className="font-silk absolute cursor-pointer text-[32px] leading-none text-white transition-opacity disabled:cursor-default disabled:opacity-40"
            style={{ left: START.start.x - 10, top: START.start.y - 10, padding: 10 }}
          >
            {busy ? "..." : "START"}
          </button>
        </Band>
      </form>
    </Stage>
  );
}

const inputClass =
  "font-silk h-full w-full bg-transparent px-5 text-center text-[16px] leading-[1.5] tracking-[-0.2px] text-[#545454] outline-none placeholder:text-[#545454]";

function Field({
  box,
  asset,
  children,
}: {
  box: { x: number; y: number; w: number; h: number };
  asset: string;
  children: React.ReactNode;
}) {
  return (
    <At {...box}>
      <Image
        src={`/ui/${asset}.png`}
        alt=""
        width={424}
        height={98}
        className="pixel h-full w-full"
      />
      <div className="absolute inset-0">{children}</div>
    </At>
  );
}
