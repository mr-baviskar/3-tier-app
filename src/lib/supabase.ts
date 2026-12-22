import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

/**
 * True only when both the Supabase URL and anon key are present. When false the
 * app runs in a clearly-labelled demo auth mode (see lib/auth.tsx) so the whole
 * UI is still exercisable without a Supabase project — no silent fake login.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

let client: SupabaseClient | null = null;

/** Lazily-created singleton, or `null` when Supabase is not configured. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    });
  }
  return client;
}
