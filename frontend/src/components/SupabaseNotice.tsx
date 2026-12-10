import { AlertTriangle } from 'lucide-react';
import { SUPABASE_CONFIG } from '../config/supabase';

export function SupabaseNotice() {
  if (SUPABASE_CONFIG.isConfigured) return null;

  return (
    <div className="rounded-xl border border-gold/60 bg-cream p-4 sm:p-5 text-left space-y-2.5">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="font-serif text-base font-semibold text-chocolate">
            Supabase Authentication Configuration Required
          </h3>
          <p className="text-xs text-chocolate/80 leading-relaxed">
            Real customer authentication requires your Supabase project credentials. Create a{' '}
            <code className="px-1.5 py-0.5 rounded bg-white border border-beige text-[11px]">
              frontend/.env
            </code>{' '}
            file with:
          </p>
        </div>
      </div>

      <pre className="bg-chocolate text-cream rounded-lg p-3 text-[11px] overflow-x-auto leading-relaxed">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key`}
      </pre>

      <ul className="text-[11px] text-chocolate/75 space-y-1 list-disc list-inside">
        <li>
          Enable <strong>Email</strong> provider (and optionally <strong>Google</strong>) in{' '}
          <strong>Supabase Dashboard → Authentication → Providers</strong>.
        </li>
        <li>
          Add <code className="px-1 bg-white rounded">/shop</code> and{' '}
          <code className="px-1 bg-white rounded">/reset-password</code> under{' '}
          <strong>Authentication → URL Configuration</strong>.
        </li>
        <li>
          Run <code className="px-1 bg-white rounded">backend/supabase/schema.sql</code> in the SQL Editor
          to enable customer <code className="px-1 bg-white rounded">profiles</code>,{' '}
          <code className="px-1 bg-white rounded">orders</code>, and{' '}
          <code className="px-1 bg-white rounded">custom_enquiries</code> with Row Level Security.
        </li>
      </ul>
    </div>
  );
}
