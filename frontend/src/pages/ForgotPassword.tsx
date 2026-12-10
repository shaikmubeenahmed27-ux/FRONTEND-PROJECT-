import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { SupabaseNotice } from '../components/SupabaseNotice';
import { SeoHead } from '../components/SeoHead';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter the email address associated with your account'),
});

type ForgotFormData = z.infer<typeof forgotSchema>;

export function ForgotPassword() {
  const requestPasswordReset = useAuthStore((s) => s.requestPasswordReset);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormData>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (data: ForgotFormData) => {
    setSubmitting(true);
    setErrorMsg(null);
    const result = await requestPasswordReset(data.email);
    setSubmitting(false);

    if (!result.success) {
      setErrorMsg(result.error || 'Could not send password recovery email.');
      return;
    }

    setSentTo(data.email);
  };

  return (
    <>
      <SeoHead
        title="Forgot Password"
        description="Reset your MSP FURNITURES customer account password via email recovery."
      />

      <section className="py-14 sm:py-20 bg-cream min-h-[75vh] flex items-center">
        <div className="editorial-container">
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-beige p-7 sm:p-10 shadow-elevated space-y-6">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-walnut hover:text-chocolate"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </Link>

            <SupabaseNotice />

            {sentTo ? (
              <div className="rounded-xl border border-[#256D4B]/30 bg-cream p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#256D4B]/10 text-[#256D4B] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h1 className="font-serif text-2xl font-semibold text-chocolate">
                  Recovery Link Sent
                </h1>
                <p className="text-sm text-chocolate/75 leading-relaxed">
                  If an account exists for <strong>{sentTo}</strong>, a password reset link has
                  been sent. Open the link in your email to choose a new password.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-lg bg-cream border border-beige flex items-center justify-center text-walnut">
                    <Mail className="w-5 h-5" />
                  </div>
                  <h1 className="font-serif text-3xl font-semibold text-chocolate">
                    Forgot Password
                  </h1>
                  <p className="text-sm text-chocolate/70 leading-relaxed">
                    Enter your registered email address and we will send you a secure link to
                    reset your password.
                  </p>
                </div>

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
                      htmlFor="forgot-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Email Address *
                    </label>
                    <input
                      id="forgot-email"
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

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-sm font-semibold transition-colors"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending Recovery Email...</span>
                      </>
                    ) : (
                      <span>Send Reset Link</span>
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
