"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EMPTY_CARD, type CardSettings, type CollectedCard } from "@/content/card";
import { FIRST_SCREEN_ID } from "@/content/story";
import { DEFAULT_SCENE_VARIANT, type SceneVariant } from "@/content/variants";

/** sceneId/questionId -> choiceId */
export type Answers = Readonly<Record<string, string>>;

interface GameState {
  /** Display name typed on the account screen. */
  name: string;
  /** Server account, once login() succeeded (null while offline). */
  accountId: string | null;
  /** Bearer token for the account's RPCs. */
  token: string | null;
  /** Id of the screen in SCENARIO the player is on. */
  currentSceneId: string;
  answers: Answers;
  /** Final type code once the loading screen computed it. */
  typeCode: string | null;
  startedAt: number | null;
  /** Shareable-card settings (frame 16), kept per device until the card is made. */
  card: CardSettings;
  /** Link the card's QR code opens, set when "create my card" is pressed. */
  cardLink: string | null;
  /** Cards collected by scanning other players' QR codes, newest first (this device; merged with the server's copy). */
  collected: CollectedCard[];
  /** Which scene art the play screens use (test of the 시안2 backgrounds); a device setting. */
  sceneVariant: SceneVariant;

  setAccount: (a: { name: string; accountId: string | null; token: string | null }) => void;
  /** Start (or resume) a play-through. */
  start: (resume?: { currentSceneId: string | null; answers: Answers }) => void;
  goTo: (sceneId: string) => void;
  answer: (questionId: string, choiceId: string) => void;
  setResult: (typeCode: string | null) => void;
  setCard: (patch: Partial<CardSettings>) => void;
  setCardLink: (link: string | null) => void;
  /** Add or refresh collected cards (by key), keeping newest first. */
  addCollected: (cards: CollectedCard[]) => void;
  setSceneVariant: (v: SceneVariant) => void;
  /** Test shortcut (content/demo.ts): a finished game on this device only, with a ready-made collection. */
  loadDemo: (demo: { name: string; currentSceneId: string; answers: Answers; typeCode: string; collected: CollectedCard[] }) => void;
  signOut: () => void;
}

const initial = {
  name: "",
  accountId: null,
  token: null,
  currentSceneId: FIRST_SCREEN_ID,
  answers: {},
  typeCode: null,
  startedAt: null,
  card: EMPTY_CARD,
  cardLink: null,
  collected: [],
};

export const useGame = create<GameState>()(
  persist(
    (set) => ({
      ...initial,
      sceneVariant: DEFAULT_SCENE_VARIANT,
      // A different account on this device starts with its own card and collection.
      setAccount: ({ name, accountId, token }) =>
        set((s) =>
          s.accountId === accountId && s.name === name
            ? { name, accountId, token }
            : { name, accountId, token, card: EMPTY_CARD, cardLink: null, collected: [] },
        ),
      start: (resume) =>
        set({
          currentSceneId: resume?.currentSceneId ?? FIRST_SCREEN_ID,
          answers: resume?.answers ?? {},
          typeCode: null,
          startedAt: Date.now(),
        }),
      goTo: (currentSceneId) => set({ currentSceneId }),
      answer: (questionId, choiceId) =>
        set((s) => ({ answers: { ...s.answers, [questionId]: choiceId } })),
      setResult: (typeCode) => set({ typeCode }),
      setCard: (patch) => set((s) => ({ card: { ...s.card, ...patch } })),
      setCardLink: (cardLink) => set({ cardLink }),
      addCollected: (cards) =>
        set((s) => {
          const byKey = new Map(s.collected.map((c) => [c.key, c]));
          for (const c of cards) byKey.set(c.key, { ...c, at: Math.max(c.at, byKey.get(c.key)?.at ?? 0) });
          return { collected: [...byKey.values()].sort((a, b) => b.at - a.at) };
        }),
      setSceneVariant: (sceneVariant) => set({ sceneVariant }),
      // No account and no token: nothing of the test player reaches the server.
      loadDemo: (demo) => set({ ...demo, accountId: null, token: null, startedAt: Date.now(), card: EMPTY_CARD, cardLink: null }),
      // The scene variant is a device setting, kept across accounts.
      signOut: () => set({ ...initial }),
    }),
    {
      name: "hcirti.game.v4",
      // Cards saved before a field existed (e.g. affiliation) get its empty default.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameState>;
        return { ...current, ...p, card: { ...EMPTY_CARD, ...(p.card ?? {}) } };
      },
    },
  ),
);

const noSubscribe = () => () => {};
/**
 * False during server rendering and React's hydrating render, true after.
 * The persisted store only reflects localStorage after that first render,
 * so route guards must wait for it or a reload of /play would bounce to /.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}
