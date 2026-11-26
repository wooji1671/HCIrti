"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { FIRST_SCREEN_ID } from "@/content/story";
import type { Answers } from "@/lib/scoring";

export type Locale = "en" | "ko";

interface GameState {
  locale: Locale;
  name: string;
  /** Supabase game_sessions.id once the server has one. */
  sessionId: string | null;
  /** Id of the screen in SCENARIO the player is on. */
  currentSceneId: string;
  answers: Answers;
  selfTraits: string[];
  collabTraits: string[];
  cardMessage: string;
  startedAt: number | null;

  setLocale: (locale: Locale) => void;
  setName: (name: string) => void;
  setSessionId: (id: string | null) => void;
  start: () => void;
  goTo: (sceneId: string) => void;
  answer: (sceneId: string, choiceId: string) => void;
  setTraits: (group: "self" | "collab", ids: string[]) => void;
  setCardMessage: (msg: string) => void;
  reset: () => void;
}

const initial = {
  locale: "en" as Locale,
  name: "",
  sessionId: null,
  currentSceneId: FIRST_SCREEN_ID,
  answers: {},
  selfTraits: [],
  collabTraits: [],
  cardMessage: "",
  startedAt: null,
};

export const useGame = create<GameState>()(
  persist(
    (set) => ({
      ...initial,
      setLocale: (locale) => set({ locale }),
      setName: (name) => set({ name }),
      setSessionId: (sessionId) => set({ sessionId }),
      start: () =>
        set({ currentSceneId: FIRST_SCREEN_ID, answers: {}, sessionId: null, startedAt: Date.now() }),
      goTo: (currentSceneId) => set({ currentSceneId }),
      answer: (sceneId, choiceId) =>
        set((s) => ({ answers: { ...s.answers, [sceneId]: choiceId } })),
      setTraits: (group, ids) =>
        set(group === "self" ? { selfTraits: ids } : { collabTraits: ids }),
      setCardMessage: (cardMessage) => set({ cardMessage }),
      reset: () => set({ ...initial }),
    }),
    { name: "hcirti.game.v2" },
  ),
);
