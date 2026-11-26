/** Row shapes returned by the RPCs in supabase/migrations. */
export interface LoginRow {
  account_id: string;
  token: string;
  name: string;
  current_scene_id: string | null;
  answers: Record<string, string>;
  is_new: boolean;
}

export interface TypeStatRow {
  type_code: string;
  player_count: number;
  share: number;
}
