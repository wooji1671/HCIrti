"use client";

/**
 * Persistence layer between the local game store and Supabase.
 * Every function is a no-op when Supabase is not configured, so the game is
 * fully playable offline / in development.
 */
import { ensureAnonymousUser, getSupabase } from "@/lib/supabase/client";
import type { TypeStatRow } from "@/lib/supabase/database.types";
import type { Answers } from "@/lib/scoring";
import { computeResult } from "@/lib/scoring";

export async function upsertProfile(displayName: string): Promise<void> {
  const supabase = getSupabase();
  const userId = await ensureAnonymousUser();
  if (!supabase || !userId) return;
  await supabase.from("profiles").upsert({ id: userId, display_name: displayName });
}

export async function saveProgress(args: {
  sessionId: string | null;
  currentSceneId: string;
  answers: Answers;
  locale: string;
}): Promise<string | null> {
  const supabase = getSupabase();
  const userId = await ensureAnonymousUser();
  if (!supabase || !userId) return args.sessionId;

  const row = {
    user_id: userId,
    current_scene_id: args.currentSceneId,
    answers: { ...args.answers },
    locale: args.locale,
    status: "in_progress" as const,
  };
  const query = args.sessionId
    ? supabase.from("game_sessions").update(row).eq("id", args.sessionId).select("id").single()
    : supabase.from("game_sessions").insert(row).select("id").single();
  const { data, error } = await query;
  if (error) {
    console.warn("[supabase] saveProgress failed", error.message);
    return args.sessionId;
  }
  return (data as { id: string }).id;
}

export async function saveResult(args: {
  sessionId: string | null;
  answers: Answers;
  selfTraits?: string[];
  collabTraits?: string[];
  cardMessage?: string;
}): Promise<void> {
  const supabase = getSupabase();
  const userId = await ensureAnonymousUser();
  if (!supabase || !userId) return;

  let sessionId = args.sessionId;
  if (!sessionId) {
    const { data } = await supabase
      .from("game_sessions")
      .insert({ user_id: userId, answers: { ...args.answers }, status: "completed" })
      .select("id")
      .single();
    sessionId = (data as { id: string } | null)?.id ?? null;
  } else {
    await supabase
      .from("game_sessions")
      .update({ status: "completed", completed_at: new Date().toISOString(), answers: { ...args.answers } })
      .eq("id", sessionId);
  }
  if (!sessionId) return;

  const result = computeResult(args.answers);
  const { error } = await supabase.from("results").upsert(
    {
      user_id: userId,
      session_id: sessionId,
      type_code: result.code,
      pole_counts: result.counts,
      self_traits: args.selfTraits ?? [],
      collab_traits: args.collabTraits ?? [],
      card_message: args.cardMessage ?? null,
    },
    { onConflict: "session_id" },
  );
  if (error) console.warn("[supabase] saveResult failed", error.message);
}

export async function fetchTypeStats(): Promise<TypeStatRow[] | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("get_type_stats");
  if (error) {
    console.warn("[supabase] get_type_stats failed", error.message);
    return null;
  }
  return data as TypeStatRow[];
}
