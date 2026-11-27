"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EMPTY_CARD, type CardSettings } from "@/content/card";
import { FIRST_SCREEN_ID } from "@/content/story";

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

  setAccount: (a: { name: string; accountId: string | null; token: string | null }) => void;
  /** Start (or resume) a play-through. */
  start: (resume?: { currentSceneId: string | null; answers: Answers }) => void;
  goTo: (sceneId: string) => void;
  answer: (questionId: string, choiceId: string) => void;
  setResult: (typeCode: string | null) => void;
  setCard: (patch: Partial<CardSettings>) => void;
  setCardLink: (link: string | null) => void;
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
};

export const useGame = create<GameState>()(
  persist(
    (set) => ({
      ...initial,
      setAccount: ({ name, accountId, token }) => set({ name, accountId, token }),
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
      signOut: () => set({ ...initial }),
    }),
    { name: "hcirti.game.v4" },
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
