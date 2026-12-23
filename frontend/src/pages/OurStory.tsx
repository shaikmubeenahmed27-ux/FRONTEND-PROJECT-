import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { BUSINESS_CONFIG } from '../config/business';
import { LUXURY_EASE } from '../components/MotionPrimitives';
import { SeoHead } from '../components/SeoHead';

export function OurStory() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <>
      <SeoHead
        title="Our Story"
        description="A personal note from MSP FURNITURES on crafting bespoke solid hardwood furniture tailored around your home and lifestyle."
      />

      <section className="min-h-[calc(100vh-5rem)] bg-[#FAF4EC] pt-8 sm:pt-14 pb-16 sm:pb-24">
        <div className="editorial-container max-w-6xl">
          {/* Top Editorial Title Row matching luxury showroom aesthetic */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 sm:pb-12"
          >
            <div>
              <p className="text-[10px] sm:text-[11px] font-editorial font-medium uppercase tracking-[0.26em] text-[#7D624E]">
                {BUSINESS_CONFIG.brandName}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-normal tracking-[-0.015em] text-[#2E1B10] leading-[1.06] mt-2">
                Our story.
              </h1>
            </div>

            <p className="font-editorial text-xs sm:text-[13.5px] text-[#5D4433]/85 leading-relaxed md:text-right max-w-xs">
              Furniture made for the way you live.
              <br />
              With your choice of size, wood and finish.
            </p>
          </motion.div>

          {/* Main 2-Column Founder's Note & Studio Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Column: Portrait Frame + Name & Title */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: prefersReducedMotion ? 0 : 0.08, ease: LUXURY_EASE }}
              className="lg:col-span-5 flex flex-col items-center lg:items-start"
            >
              <div className="w-full max-w-[360px]">
                <motion.div
                  whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                  transition={{ duration: 0.35, ease: LUXURY_EASE }}
                  className="rounded-2xl overflow-hidden shadow-elevated border border-[#E6D7C3] bg-[#E8DDCE]"
                >
                  <img
                    src={BUSINESS_CONFIG.founder.portraitImage}
                    alt={`${BUSINESS_CONFIG.founder.name} portrait at ${BUSINESS_CONFIG.brandName}`}
                    className="w-full aspect-[10/11] object-cover object-top"
                  />
                </motion.div>

                <div className="text-center mt-5">
                  <h2 className="font-display text-2xl sm:text-[1.6rem] font-medium tracking-[-0.01em] text-[#2E1B10]">
                    {BUSINESS_CONFIG.founder.name}
                  </h2>
                  <p className="text-xs font-editorial text-[#6B4F3B] mt-1 tracking-wide">
                    {BUSINESS_CONFIG.founder.role}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Personal Editorial Note */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: prefersReducedMotion ? 0 : 0.16, ease: LUXURY_EASE }}
              className="lg:col-span-7 max-w-2xl"
            >
              <h2 className="font-display text-3xl sm:text-[2.2rem] font-normal tracking-[-0.01em] text-[#2E1B10] leading-[1.2] mb-6">
                More Than Furniture, We Create Comfort
              </h2>

              <div className="space-y-4 font-editorial text-[15px] sm:text-[15.5px] font-normal text-[#432E21] leading-[1.82] tracking-[0.005em]">
                <p>
                  Your home deserves furniture that reflects your style, brings comfort to your
                  family, and lasts for years.
                </p>

                <p>
                  At {BUSINESS_CONFIG.brandName}, we believe every piece of furniture has a purpose.
                  From beautifully handcrafted wooden sofas to elegant beds, wardrobes and
                  custom-made furniture, we bring your ideas to life with care and dedication.
                </p>

                <p>
                  Our focus is on quality materials, skilled craftsmanship and designs that perfectly
                  suit your space. Whether you are furnishing a new home or upgrading your
                  interiors, we are here to make the experience simple and enjoyable.
                </p>

                <p>
                  Your satisfaction is our biggest achievement. We take pride in every piece we
                  create and every customer relationship we build.
                </p>

                <p className="font-medium text-[#2E1B10] pt-1">
                  {BUSINESS_CONFIG.brandName} – Crafted with Care, Made for Your Home.
                </p>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4E2C18] hover:bg-[#361D0F] text-[#FAF5EE] text-xs sm:text-sm font-semibold transition-colors shadow-soft"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/custom-furniture"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/80 hover:bg-white border border-[#D4B894] text-[#2E1B10] text-xs sm:text-sm font-medium transition-colors"
                >
                  <span>Custom Furniture</span>
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  );
}
