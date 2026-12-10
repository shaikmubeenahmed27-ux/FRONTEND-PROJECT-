import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, ClipboardList } from 'lucide-react';
import { CustomerAccountLayout } from '../components/CustomerAccountLayout';
import { SeoHead } from '../components/SeoHead';
import { supabase } from '../config/supabase';
import { useAuthStore } from '../store/authStore';
import { CustomEnquiryRecord } from '../types';

export function Enquiries() {
  const user = useAuthStore((s) => s.user);
  const [enquiries, setEnquiries] = useState<CustomEnquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadEnquiries() {
      if (!supabase || !user) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('custom_enquiries')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (!active) return;

        if (error) {
          if (error.message.toLowerCase().includes('custom_enquiries')) {
            setSchemaMissing(true);
          }
          setEnquiries([]);
        } else {
          setEnquiries((data as CustomEnquiryRecord[]) || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEnquiries();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <>
      <SeoHead
        title="Custom Furniture Enquiries"
        description="View your custom furniture commission requests submitted to MSP FURNITURES."
      />

      <CustomerAccountLayout
        title="Custom Furniture Enquiries"
        subtitle="Track bespoke wooden furniture requests you have submitted through your account."
      >
        {loading ? (
          <div className="bg-white rounded-2xl border border-beige p-10 text-center shadow-card space-y-3">
            <div className="w-8 h-8 border-2 border-beige border-t-walnut rounded-full animate-spin mx-auto" />
            <p className="text-sm text-chocolate/70">Loading custom enquiries...</p>
          </div>
        ) : enquiries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-beige p-10 sm:p-14 text-center shadow-card space-y-5">
            <div className="w-14 h-14 rounded-full bg-cream border border-beige flex items-center justify-center mx-auto text-walnut">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-2">
              <h2 className="font-serif text-2xl font-semibold text-chocolate">
                No Custom Enquiries Saved Yet
              </h2>
              <p className="text-sm text-chocolate/70 leading-relaxed">
                Have a custom sofa, takht, wardrobe, or dining set design in mind? Submit your
                measurements and wood preferences on our Custom Furniture page.
              </p>
              {schemaMissing && (
                <p className="text-xs text-walnut bg-cream border border-beige rounded-lg p-3 mt-3">
                  Note: Run <code className="font-mono">backend/supabase/schema.sql</code> in your Supabase
                  SQL Editor to persist custom enquiries under your customer account.
                </p>
              )}
            </div>
            <Link
              to="/custom-furniture"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
            >
              <span>Request Custom Furniture</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {enquiries.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-beige p-6 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-beige">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-gold-dark font-semibold">
                      {item.furniture_type}
                    </p>
                    <h2 className="font-serif text-xl font-semibold text-chocolate">
                      {item.wood_type} · {item.dimensions}
                    </h2>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-chocolate/65">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(item.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-cream border border-beige text-xs font-semibold text-walnut">
                      {item.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-chocolate/80">
                  <p>
                    <span className="font-semibold text-chocolate">Finish:</span>{' '}
                    {item.color_finish}
                  </p>
                  <p>
                    <span className="font-semibold text-chocolate">Budget Range:</span>{' '}
                    {item.budget}
                  </p>
                </div>

                <p className="text-sm text-chocolate/80 leading-relaxed bg-cream/60 rounded-lg p-3.5 border border-beige/70">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        )}
      </CustomerAccountLayout>
    </>
  );
}
