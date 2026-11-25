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

// Writes are serialized so an insert finishes (and yields its id) before the
// next update runs. Each call still resolves independently.
let queue: Promise<unknown> = Promise.resolve();
/** Last session id the server handed back, in case the store has not caught up yet. */
let sessionIdHint: string | null = null;

function serialized<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export async function upsertProfile(displayName: string): Promise<void> {
  const supabase = getSupabase();
  const userId = await ensureAnonymousUser();
  if (!supabase || !userId) return;
  await supabase.from("profiles").upsert({ id: userId, display_name: displayName });
}

type ProgressArgs = {
  sessionId: string | null;
  currentSceneId: string;
  answers: Answers;
  locale: string;
};

// Only the newest progress snapshot matters: when several saves queue up
// (fast tapping on a slow network) the earlier ones are skipped.
let latestProgress: ProgressArgs | null = null;

export function saveProgress(args: ProgressArgs): Promise<string | null> {
  latestProgress = args;
  return serialized(async () => {
    if (latestProgress !== args) return sessionIdHint ?? args.sessionId;
    latestProgress = null;
    return saveProgressNow(args);
  });
}

async function saveProgressNow(args: ProgressArgs): Promise<string | null> {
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
  // The store may hold a session id from before the server knew this user
  // (e.g. localStorage restored on another device); fall back to inserting.
  const sessionId = args.sessionId ?? sessionIdHint;
  if (sessionId) {
    const { data, error } = await supabase
      .from("game_sessions")
      .update(row)
      .eq("id", sessionId)
      .select("id")
      .maybeSingle();
    if (error) console.warn("[supabase] saveProgress update failed", error.message);
    if (data) return (data as { id: string }).id;
  }
  const { data, error } = await supabase.from("game_sessions").insert(row).select("id").single();
  if (error) {
    console.warn("[supabase] saveProgress insert failed", error.message);
    return sessionId;
  }
  sessionIdHint = (data as { id: string }).id;
  return sessionIdHint;
}

export function saveResult(args: {
  sessionId: string | null;
  answers: Answers;
  selfTraits?: string[];
  collabTraits?: string[];
  cardMessage?: string;
}): Promise<void> {
  return serialized(() => saveResultNow(args));
}

async function saveResultNow(args: {
  sessionId: string | null;
  answers: Answers;
  selfTraits?: string[];
  collabTraits?: string[];
  cardMessage?: string;
}): Promise<void> {
  const supabase = getSupabase();
  const userId = await ensureAnonymousUser();
  if (!supabase || !userId) return;

  let sessionId = args.sessionId ?? sessionIdHint;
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
