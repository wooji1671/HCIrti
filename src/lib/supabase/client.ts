"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";

let client: SupabaseClient | null = null;

/**
 * Browser Supabase client, or null when the server is not configured.
 * Row shapes live in ./database.types.ts; swap in generated types with
 * `pnpm db:types` once a project is linked.
 */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
  }
  return client;
}

/**
 * Make sure the visitor has an (anonymous) auth user so their progress and
 * result can be saved. Returns the user id, or null without a server.
 */
export async function ensureAnonymousUser(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) return data.session.user.id;
  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error) {
    console.warn("[supabase] anonymous sign-in failed", error.message);
    return null;
  }
  return anon.user?.id ?? null;
}
