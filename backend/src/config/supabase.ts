import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ENV } from './env.js';

export const supabasePublic: SupabaseClient | null = ENV.isSupabaseConfigured
  ? createClient(ENV.supabaseUrl, ENV.supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

/**
 * Creates a Supabase client scoped to the authenticated customer's JWT so
 * Postgres Row Level Security (auth.uid()) is enforced on every query.
 */
export function createUserSupabaseClient(accessToken: string): SupabaseClient | null {
  if (!ENV.isSupabaseConfigured) return null;
  return createClient(ENV.supabaseUrl, ENV.supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Optional server-only admin client (only initialized when SUPABASE_SERVICE_ROLE_KEY is set).
 */
export const supabaseAdmin: SupabaseClient | null =
  ENV.supabaseUrl && ENV.supabaseServiceRoleKey
    ? createClient(ENV.supabaseUrl, ENV.supabaseServiceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;
