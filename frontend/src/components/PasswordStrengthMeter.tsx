import { Check, Circle } from 'lucide-react';
import { cn } from '../utils/format';

interface PasswordStrengthMeterProps {
  password: string;
}

export function evaluatePasswordStrength(password: string) {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;
  const label =
    score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';

  return { checks, score, label };
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  if (!password) return null;

  const { checks, score, label } = evaluatePasswordStrength(password);

  const barColor =
    score <= 1
      ? 'bg-red-600'
      : score === 2
      ? 'bg-amber-600'
      : score === 3
      ? 'bg-gold-dark'
      : 'bg-[#256D4B]';

  const rules = [
    { ok: checks.minLength, text: 'At least 8 characters' },
    { ok: checks.hasUpper, text: 'One uppercase letter' },
    { ok: checks.hasNumber, text: 'One number' },
    { ok: checks.hasSpecial, text: 'One special character' },
  ];

  return (
    <div className="mt-2.5 space-y-2 rounded-lg bg-cream/70 border border-beige p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-chocolate/70 font-medium">Password Strength</span>
        <span
          className={cn(
            'font-semibold',
            score <= 1 && 'text-red-700',
            score === 2 && 'text-amber-700',
            score === 3 && 'text-walnut',
            score === 4 && 'text-[#256D4B]'
          )}
        >
          {label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className={cn(
              'h-1.5 rounded-full transition-colors duration-300',
              score >= idx ? barColor : 'bg-beige'
            )}
          />
        ))}
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-0.5">
        {rules.map((rule) => (
          <li
            key={rule.text}
            className={cn(
              'flex items-center gap-1.5 text-[11px]',
              rule.ok ? 'text-[#256D4B] font-medium' : 'text-chocolate/60'
            )}
          >
            {rule.ok ? (
              <Check className="w-3 h-3 shrink-0" />
            ) : (
              <Circle className="w-2.5 h-2.5 shrink-0 opacity-60" />
            )}
            <span>{rule.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
