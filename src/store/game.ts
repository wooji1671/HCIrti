"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORY } from "@/content/story";
import type { Answers } from "@/lib/scoring";

export type Locale = "en" | "ko";

interface GameState {
  locale: Locale;
  name: string;
  /** Supabase game_sessions.id once the server has one. */
  sessionId: string | null;
  currentSceneId: string;
  /** For narrative scenes: which line is on screen. */
  lineIndex: number;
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
  nextLine: () => void;
  answer: (sceneId: string, choiceId: string) => void;
  setTraits: (group: "self" | "collab", ids: string[]) => void;
  setCardMessage: (msg: string) => void;
  reset: () => void;
}

const initial = {
  locale: "en" as Locale,
  name: "",
  sessionId: null,
  currentSceneId: STORY[0].id,
  lineIndex: 0,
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
      start: () => set({ currentSceneId: STORY[0].id, lineIndex: 0, startedAt: Date.now() }),
      goTo: (currentSceneId) => set({ currentSceneId, lineIndex: 0 }),
      nextLine: () => set((s) => ({ lineIndex: s.lineIndex + 1 })),
      answer: (sceneId, choiceId) =>
        set((s) => ({ answers: { ...s.answers, [sceneId]: choiceId } })),
      setTraits: (group, ids) =>
        set(group === "self" ? { selfTraits: ids } : { collabTraits: ids }),
      setCardMessage: (cardMessage) => set({ cardMessage }),
      reset: () => set({ ...initial }),
    }),
    { name: "hcirti.game.v1" },
  ),
);
