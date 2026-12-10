import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Hammer, Layers, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { BUSINESS_CONFIG } from '../config/business';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { SeoHead } from '../components/SeoHead';

export function About() {
  return (
    <>
      <SeoHead
        title="About Us"
        description="Learn about MSP FURNITURES — our woodworking philosophy, commitment to seasoned timber quality, and bespoke furniture solutions."
      />

      {/* Header */}
      <section className="bg-chocolate text-cream py-16 sm:py-24 border-b border-walnut/40">
        <div className="editorial-container">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold mb-3">
              About MSP FURNITURES
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
              Crafting Comfort. Creating Beautiful Spaces.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-beige/85 leading-relaxed">
              {BUSINESS_CONFIG.description}
            </p>
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="section-padding bg-cream">
        <div className="editorial-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="lg:col-span-6 space-y-5"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                Our Story
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                Honest Timber, Thoughtful Living
              </h2>
              <p className="text-base text-chocolate/80 leading-relaxed">
                MSP FURNITURES was built around a clear belief: everyday furniture should feel
                warm, dependable, and deeply personal to the spaces where families gather and
                professionals work.
              </p>
              <p className="text-sm sm:text-base text-chocolate/75 leading-relaxed">
                Rather than treating furniture as disposable decor, we focus on solid wooden
                frames, balanced proportions, and practical comfort—offering both curated showroom
                designs and made-to-order pieces tailored around your home or office layout.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="lg:col-span-6"
            >
              <div className="rounded-2xl overflow-hidden border border-beige shadow-elevated">
                <img
                  src="/images/hero-living-room.jpg"
                  alt="Warm living room styled with MSP FURNITURES teakwood pieces"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Our Craftsmanship */}
      <section className="section-padding bg-white border-y border-beige">
        <div className="editorial-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 lg:order-1">
              <div className="rounded-2xl overflow-hidden border border-beige shadow-elevated">
                <img
                  src="/images/workshop-craftsmanship.jpg"
                  alt="Woodworking studio craftsmanship at MSP FURNITURES"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 lg:order-2 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                Our Craftsmanship
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                Skilled Hands & Traditional Joinery
              </h2>
              <p className="text-base text-chocolate/80 leading-relaxed">
                Great wooden furniture relies on what happens beneath the polish—clean wood grain
                matching, tight structural joinery, careful sanding across curves, and hardware
                installed to operate smoothly day after day.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-cream border border-beige">
                  <Hammer className="w-5 h-5 text-walnut mb-2" />
                  <h3 className="font-serif text-base font-semibold text-chocolate">
                    Solid Joinery
                  </h3>
                  <p className="text-xs text-chocolate/70 mt-1">
                    Reinforced frames built for quiet stability and long-term structural strength.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-cream border border-beige">
                  <Layers className="w-5 h-5 text-walnut mb-2" />
                  <h3 className="font-serif text-base font-semibold text-chocolate">
                    Hand-Rubbed Finishes
                  </h3>
                  <p className="text-xs text-chocolate/70 mt-1">
                    Smooth matte, natural teak, and rich walnut tones that bring out natural grain.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Furniture & Commitment to Quality */}
      <section className="section-padding bg-cream">
        <div className="editorial-container grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl border border-beige p-8 sm:p-10 shadow-card space-y-4">
            <Compass className="w-6 h-6 text-gold-dark" />
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
              Our Furniture
            </h2>
            <p className="text-sm sm:text-base text-chocolate/75 leading-relaxed">
              Our range spans ten essential home and workspace categories: Teakwood Sofas, Takht,
              Teapoys, Divans, Dining Sets, Beds, Wooden Cupboards, Wooden Wardrobes, Tables &
              Chairs, and complementary console and storage pieces.
            </p>
            <Link
              to="/collections"
              className="inline-flex items-center gap-2 text-sm font-medium text-walnut hover:text-chocolate pt-2"
            >
              <span>Explore All Collections</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-beige p-8 sm:p-10 shadow-card space-y-4">
            <ShieldCheck className="w-6 h-6 text-gold-dark" />
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
              Our Commitment to Quality
            </h2>
            <p className="text-sm sm:text-base text-chocolate/75 leading-relaxed">
              We communicate clearly about timber choices, sizing, and pricing—never compromising
              structural integrity for shortcuts. Every piece is inspected for surface finish,
              alignment, and comfort before dispatch.
            </p>
            <ul className="space-y-2 pt-2 text-sm text-chocolate">
              {[
                'Carefully selected wood planks and reliable hardware',
                'Clear distinction between standard catalog pricing and custom quotes',
                'Responsive guidance before and after purchase',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Custom Furniture Solutions CTA */}
      <section className="py-16 sm:py-20 bg-beige/55 border-t border-beige">
        <div className="editorial-container">
          <div className="bg-chocolate text-cream rounded-2xl p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Custom Furniture Solutions
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                Designed Around Your Room & Vision
              </h2>
              <p className="text-sm sm:text-base text-beige/85 leading-relaxed">
                Need a takht sized for a specific alcove, a wardrobe customized to ceiling height,
                or a coordinated dining and sofa suite? Share your measurements or inspiration image
                and let us craft it with care.
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-4">
              <Link
                to="/custom-furniture"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-md bg-gold hover:bg-gold-dark text-chocolate font-semibold text-sm transition-colors"
              >
                <span>Request Custom Quote</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <WhatsAppButton
                message="Hello MSP FURNITURES, I would like to learn more about your custom wooden furniture options."
                label="Chat on WhatsApp"
                variant="outline"
                size="lg"
                className="border-cream/35 bg-white/10 text-cream hover:bg-white/20"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
