import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';

export function NotFound() {
  return (
    <>
      <SeoHead title="Page Not Found" />
      <section className="section-padding bg-cream min-h-[65vh] flex items-center">
        <div className="editorial-container">
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-beige p-10 sm:p-14 text-center shadow-card">
            <div className="w-14 h-14 rounded-full bg-cream border border-beige flex items-center justify-center mx-auto mb-5 text-gold-dark">
              <Compass className="w-7 h-7" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
              404 — Page Not Found
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate mb-3">
              We Couldn't Find That Page
            </h1>
            <p className="text-sm text-chocolate/75 leading-relaxed mb-8">
              The page you requested may have moved or the address may be incorrect. Return to our
              showroom home or explore our furniture collections.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Home</span>
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-walnut/30 hover:bg-cream text-chocolate text-sm font-medium transition-colors"
              >
                <span>Browse Shop</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
