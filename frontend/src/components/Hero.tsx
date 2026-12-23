import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingCart } from 'lucide-react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { LUXURY_EASE } from './MotionPrimitives';

const HERO_IMAGE = '/images/hero-landing.jpg';

const HERO_WORDS: Array<{ text: string; gold?: boolean }> = [
  { text: 'Furniture' },
  { text: 'That' },
  { text: 'Makes' },
  { text: 'Your' },
  { text: 'House', gold: true },
  { text: 'a', gold: true },
  { text: 'Home', gold: true },
];

export function Hero() {
  const prefersReducedMotion = useReducedMotion();

  const { scrollY } = useScroll();
  const backdropY = useTransform(scrollY, [0, 750], [0, 140]);
  const contentY = useTransform(scrollY, [0, 600], [0, 50]);
  const contentOpacity = useTransform(scrollY, [0, 520], [1, 0.35]);

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-[#EAE0D2] pt-24 pb-16">
      {/* Parallax & slow cinematic Ken Burns zoom backdrop — completely plain, unshaded photo */}
      <motion.div
        style={prefersReducedMotion ? undefined : { y: backdropY }}
        className="absolute inset-0 -top-10 -bottom-16 will-change-transform"
        aria-hidden="true"
      >
        <motion.img
          src={HERO_IMAGE}
          alt="MSP FURNITURES warm sunlit living room with cane and teakwood armchairs and organic wooden table"
          initial={prefersReducedMotion ? { opacity: 1 } : { scale: 1.0 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { scale: 1.09 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.2 }
              : {
                  duration: 14,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeInOut',
                }
          }
          className="w-full h-full object-cover object-right sm:object-center"
        />
      </motion.div>

      {/* Foreground Content */}
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : { y: contentY, opacity: contentOpacity }
        }
        className="relative z-10 editorial-container w-full"
      >
        <div className="max-w-xl">
          {/* Word-by-word animated headline */}
          <motion.h1
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: prefersReducedMotion ? 0 : 0.065,
                },
              },
            }}
            className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-[#1C1410] leading-[1.08] tracking-[-0.015em] text-balance [text-shadow:0_1px_14px_rgba(250,244,234,0.65)]"
          >
            {HERO_WORDS.map((word, idx) => (
              <Fragment key={`${word.text}-${idx}`}>
                <span className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    variants={{
                      hidden: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 28 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.55, ease: LUXURY_EASE },
                      },
                    }}
                    className={
                      word.gold
                        ? 'inline-block italic font-semibold text-[#7D3F1C]'
                        : 'inline-block font-semibold text-[#1C1410]'
                    }
                  >
                    {word.text}
                  </motion.span>
                </span>
                {idx < HERO_WORDS.length - 1 ? ' ' : ''}
              </Fragment>
            ))}
          </motion.h1>

          {/* Smooth fade-in subtitle */}
          <motion.p
            initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: prefersReducedMotion ? 0 : 0.42, ease: LUXURY_EASE }}
            className="mt-5 font-sans text-[15px] sm:text-base lg:text-[1.0625rem] text-[#2D2119] leading-[1.65] max-w-md font-medium tracking-[0.005em] [text-shadow:0_1px_12px_rgba(250,244,234,0.75)]"
          >
            Discover timeless wooden furniture crafted with passion, designed for comfort and built
            to last.
          </motion.p>

          {/* Upward-sliding CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: prefersReducedMotion ? 0 : 0.58, ease: LUXURY_EASE }}
            className="mt-8 flex flex-wrap items-center gap-3.5"
          >
            <motion.div whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                to="/collections"
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#3B2213] hover:bg-[#27150B] text-[#FAF5EE] font-semibold text-sm tracking-wide transition-colors duration-200 shadow-elevated"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4 text-[#E7BA72]" />
              </Link>
            </motion.div>

            <motion.div whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-white/85 hover:bg-white text-[#24160E] border border-[#5B3826]/25 backdrop-blur-md font-semibold text-sm tracking-wide transition-all duration-200 shadow-sm"
              >
                <ShoppingCart className="w-4 h-4 text-[#5B3826]" />
                <span>Shop Now</span>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
