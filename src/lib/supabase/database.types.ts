/** Row shapes returned by the RPCs in supabase/migrations. */
export interface LoginRow {
  account_id: string;
  token: string;
  name: string;
  current_scene_id: string | null;
  answers: Record<string, string>;
  is_new: boolean;
}

/** get_my_card: the account's own card (as save_card stored it) and its short id. */
export interface MyCardRow {
  card: unknown;
  card_slug: string;
}

export interface TypeStatRow {
  type_code: string;
  player_count: number;
  share: number;
}
