import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
} from 'lucide-react';
import { isGoogleOAuthEnabled, useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { getRememberSessionPreference } from '../config/supabase';
import { SupabaseNotice } from '../components/SupabaseNotice';
import { SeoHead } from '../components/SeoHead';
import { Logo } from '../components/Logo';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Please enter your password'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    user,
    session,
    signIn,
    signInWithGoogle,
    sessionExpiredMessage,
    clearSessionExpiredMessage,
  } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(getRememberSessionPreference());
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const fromLocation = (
    location.state as { from?: { pathname: string; search?: string } } | null
  )?.from;
  const redirectTarget = fromLocation
    ? `${fromLocation.pathname}${fromLocation.search || ''}`
    : '/shop';

  useEffect(() => {
    if (user && session) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, session, navigate, redirectTarget]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(location.search);
    const oauthErr = params.get('error_description') || params.get('error');
    if (oauthErr) {
      setServerError(oauthErr);
    }

    void isGoogleOAuthEnabled().then((enabled) => {
      if (active) setGoogleConfigured(enabled);
    });
    return () => {
      active = false;
    };
  }, [location.search]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setSubmitting(true);
    setServerError(null);
    clearSessionExpiredMessage();

    const result = await signIn({
      email: data.email,
      password: data.password,
      rememberMe,
    });

    setSubmitting(false);

    if (!result.success) {
      setServerError(result.error || 'Unable to sign in. Please check your credentials.');
      return;
    }

    const hasSavedAddress =
      useAuthStore.getState().savedAddresses.length > 0 ||
      Boolean(useAuthStore.getState().profile?.pincode);

    showToast({
      title: 'Signed in successfully',
      description: hasSavedAddress
        ? 'Welcome back to MSP FURNITURES — your saved delivery address is ready.'
        : 'Welcome back! Please add a delivery address in My Profile or during checkout.',
      type: 'success',
    });
    navigate(redirectTarget, { replace: true });
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setServerError(null);
    const result = await signInWithGoogle(redirectTarget);
    if (!result.success) {
      setGoogleLoading(false);
      setServerError(result.error || 'Google login could not be started.');
    }
  };

  return (
    <>
      <SeoHead
        title="Customer Login"
        description="Sign in to your MSP FURNITURES customer account to explore collections, customize wooden furniture, and manage orders."
      />

      <section className="min-h-screen bg-[#FAF4EC] flex flex-col justify-between px-4 sm:px-8 py-6 sm:py-8">
        {/* Top Bar directly on #FAF4EC */}
        <div className="editorial-container w-full flex items-center justify-between gap-4">
          <Logo variant="dark" />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#F3E2CD]/60 border border-[#E5D5C1] text-xs font-medium text-[#2E1B10] shadow-card transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#845326]" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Centered Static Login Card */}
        <div className="w-full max-w-[410px] mx-auto my-auto py-8">
          <div className="bg-white rounded-3xl border border-[#E5D5C1] shadow-elevated p-7 sm:p-8 space-y-5">
            <SupabaseNotice />

            {fromLocation && (
              <div className="flex items-start gap-2 rounded-xl border border-[#E7BA72]/50 bg-[#FAF4EC] px-3.5 py-2.5 text-[11px] text-[#2E1B10]">
                <Info className="w-3.5 h-3.5 text-[#8D5B32] shrink-0 mt-0.5" />
                <span>
                  {fromLocation.pathname === '/checkout' ? (
                    <>
                      Please sign in or create an account to complete <strong>Checkout</strong>.
                      All items in your shopping cart will remain saved.
                    </>
                  ) : (
                    <>
                      Please sign in to access{' '}
                      <strong className="text-walnut">{fromLocation.pathname}</strong>. You will be
                      redirected back immediately after login.
                    </>
                  )}
                </span>
              </div>
            )}

            {sessionExpiredMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{sessionExpiredMessage}</span>
              </div>
            )}

            <div>
              <h1 className="font-display text-3xl sm:text-[2rem] font-semibold text-[#2E1B10] leading-tight">
                Customer Login
              </h1>
              <p className="text-xs text-chocolate/70 mt-1">
                New to MSP FURNITURES?{' '}
                <Link
                  to="/register"
                  state={{ from: fromLocation }}
                  className="font-semibold text-[#6E3F1E] hover:text-[#3B2213] underline underline-offset-4"
                >
                  Create an account
                </Link>
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4E2C18]/85 mb-1.5"
                >
                  Email Address *
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D5C1] bg-[#FAF4EC]/40 text-sm text-[#2E1B10] placeholder:text-chocolate/40 focus:outline-none focus:bg-white focus:border-[#7D3F1C] focus:ring-2 focus:ring-[#E3B469]/30 transition-colors"
                />
                {errors.email && (
                  <p className="text-[11px] text-red-700 mt-1">{errors.email.message}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4E2C18]/85"
                  >
                    Password *
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-[11px] font-medium text-[#6E3F1E] hover:text-[#3B2213] underline underline-offset-4"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    {...register('password')}
                    placeholder="Enter your password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#E5D5C1] bg-[#FAF4EC]/40 text-sm text-[#2E1B10] placeholder:text-chocolate/40 focus:outline-none focus:bg-white focus:border-[#7D3F1C] focus:ring-2 focus:ring-[#E3B469]/30 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-chocolate/60 hover:text-chocolate p-1 rounded-lg"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[11px] text-red-700 mt-1">{errors.password.message}</p>
                )}
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-walnut/40 text-walnut focus:ring-gold"
                />
                <span className="text-xs font-medium text-chocolate/75">
                  Remember my session on this device
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#3B2213] hover:bg-[#27150B] disabled:opacity-60 text-[#FAF5EE] text-sm font-semibold tracking-wide transition-colors shadow-soft"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Login to Showroom</span>
                    <ArrowRight className="w-4 h-4 text-[#E7BA72]" />
                  </>
                )}
              </button>
            </form>

            {/* Divider + Google OAuth */}
            <div className="relative py-0.5">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-[#EAE0D1]" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-[0.16em]">
                <span className="bg-white px-2.5 text-chocolate/50">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-full border border-[#E5D5C1] bg-[#FAF4EC]/50 hover:bg-[#F3E2CD]/60 text-xs sm:text-sm font-medium text-[#2E1B10] transition-colors disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            {googleConfigured === false && (
              <p className="text-[10px] text-center text-chocolate/60 leading-snug">
                Google Sign-In requires enabling the Google provider in Supabase. Email sign-in
                above works immediately.
              </p>
            )}
          </div>
        </div>

        {/* Bottom balance spacer */}
        <div aria-hidden="true" className="h-4" />
      </section>
    </>
  );
}
