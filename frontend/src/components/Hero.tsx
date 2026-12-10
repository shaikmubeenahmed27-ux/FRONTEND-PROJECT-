import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, LogIn, UserPlus } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';

const HERO_IMAGES = [
  '/images/hero-living-room.jpg',
  '/images/cat-teakwood-sofa.jpg',
  '/images/cat-dining-set.jpg',
];

export function Hero() {
  const [imageIndex, setImageIndex] = useState(0);
  const { user, session } = useAuthStore();
  const isAuthenticated = Boolean(user && session);

  useEffect(() => {
    const interval = setInterval(() => {
      setImageIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 6500);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-[82vh] sm:min-h-[86vh] flex items-center overflow-hidden bg-chocolate">
      {/* Subtle crossfade background photography */}
      <AnimatePresence mode="sync">
        <motion.img
          key={HERO_IMAGES[imageIndex]}
          src={HERO_IMAGES[imageIndex]}
          alt="MSP FURNITURES handcrafted wooden living room showcase"
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </AnimatePresence>

      {/* Editorial gradient scrim for crisp legibility */}
      <div className="absolute inset-0 bg-gradient-to-r from-chocolate/92 via-chocolate/70 to-chocolate/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-chocolate/65 via-transparent to-chocolate/25" />

      {/* Content */}
      <div className="relative z-10 editorial-container py-20 sm:py-28">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cream/10 border border-gold/40 text-gold text-xs font-medium uppercase tracking-[0.18em] backdrop-blur-sm mb-6"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>MSP FURNITURES · Handcrafted Timber</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.12] tracking-tight text-balance"
          >
            Crafting Comfort. Creating Beautiful Spaces.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.22 }}
            className="mt-6 text-base sm:text-lg text-beige/90 leading-relaxed max-w-xl font-light"
          >
            Discover beautifully crafted furniture designed to make your home special.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.34 }}
            className="mt-9 flex flex-wrap items-center gap-3.5"
          >
            <Link
              to="/shop"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-md bg-gold hover:bg-gold-dark text-chocolate font-semibold text-sm tracking-wide transition-all duration-200 shadow-elevated"
            >
              <span>Explore Our Collection</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {isAuthenticated ? (
              <Link
                to="/custom-furniture"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-white/10 hover:bg-white/20 text-cream border border-cream/35 backdrop-blur-sm font-medium text-sm tracking-wide transition-all duration-200"
              >
                <span>Custom Furniture</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-md bg-white/10 hover:bg-white/20 text-cream border border-cream/35 backdrop-blur-sm font-medium text-sm tracking-wide transition-all duration-200"
                >
                  <LogIn className="w-4 h-4 text-gold" />
                  <span>Login</span>
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-md bg-walnut hover:bg-chocolate text-cream border border-gold/40 font-medium text-sm tracking-wide transition-all duration-200"
                >
                  <UserPlus className="w-4 h-4 text-gold" />
                  <span>Create Account</span>
                </Link>
              </>
            )}
          </motion.div>

          {/* Subtle slide indicator */}
          <div className="mt-12 flex items-center gap-2" aria-hidden="true">
            {HERO_IMAGES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setImageIndex(idx)}
                className={`h-1 rounded-full transition-all duration-500 ${
                  idx === imageIndex ? 'w-10 bg-gold' : 'w-4 bg-white/35 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
