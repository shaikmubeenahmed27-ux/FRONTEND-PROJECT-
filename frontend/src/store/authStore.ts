import { create } from 'zustand';
import { AuthError, Session, User } from '@supabase/supabase-js';
import {
  setRememberSessionPreference,
  supabase,
  SUPABASE_CONFIG,
} from '../config/supabase';
import { CustomerProfile, UserRole } from '../types';
import { useCartStore } from './cartStore';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface SignUpPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

interface SignInPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface UpdateProfilePayload {
  full_name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: CustomerProfile | null;
  role: UserRole;
  loading: boolean;
  initialized: boolean;
  isConfigured: boolean;
  sessionExpiredMessage: string | null;

  initialize: () => Promise<void>;
  signUp: (payload: SignUpPayload) => Promise<AuthActionResult>;
  signIn: (payload: SignInPayload) => Promise<AuthActionResult>;
  signInWithGoogle: (redirectPath?: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  fetchProfile: (targetUser?: User | null) => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthActionResult>;
  clearSessionExpiredMessage: () => void;
}

let authSubscriptionCleanup: (() => void) | null = null;

function formatAuthError(error: AuthError | Error | unknown): string {
  if (!error) return 'An unexpected authentication error occurred.';
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: string }).message)
      : String(error);

  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email address or password. Please verify your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address from the confirmation link sent to your inbox before signing in.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email address already exists. Please sign in instead.';
  }
  if (lower.includes('provider is not enabled')) {
    return 'Google sign-in is not yet enabled in your Supabase Authentication Providers settings.';
  }
  return message;
}

function buildFallbackProfile(user: User): CustomerProfile {
  return {
    id: user.id,
    full_name: String(user.user_metadata?.full_name || ''),
    email: user.email || '',
    phone: String(user.user_metadata?.phone || ''),
    address: String(user.user_metadata?.address || ''),
    city: String(user.user_metadata?.city || ''),
    pincode: String(user.user_metadata?.pincode || ''),
    role: 'customer',
  };
}

