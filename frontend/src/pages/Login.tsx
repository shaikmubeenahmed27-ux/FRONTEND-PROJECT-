import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { getRememberSessionPreference } from '../config/supabase';
import { SupabaseNotice } from '../components/SupabaseNotice';
import { SeoHead } from '../components/SeoHead';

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

    showToast({
      title: 'Signed in successfully',
      description: 'Welcome back to MSP FURNITURES.',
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

      <section className="py-12 sm:py-16 lg:py-20 bg-cream min-h-[82vh] flex items-center">
        <div className="editorial-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0 bg-white rounded-3xl border border-beige shadow-elevated overflow-hidden max-w-5xl mx-auto">
            {/* Brand Showcase Side Panel */}
            <div className="lg:col-span-5 relative bg-chocolate text-cream p-8 sm:p-10 flex flex-col justify-between min-h-[260px]">
              <img
                src="/images/cat-dining-set.jpg"
                alt="Handcrafted wooden dining set by MSP FURNITURES"
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-chocolate via-chocolate/80 to-chocolate/45" />

              <div className="relative z-10 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  Customer Showroom Portal
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-white leading-tight">
                  Welcome Back to MSP FURNITURES
                </h1>
                <p className="text-sm text-beige/85 leading-relaxed">
                  Sign in to browse our complete solid timber catalog, save favourites to your
                  wishlist, and collaborate on bespoke furniture designs.
                </p>
              </div>

              <div className="relative z-10 pt-8 space-y-2 text-xs text-beige/80">
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-gold shrink-0" />
                  <span>Encrypted session security via Supabase Auth</span>
                </div>
                <p className="font-serif italic text-gold text-sm">
                  "Crafting Comfort. Creating Beautiful Spaces."
                </p>
              </div>
            </div>

            {/* Login Form Column */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-7 p-7 sm:p-10 lg:p-12 space-y-6"
            >
              <SupabaseNotice />

              {fromLocation && (
                <div className="flex items-start gap-2.5 rounded-lg border border-gold/50 bg-cream px-4 py-3 text-xs text-chocolate">
                  <Info className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                  <span>
                    {fromLocation.pathname === '/checkout' ? (
                      <>
                        Please sign in or create an account to complete <strong>Checkout</strong>.
                        All items in your shopping cart will remain saved.
                      </>
                    ) : (
                      <>
                        Please sign in to access{' '}
                        <strong className="text-walnut">{fromLocation.pathname}</strong>. You will
                        be redirected back immediately after login.
                      </>
                    )}
                  </span>
                </div>
              )}

              {sessionExpiredMessage && (
                <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{sessionExpiredMessage}</span>
                </div>
              )}

              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
                  Customer Login
                </h2>
                <p className="text-sm text-chocolate/70 mt-1">
                  New to MSP FURNITURES?{' '}
                  <Link
                    to="/register"
                    state={{ from: fromLocation }}
                    className="font-medium text-walnut hover:text-chocolate underline"
                  >
                    Create an account
                  </Link>
                </p>
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    {...register('email')}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {errors.email && (
                    <p className="text-xs text-red-700 mt-1">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80"
                    >
                      Password *
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-walnut hover:text-chocolate underline"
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
                      className="w-full pl-4 pr-11 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-chocolate/60 hover:text-chocolate p-1"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-700 mt-1">{errors.password.message}</p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-walnut/40 text-walnut focus:ring-gold"
                    />
                    <span className="text-xs font-medium text-chocolate/80">
                      Remember my session on this device
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-sm font-semibold tracking-wide transition-colors shadow-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Login to Showroom</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider + Optional Google OAuth */}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-beige" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wider">
                  <span className="bg-white px-3 text-chocolate/55">Or continue with</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading}
                className="w-full inline-flex items-center justify-center gap-3 py-3 px-5 rounded-md border border-beige bg-cream/40 hover:bg-beige/60 text-sm font-medium text-chocolate transition-colors disabled:opacity-60"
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
            </motion.div>
          </div>
        </div>
      </section>
    </>
  );
}
