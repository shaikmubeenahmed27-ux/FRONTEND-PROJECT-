import { create } from 'zustand';
import { AuthError, Session, User } from '@supabase/supabase-js';
import { apiRequest } from '../config/api';
import {
  setRememberSessionPreference,
  supabase,
  SUPABASE_CONFIG,
} from '../config/supabase';
import { CustomerAddress, CustomerProfile, UserRole } from '../types';
import { useCartStore } from './cartStore';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface SignUpAddressPayload {
  house_flat_no: string;
  street_area: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

interface SignUpPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  address?: SignUpAddressPayload;
}

interface SignInPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface UpdateProfilePayload {
  full_name: string;
  phone: string;
  house_flat_no?: string;
  street_area?: string;
  landmark?: string;
  address: string;
  city: string;
  state?: string;
  pincode: string;
  country?: string;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: CustomerProfile | null;
  savedAddresses: CustomerAddress[];
  addressesLoaded: boolean;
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
  fetchSavedAddresses: (targetUserId?: string, accessToken?: string | null) => Promise<CustomerAddress[]>;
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

function composeAddressString(addr?: {
  house_flat_no?: string;
  street_area?: string;
  landmark?: string;
}): string {
  if (!addr) return '';
  return [addr.house_flat_no, addr.street_area, addr.landmark]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(', ');
}

function buildFallbackProfile(user: User): CustomerProfile {
  return {
    id: user.id,
    full_name: String(user.user_metadata?.full_name || ''),
    email: user.email || '',
    phone: String(user.user_metadata?.phone || ''),
    house_flat_no: String(user.user_metadata?.house_flat_no || ''),
    street_area: String(user.user_metadata?.street_area || ''),
    landmark: String(user.user_metadata?.landmark || ''),
    address: String(user.user_metadata?.address || ''),
    city: String(user.user_metadata?.city || ''),
    state: String(user.user_metadata?.state || ''),
    pincode: String(user.user_metadata?.pincode || ''),
    country: String(user.user_metadata?.country || 'India'),
    role: 'customer',
  };
}

export async function isGoogleOAuthEnabled(): Promise<boolean> {
  if (!SUPABASE_CONFIG.isConfigured || !SUPABASE_CONFIG.url || !SUPABASE_CONFIG.anonKey) {
    return false;
  }
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url.replace(/\/$/, '')}/auth/v1/settings`, {
      headers: {
        apikey: SUPABASE_CONFIG.anonKey,
      },
    });
    if (!res.ok) return true;
    const settings = (await res.json()) as { external?: { google?: boolean } };
    return settings?.external?.google !== false;
  } catch {
    return true;
  }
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
  savedAddresses: [],
  addressesLoaded: false,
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
        savedAddresses: [],
        addressesLoaded: true,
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
          savedAddresses: [],
          addressesLoaded: false,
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
            savedAddresses: [],
            addressesLoaded: false,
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
          await Promise.all([
            get().fetchProfile(userCheck.user),
            get().fetchSavedAddresses(userCheck.user.id, data.session.access_token),
            useCartStore
              .getState()
              .mergeGuestCartWithAccount(userCheck.user.id, data.session.access_token),
          ]);
        }
      } else {
        useCartStore.getState().setAuthContext(null, null);
        set({
          user: null,
          session: null,
          profile: null,
          savedAddresses: [],
          addressesLoaded: false,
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

  signUp: async ({ fullName, email, phone, password, address }) => {
    if (!supabase) {
      return {
        success: false,
        error:
          'Supabase authentication is not configured yet. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    setRememberSessionPreference(true);
    const composedAddress = composeAddressString(address);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          ...(address
            ? {
                house_flat_no: address.house_flat_no,
                street_area: address.street_area,
                landmark: address.landmark || '',
                address: composedAddress,
                city: address.city,
                state: address.state,
                pincode: address.pincode,
                country: address.country || 'India',
              }
            : {}),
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

      // Persist structured delivery address into customer addresses & profile tables
      if (address) {
        const addressPayload = {
          label: 'Home',
          full_name: fullName,
          phone,
          house_flat_no: address.house_flat_no,
          street_area: address.street_area,
          landmark: address.landmark || '',
          address_line: composedAddress,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          country: address.country || 'India',
          is_default: true,
        };

        try {
          await apiRequest(
            '/api/customer/addresses',
            {
              method: 'POST',
              body: JSON.stringify(addressPayload),
            },
            data.session.access_token
          );
        } catch {
          try {
            await supabase.from('addresses').insert({
              user_id: data.user.id,
              ...addressPayload,
            });
          } catch {
            // Non-fatal fallback
          }
        }
      }

      await Promise.all([
        get().fetchProfile(data.user),
        get().fetchSavedAddresses(data.user.id, data.session.access_token),
        useCartStore
          .getState()
          .mergeGuestCartWithAccount(data.user.id, data.session.access_token),
      ]);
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
      await Promise.all([
        get().fetchProfile(data.user),
        get().fetchSavedAddresses(data.user.id, data.session.access_token),
        useCartStore
          .getState()
          .mergeGuestCartWithAccount(data.user.id, data.session.access_token),
      ]);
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

    const googleEnabled = await isGoogleOAuthEnabled();
    if (!googleEnabled) {
      return {
        success: false,
        error:
          'Google sign-in is not yet enabled on your Supabase project. Enable Google in Supabase Dashboard → Authentication → Sign In / Providers → Google (with Google Client ID & Secret), or sign in with your email and password above.',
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
      savedAddresses: [],
      addressesLoaded: false,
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
          house_flat_no: data.house_flat_no || fallback.house_flat_no,
          street_area: data.street_area || fallback.street_area,
          landmark: data.landmark || fallback.landmark,
          address: data.address || fallback.address,
          city: data.city || fallback.city,
          state: data.state || fallback.state,
          pincode: data.pincode || fallback.pincode,
          country: data.country || fallback.country || 'India',
          role: resolvedRole,
          created_at: data.created_at,
          updated_at: data.updated_at,
        },
      });
    } catch {
      set({ profile: fallback, role: 'customer' });
    }
  },

  fetchSavedAddresses: async (targetUserId, accessToken) => {
    const uid = targetUserId ?? get().user?.id;
    const token = accessToken !== undefined ? accessToken : get().session?.access_token;

    if (!uid) {
      set({ savedAddresses: [], addressesLoaded: true });
      return [];
    }

    let list: CustomerAddress[] = [];
    if (token) {
      try {
        const res = await apiRequest<{ addresses: CustomerAddress[] }>(
          '/api/customer/addresses',
          {},
          token
        );
        if (Array.isArray(res.addresses)) {
          list = res.addresses;
        }
      } catch {
        // Fallback to direct Supabase query
      }
    }

    if (list.length === 0 && supabase) {
      try {
        const { data } = await supabase
          .from('addresses')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false });
        if (Array.isArray(data)) {
          list = (data as CustomerAddress[]).sort(
            (a, b) => Number(Boolean(b.is_default)) - Number(Boolean(a.is_default))
          );
        }
      } catch {
        // Non-fatal fallback
      }
    }

    set({ savedAddresses: list, addressesLoaded: true });
    return list;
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
