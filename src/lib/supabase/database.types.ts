/**
 * Hand-written row types for the tables in supabase/migrations.
 * Once a Supabase project is linked, run `pnpm db:types` and parametrize the
 * clients with the generated `Database` type instead.
 */
import type { Pole } from "@/content/axes";

export interface ProfileRow {
  id: string;
  display_name: string;
  email: string | null;
  affiliation: string | null;
  linkedin_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface GameSessionRow {
  id: string;
  user_id: string;
  status: "in_progress" | "completed" | "abandoned";
  current_scene_id: string | null;
  answers: Record<string, string>;
  locale: string;
  started_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface ResultRow {
  id: string;
  user_id: string;
  session_id: string;
  type_code: string;
  pole_counts: Record<Pole, number>;
  self_traits: string[];
  collab_traits: string[];
  card_message: string | null;
  created_at: string;
}

export interface TypeStatRow {
  type_code: string;
  player_count: number;
  share: number;
}
