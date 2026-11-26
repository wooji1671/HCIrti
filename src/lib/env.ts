/**
 * Public runtime configuration. Everything here is safe to ship to the browser.
 * The server (Supabase) is optional during development: when the URL/key are
 * missing the game runs fully client-side with localStorage only.
 *
 * Supabase renamed the browser key from "anon key" to "publishable key"
 * (sb_publishable_...). Either env var name works.
 */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    "",
  // On Vercel, fall back to the deployment's own URL so QR codes on cards work
  // on previews without extra configuration.
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : undefined) ??
    "http://localhost:3000",
} as const;

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);
