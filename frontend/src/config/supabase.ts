import { createClient, SupabaseClient, SupportedStorage } from '@supabase/supabase-js';

/**
 * Supabase Client Configuration for MSP FURNITURES.
 *
 * Uses ONLY public client environment variables:
 * - VITE_SUPABASE_URL
 * - VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY)
 *
 * NEVER expose Supabase service_role keys in frontend code.
 */

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

export const SUPABASE_CONFIG: SupabaseConfig = {
  url: supabaseUrl,
  anonKey: supabaseAnonKey,
  isConfigured: Boolean(supabaseUrl && supabaseAnonKey),
};

const REMEMBER_PREF_KEY = 'msp-auth-remember-session';

export function setRememberSessionPreference(remember: boolean): void {
  try {
    window.localStorage.setItem(REMEMBER_PREF_KEY, remember ? 'local' : 'session');
  } catch {
    // Ignore storage access restrictions
  }
}

export function getRememberSessionPreference(): boolean {
  try {
    return window.localStorage.getItem(REMEMBER_PREF_KEY) !== 'session';
  } catch {
    return true;
  }
}

/**
 * Storage adapter supporting both "Remember session" (localStorage)
 * and browser-session-only persistence (sessionStorage).
 */
const adaptiveAuthStorage: SupportedStorage = {
  getItem: (key: string) => {
    try {
      return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    try {
      const useLocal = getRememberSessionPreference();
      if (useLocal) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage access restrictions
    }
  },
  removeItem: (key: string) => {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage access restrictions
    }
  },
};

export const supabase: SupabaseClient | null = SUPABASE_CONFIG.isConfigured
  ? createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: adaptiveAuthStorage,
      },
    })
  : null;

export type DataSourceMode = 'sample-local' | 'supabase';

export function getActiveDataSource(): DataSourceMode {
  return SUPABASE_CONFIG.isConfigured ? 'supabase' : 'sample-local';
}
