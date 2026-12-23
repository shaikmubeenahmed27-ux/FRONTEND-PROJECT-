import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { SupabaseNotice } from '../components/SupabaseNotice';
import { SeoHead } from '../components/SeoHead';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Please enter your full name (at least 2 characters)'),
    email: z.string().trim().email('Please enter a valid email address'),
    phone: z
      .string()
      .trim()
      .regex(/^[+]?[\d\s-]{10,15}$/, 'Please enter a valid 10-digit mobile number'),
    house_flat_no: z.string().trim().min(1, 'House / Flat number is required'),
    street_area: z.string().trim().min(3, 'Street / Area is required'),
    landmark: z.string().trim().max(120).optional().or(z.literal('')),
    city: z.string().trim().min(2, 'City is required'),
    state: z.string().trim().min(2, 'State is required'),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Please enter a valid 6-digit PIN code'),
    country: z.string().trim().min(2, 'Country is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter')
      .regex(/\d/, 'Password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, session, signUp } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const fromState = (location.state as { from?: { pathname: string; search?: string } } | null)
    ?.from;
  const redirectTarget = fromState
    ? `${fromState.pathname}${fromState.search || ''}`
    : '/shop';

  useEffect(() => {
    if (user && session && !confirmationEmail) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, session, confirmationEmail, navigate, redirectTarget]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      country: 'India',
    },
  });

  const watchedPassword = watch('password', '');

  const onSubmit = async (data: RegisterFormData) => {
    setSubmitting(true);
    setServerError(null);

    const result = await signUp({
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      password: data.password,
      address: {
        house_flat_no: data.house_flat_no,
        street_area: data.street_area,
        landmark: data.landmark || '',
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        country: data.country,
      },
    });

    setSubmitting(false);

    if (!result.success) {
      setServerError(result.error || 'Registration failed. Please try again.');
      return;
    }

    if (result.needsEmailConfirmation) {
      setConfirmationEmail(data.email);
      showToast({
        title: 'Account created — verification email sent',
        description: 'Please confirm your email address to activate your account.',
        type: 'success',
      });
      return;
    }

    showToast({
      title: 'Welcome to MSP FURNITURES',
      description: 'Your customer account has been created successfully.',
      type: 'success',
    });
    navigate(redirectTarget, { replace: true });
  };

  return (
    <>
      <SeoHead
        title="Create Customer Account"
        description="Register for an MSP FURNITURES customer account to shop solid wood furniture, save wishlists, and track custom furniture enquiries."
      />

      <section className="py-12 sm:py-16 lg:py-20 bg-cream min-h-[82vh] flex items-center">
        <div className="editorial-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0 bg-white rounded-3xl border border-beige shadow-elevated overflow-hidden max-w-5xl mx-auto">
            {/* Editorial Visual Side Panel */}
            <div className="lg:col-span-5 relative bg-chocolate text-cream p-8 sm:p-10 flex flex-col justify-between min-h-[260px]">
              <img
                src="/images/cat-teakwood-sofa.jpg"
                alt="Handcrafted MSP FURNITURES teakwood living collection"
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-chocolate via-chocolate/80 to-chocolate/50" />

              <div className="relative z-10 space-y-3">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-cream/85 hover:text-gold transition-colors mb-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Home</span>
                </Link>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  MSP Member Access
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-white leading-tight">
                  Create Your Customer Account
                </h1>
                <p className="text-sm text-beige/85 leading-relaxed">
                  Join MSP FURNITURES to unlock our full handcrafted showroom catalog, save
                  curated wishlists, manage custom dimensions, and track your enquiries.
                </p>
              </div>

              <div className="relative z-10 pt-8 space-y-3 text-xs text-beige/85">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
                  <span>Protected customer portal backed by Supabase Auth</span>
                </div>
                <p className="font-serif italic text-gold text-sm">
                  "Crafting Comfort. Creating Beautiful Spaces."
                </p>
              </div>
            </div>

            {/* Form Column */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-7 p-7 sm:p-10 lg:p-12 space-y-6"
            >
              <SupabaseNotice />

              {confirmationEmail ? (
                <div className="rounded-2xl border border-[#256D4B]/30 bg-cream p-6 sm:p-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[#256D4B]/10 text-[#256D4B] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-chocolate">
                    Account Created — Check Your Email
                  </h2>
                  <p className="text-sm text-chocolate/80 leading-relaxed">
                    We sent a verification link to <strong>{confirmationEmail}</strong>. Please
                    confirm your email address to sign in and explore the MSP FURNITURES shopping
                    experience.
                  </p>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
                  >
                    <span>Proceed to Login</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
                      Register
                    </h2>
                    <p className="text-sm text-chocolate/70 mt-1">
                      Already have an account?{' '}
                      <Link
                        to="/login"
                        state={{ from: fromState }}
                        className="font-medium text-walnut hover:text-chocolate underline"
                      >
                        Sign in here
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
                        htmlFor="reg-fullName"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="reg-fullName"
                        type="text"
                        autoComplete="name"
                        {...register('fullName')}
                        placeholder="e.g. Aarav Sharma"
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.fullName && (
                        <p className="text-xs text-red-700 mt-1">{errors.fullName.message}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="reg-email"
                          className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                        >
                          Email Address *
                        </label>
                        <input
                          id="reg-email"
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
                        <label
                          htmlFor="reg-phone"
                          className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                        >
                          Mobile Number *
                        </label>
                        <input
                          id="reg-phone"
                          type="tel"
                          autoComplete="tel"
                          {...register('phone')}
                          placeholder="+91 98XXX XXXXX"
                          className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                        />
                        {errors.phone && (
                          <p className="text-xs text-red-700 mt-1">{errors.phone.message}</p>
                        )}
                      </div>
                    </div>

                    {/* Structured Delivery Address Section */}
                    <div className="pt-2 border-t border-beige space-y-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-walnut">
                          Delivery Address
                        </p>
                        <p className="text-[11px] text-chocolate/65">
                          Saved securely to your account so you can select it in one click during
                          checkout.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="reg-house"
                            className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                          >
                            House / Flat Number *
                          </label>
                          <input
                            id="reg-house"
                            type="text"
                            {...register('house_flat_no')}
                            placeholder="e.g. Flat 402, Plot 14"
                            className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                          />
                          {errors.house_flat_no && (
                            <p className="text-xs text-red-700 mt-1">
                              {errors.house_flat_no.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="reg-street"
                            className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                          >
                            Street / Area *
                          </label>
                          <input
                            id="reg-street"
                            type="text"
                            {...register('street_area')}
                            placeholder="e.g. Jubilee Hills Road No. 12"
                            className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                          />
                          {errors.street_area && (
                            <p className="text-xs text-red-700 mt-1">
                              {errors.street_area.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="reg-landmark"
                            className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                          >
                            Landmark (Optional)
                          </label>
                          <input
                            id="reg-landmark"
                            type="text"
                            {...register('landmark')}
                            placeholder="Near Park / Metro Station"
                            className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="reg-city"
                            className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                          >
                            City *
                          </label>
                          <input
                            id="reg-city"
                            type="text"
                            {...register('city')}
                            placeholder="e.g. Hyderabad"
                            className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                          />
                          {errors.city && (
                            <p className="text-xs text-red-700 mt-1">{errors.city.message}</p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor="reg-state"
                            className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                          >
                            State *
                          </label>
                          <input
                            id="reg-state"
                            type="text"
                            {...register('state')}
                            placeholder="e.g. Telangana"
                            className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                          />
                          {errors.state && (
                            <p className="text-xs text-red-700 mt-1">{errors.state.message}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="reg-pincode"
                            className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                          >
                            PIN Code *
                          </label>
                          <input
                            id="reg-pincode"
                            type="text"
                            {...register('pincode')}
                            placeholder="500033"
                            className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                          />
                          {errors.pincode && (
                            <p className="text-xs text-red-700 mt-1">{errors.pincode.message}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="reg-country"
                            className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                          >
                            Country *
                          </label>
                          <input
                            id="reg-country"
                            type="text"
                            {...register('country')}
                            className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                          />
                          {errors.country && (
                            <p className="text-xs text-red-700 mt-1">{errors.country.message}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        Password *
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          {...register('password')}
                          placeholder="Create a strong password"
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
                      <PasswordStrengthMeter password={watchedPassword} />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-confirmPassword"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <input
                          id="reg-confirmPassword"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          {...register('confirmPassword')}
                          placeholder="Re-enter your password"
                          className="w-full pl-4 pr-11 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={
                            showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-chocolate/60 hover:text-chocolate p-1"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {errors.confirmPassword && (
                        <p className="text-xs text-red-700 mt-1">
                          {errors.confirmPassword.message}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-sm font-semibold tracking-wide transition-colors shadow-sm"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Creating Account...</span>
                        </>
                      ) : (
                        <>
                          <span>Create Account</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </div>
        </div>
      </section>
    </>
  );
}
