import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { SupabaseNotice } from '../components/SupabaseNotice';
import { SeoHead } from '../components/SeoHead';

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter')
      .regex(/\d/, 'Password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetFormData = z.infer<typeof resetSchema>;

export function ResetPassword() {
  const navigate = useNavigate();
  const { user, updatePassword } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
  });

  const watchedPassword = watch('password', '');

  const onSubmit = async (data: ResetFormData) => {
    setSubmitting(true);
    setErrorMsg(null);
    const result = await updatePassword(data.password);
    setSubmitting(false);

    if (!result.success) {
      setErrorMsg(
        result.error ||
          'Unable to update password. Your recovery link may have expired—please request a new one.'
      );
      return;
    }

    setDone(true);
    showToast({
      title: 'Password updated',
      description: 'Your password has been changed successfully.',
      type: 'success',
    });
  };

  return (
    <>
      <SeoHead
        title="Reset Password"
        description="Set a new password for your MSP FURNITURES customer account."
      />

      <section className="py-14 sm:py-20 bg-cream min-h-[75vh] flex items-center">
        <div className="editorial-container">
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-beige p-7 sm:p-10 shadow-elevated space-y-6">
            <SupabaseNotice />

            {done ? (
              <div className="text-center space-y-4 py-4">
                <div className="w-12 h-12 rounded-full bg-[#256D4B]/10 text-[#256D4B] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h1 className="font-serif text-2xl font-semibold text-chocolate">
                  Password Reset Complete
                </h1>
                <p className="text-sm text-chocolate/75 leading-relaxed">
                  Your account password has been updated. You can now continue browsing our
                  handcrafted furniture collections.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/shop', { replace: true })}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
                >
                  <span>Go to Shop</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-lg bg-cream border border-beige flex items-center justify-center text-walnut">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h1 className="font-serif text-3xl font-semibold text-chocolate">
                    Set New Password
                  </h1>
                  <p className="text-sm text-chocolate/70 leading-relaxed">
                    Choose a strong new password for your MSP FURNITURES account.
                  </p>
                </div>

                {!user && (
                  <div className="rounded-lg border border-gold/50 bg-cream px-4 py-3 text-xs text-chocolate/80">
                    Open this page from your Supabase password reset email link so your recovery
                    session is active.{' '}
                    <Link to="/forgot-password" className="font-medium text-walnut underline">
                      Request a new link
                    </Link>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="reset-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      New Password *
                    </label>
                    <div className="relative">
                      <input
                        id="reset-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        {...register('password')}
                        placeholder="Enter new password"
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
                      htmlFor="reset-confirm"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Confirm New Password *
                    </label>
                    <div className="relative">
                      <input
                        id="reset-confirm"
                        type={showConfirm ? 'text' : 'password'}
                        autoComplete="new-password"
                        {...register('confirmPassword')}
                        placeholder="Confirm new password"
                        className="w-full pl-4 pr-11 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((prev) => !prev)}
                        aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-chocolate/60 hover:text-chocolate p-1"
                      >
                        {showConfirm ? (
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
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-sm font-semibold transition-colors"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Updating Password...</span>
                      </>
                    ) : (
                      <span>Update Password</span>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
