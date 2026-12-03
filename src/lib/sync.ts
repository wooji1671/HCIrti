"use client";

/**
 * Server persistence. Every function is a safe no-op when Supabase is not
 * configured, so the game stays playable offline / in development.
 */
import { getSupabase } from "@/lib/supabase/client";
import { parseCard, type PublicCard } from "@/content/card";
import { parseStartStats, type StartStats } from "@/content/start";
import type { LoginRow, MyCardRow, TypeStatRow } from "@/lib/supabase/database.types";
import type { Answers } from "@/store/game";

export type LoginResult =
  | { status: "ok"; account: LoginRow }
  | { status: "offline" }
  | { status: "error"; message: string };

/**
 * Name + password is the player's anchor: the same pair resumes the same
 * account from any device; a new pair creates a new account.
 */
export async function login(name: string, password: string): Promise<LoginResult> {
  const supabase = getSupabase();
  if (!supabase) return { status: "offline" };
  const { data, error } = await supabase.rpc("login", { p_name: name, p_password: password });
  if (error) return { status: "error", message: error.message };
  const row = (Array.isArray(data) ? data[0] : data) as LoginRow | undefined;
  if (!row) return { status: "error", message: "login returned no account" };
  return { status: "ok", account: row };
}

// Progress writes are serialized and coalesced: only the newest snapshot is
// sent when several queue up (fast tapping on a slow network).
let queue: Promise<unknown> = Promise.resolve();
let latest: { token: string; scene: string; answers: Answers } | null = null;

export function saveProgress(token: string | null, scene: string, answers: Answers): Promise<void> {
  const supabase = getSupabase();
  if (!supabase || !token) return Promise.resolve();
  const snapshot = { token, scene, answers };
  latest = snapshot;
  const run = queue.then(async () => {
    if (latest !== snapshot) return;
    latest = null;
    const { error } = await supabase.rpc("save_progress", {
      p_token: token,
      p_scene: scene,
      p_answers: { ...answers },
    });
    if (error) console.warn("[supabase] save_progress failed", error.message);
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Store the final type on the account. No-op offline. */
export async function saveResult(token: string | null, typeCode: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase || !token) return;
  const { error } = await supabase.rpc("save_result", { p_token: token, p_type: typeCode });
  if (error) console.warn("[supabase] save_result failed", error.message);
}

/** Type distribution for "CHI 2027 HCIrti Stats". Null when offline or on error. */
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

/**
 * The start screen's two numbers, counted by the server as it is asked:
 * players with a result, and cards in all collections. Null when offline, on
 * error, or on a server without the start_stats migration.
 */
export async function fetchStartStats(): Promise<StartStats | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("get_start_stats");
  if (error) {
    console.warn("[supabase] get_start_stats failed", error.message);
    return null;
  }
  return parseStartStats(Array.isArray(data) ? data[0] : data);
}

/**
 * Publish the player's card; returns its short id (for the QR link), or null
 * when offline, not logged in, or the server lacks the cards migration.
 */
export async function saveCard(token: string | null, card: PublicCard): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase || !token) return null;
  const { data, error } = await supabase.rpc("save_card", { p_token: token, p_card: card });
  if (error) {
    console.warn("[supabase] save_card failed", error.message);
    return null;
  }
  return typeof data === "string" ? data : null;
}

/**
 * The account's own published card and its short id, for a device that did
 * not make it. Null when the account has no card, offline, or when the server
 * lacks the my-card migration (20261203000000_my_card.sql).
 */
export async function fetchMyCard(token: string | null): Promise<{ slug: string; card: PublicCard } | null> {
  const supabase = getSupabase();
  if (!supabase || !token) return null;
  const { data, error } = await supabase.rpc("get_my_card", { p_token: token });
  if (error) {
    console.warn("[supabase] get_my_card failed", error.message);
    return null;
  }
  const row = (Array.isArray(data) ? data[0] : data) as Partial<MyCardRow> | null | undefined;
  const card = parseCard(row?.card);
  return card && typeof row?.card_slug === "string" && row.card_slug ? { slug: row.card_slug, card } : null;
}

/** A published card by its short id (anyone may read it). Null if missing or offline. */
export async function fetchCard(slug: string): Promise<PublicCard | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("get_card", { p_slug: slug });
  if (error) {
    console.warn("[supabase] get_card failed", error.message);
    return null;
  }
  return parseCard(data);
}

/** Add the card with this short id to the player's collection on the server; returns that card. */
export async function collectCard(token: string | null, slug: string): Promise<PublicCard | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  if (!token) return fetchCard(slug);
  const { data, error } = await supabase.rpc("collect_card", { p_token: token, p_slug: slug });
  if (error) {
    console.warn("[supabase] collect_card failed", error.message);
    return fetchCard(slug);
  }
  return parseCard(data);
}

/** The player's collection as stored on the server (empty when offline). */
export async function fetchCollection(token: string | null): Promise<{ slug: string; card: PublicCard; at: number }[]> {
  const supabase = getSupabase();
  if (!supabase || !token) return [];
  const { data, error } = await supabase.rpc("get_collection", { p_token: token });
  if (error || !Array.isArray(data)) {
    if (error) console.warn("[supabase] get_collection failed", error.message);
    return [];
  }
  return (data as { card_slug: string; card: unknown; collected_at: string }[]).flatMap((r) => {
    const card = parseCard(r.card);
    return card ? [{ slug: r.card_slug, card, at: Date.parse(r.collected_at) || 0 }] : [];
  });
}