export function getCustomerDisplayName(
  user: User | null,
  profile: CustomerProfile | null
): string {
  const fullName =
    profile?.full_name?.trim() ||
    String(user?.user_metadata?.full_name || '').trim();
  if (fullName) return fullName;
  if (user?.email) return user.email.split('@')[0];
  return 'Customer';
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  role: 'customer',
  loading: true,
  initialized: false,
  isConfigured: SUPABASE_CONFIG.isConfigured,
  sessionExpiredMessage: null,

  initialize: async () => {
    if (!supabase) {
      useCartStore.getState().setAuthContext(null, null);
      set({
        user: null,
        session: null,
        profile: null,
        role: 'customer',
        loading: false,
        initialized: true,
        isConfigured: false,
      });
      return;
    }

    set({ loading: true });

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        useCartStore.getState().setAuthContext(null, null);
        set({
          user: null,
          session: null,
          profile: null,
          role: 'customer',
          loading: false,
          initialized: true,
          sessionExpiredMessage: 'Your previous session expired. Please sign in again.',
        });
      } else if (data.session) {
        const { data: userCheck, error: userError } = await supabase.auth.getUser();
        if (userError || !userCheck.user) {
          await supabase.auth.signOut();
          useCartStore.getState().setAuthContext(null, null);
          set({
            user: null,
            session: null,
            profile: null,
            role: 'customer',
            loading: false,
            initialized: true,
            sessionExpiredMessage: 'Your session is no longer valid. Please sign in again.',
          });
        } else {
          set({
            user: userCheck.user,
            session: data.session,
            loading: false,
            initialized: true,
            sessionExpiredMessage: null,
          });
          await get().fetchProfile(userCheck.user);
          await useCartStore
            .getState()
            .mergeGuestCartWithAccount(userCheck.user.id, data.session.access_token);
        }
      } else {
        useCartStore.getState().setAuthContext(null, null);
        set({
          user: null,
          session: null,
          profile: null,
          role: 'customer',
          loading: false,
          initialized: true,
        });
      }

      if (!authSubscriptionCleanup) {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
          const prevSession = get().session;

          if (event === 'SIGNED_OUT') {
            useCartStore.getState().setAuthContext(null, null);
            set({
              user: null,
              session: null,
              profile: null,
              role: 'customer',
              loading: false,
              sessionExpiredMessage:
                prevSession && !nextSession
                  ? 'You have been signed out or your session ended.'
                  : null,
            });
            return;
          }

          if (nextSession?.user) {
            set({
              user: nextSession.user,
              session: nextSession,
              loading: false,
              initialized: true,
              sessionExpiredMessage: null,
            });
            useCartStore
              .getState()
              .setAuthContext(nextSession.user.id, nextSession.access_token);

            if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
              await get().fetchProfile(nextSession.user);
              if (event === 'SIGNED_IN') {
                await useCartStore
                  .getState()
                  .mergeGuestCartWithAccount(nextSession.user.id, nextSession.access_token);
              }
            }
          }
        });

        authSubscriptionCleanup = () => subscription.unsubscribe();
      }
    } catch {
      set({
        user: null,
        session: null,
        profile: null,
        role: 'customer',
        loading: false,
        initialized: true,
      });
    }
  },

  signUp: async ({ fullName, email, phone, password }) => {
    if (!supabase) {
      return {
        success: false,
        error:
          'Supabase authentication is not configured yet. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    setRememberSessionPreference(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
        },
        emailRedirectTo: `${window.location.origin}/checkout`,
      },
    });

    if (error) {
      return { success: false, error: formatAuthError(error) };
    }

    if (data.session && data.user) {
      set({
        user: data.user,
        session: data.session,
        profile: buildFallbackProfile(data.user),
        role: 'customer',
        sessionExpiredMessage: null,
      });
      await get().fetchProfile(data.user);
      await useCartStore
        .getState()
        .mergeGuestCartWithAccount(data.user.id, data.session.access_token);
      return { success: true, needsEmailConfirmation: false };
    }

    return {
      success: true,
      needsEmailConfirmation: true,
    };
  },

  signIn: async ({ email, password, rememberMe }) => {
    if (!supabase) {
      return {
        success: false,
        error:
          'Supabase authentication is not configured yet. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    setRememberSessionPreference(rememberMe);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error: formatAuthError(error) };
    }

    set({
      user: data.user,
      session: data.session,
      sessionExpiredMessage: null,
    });

    if (data.user && data.session) {
      await get().fetchProfile(data.user);
      await useCartStore
        .getState()
        .mergeGuestCartWithAccount(data.user.id, data.session.access_token);
    }

    return { success: true };
  },

  signInWithGoogle: async (redirectPath) => {
    if (!supabase) {
      return {
        success: false,
        error:
          'Supabase authentication is not configured yet. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    setRememberSessionPreference(true);
    const target = redirectPath && redirectPath.startsWith('/') ? redirectPath : '/shop';
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${target}`,
      },
    });

    if (error) {
      return { success: false, error: formatAuthError(error) };
    }

    return { success: true };
  },

  signOut: async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    useCartStore.getState().setAuthContext(null, null);
    set({
      user: null,
      session: null,
      profile: null,
      role: 'customer',
      sessionExpiredMessage: null,
    });
  },

  requestPasswordReset: async (email) => {
    if (!supabase) {
      return {
        success: false,
        error:
          'Supabase authentication is not configured yet. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      return { success: false, error: formatAuthError(error) };
    }

    return { success: true };
  },

  updatePassword: async (newPassword) => {
    if (!supabase) {
      return {
        success: false,
        error: 'Supabase authentication is not configured yet.',
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return { success: false, error: formatAuthError(error) };
    }

    return { success: true };
  },

  fetchProfile: async (targetUser) => {
    const activeUser = targetUser ?? get().user;
    if (!supabase || !activeUser) {
      set({ profile: null, role: 'customer' });
      return;
    }

    const fallback = buildFallbackProfile(activeUser);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', activeUser.id)
        .maybeSingle();

      if (error || !data) {
        set({ profile: fallback, role: 'customer' });
        return;
      }

      const resolvedRole: UserRole = data.role === 'admin' ? 'admin' : 'customer';

      set({
        role: resolvedRole,
        profile: {
          id: data.id,
          full_name: data.full_name || fallback.full_name,
          email: data.email || fallback.email,
          phone: data.phone || fallback.phone,
          address: data.address || fallback.address,
          city: data.city || fallback.city,
          pincode: data.pincode || fallback.pincode,
          role: resolvedRole,
          created_at: data.created_at,
          updated_at: data.updated_at,
        },
      });
    } catch {
      set({ profile: fallback, role: 'customer' });
    }
  },

  updateProfile: async (payload) => {
    const activeUser = get().user;
    if (!supabase || !activeUser) {
      return { success: false, error: 'You must be signed in to update your profile.' };
    }

    const { data: updatedAuth, error: authError } = await supabase.auth.updateUser({
      data: {
        full_name: payload.full_name,
        phone: payload.phone,
        address: payload.address,
        city: payload.city,
        pincode: payload.pincode,
      },
    });

    if (authError) {
      return { success: false, error: formatAuthError(authError) };
    }

    try {
      const { error: dbError } = await supabase.from('profiles').upsert(
        {
          id: activeUser.id,
          email: activeUser.email || '',
          full_name: payload.full_name,
          phone: payload.phone,
          address: payload.address,
          city: payload.city,
          pincode: payload.pincode,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

      if (dbError && !dbError.message.includes('profiles')) {
        return { success: false, error: dbError.message };
      }
    } catch {
      // Non-fatal if profiles table is not provisioned yet
    }

    const refreshedUser = updatedAuth.user ?? activeUser;
    const currentRole = get().role;
    set({
      user: refreshedUser,
      profile: {
        id: refreshedUser.id,
        email: refreshedUser.email || '',
        role: currentRole,
        ...payload,
        updated_at: new Date().toISOString(),
      },
    });

    return { success: true };
  },

  clearSessionExpiredMessage: () => set({ sessionExpiredMessage: null }),
}));
