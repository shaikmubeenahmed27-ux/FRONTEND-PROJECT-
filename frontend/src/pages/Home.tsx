import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Hand,
  IndianRupee,
  Quote,
  ShieldCheck,
  ShoppingCart,
  Star,
  Wrench,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Hero } from '../components/Hero';
import { SeoHead } from '../components/SeoHead';
import { SkeletonCard } from '../components/SkeletonCard';
import { HorizontalMarqueeSlider } from '../components/HorizontalMarqueeSlider';
import {
  CursorSpotlightCard,
  LUXURY_EASE,
  TiltCard,
} from '../components/MotionPrimitives';
import { SAMPLE_TESTIMONIALS } from '../data/testimonials';
import { BUSINESS_CONFIG } from '../config/business';
import { useCatalogStore } from '../store/catalogStore';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { formatINR } from '../utils/format';

const LANDING_CATEGORY_SLOTS = [
  {
    slug: 'teakwood-sofas',
    label: 'Teakwood Sofas',
    fallbackImage: '/images/cat-teakwood-sofa.jpg',
    large: true,
  },
  {
    slug: 'beds',
    label: 'Beds',
    fallbackImage: '/images/cat-bed.jpg',
    large: true,
  },
  {
    slug: 'dining-sets',
    label: 'Dining Sets',
    fallbackImage: '/images/cat-dining-set.jpg',
    large: true,
  },
  {
    slug: 'wooden-wardrobes',
    label: 'Wardrobes',
    fallbackImage: '/images/cat-wardrobe.jpg',
    large: false,
  },
  {
    slug: 'teapoys',
    label: 'Teapoys',
    fallbackImage: '/images/cat-teapoy.jpg',
    large: false,
  },
  {
    slug: 'divans',
    label: 'Divans',
    fallbackImage: '/images/cat-divan.jpg',
    large: false,
  },
  {
    slug: 'tables-and-chairs',
    label: 'Tables and Chairs',
    fallbackImage: '/images/products/table-desk.jpg',
    large: false,
  },
];

const FEATURED_TABS = [
  { id: 'all', label: 'All Signature', slugs: null },
  {
    id: 'living',
    label: 'Living & Lounge',
    slugs: ['teakwood-sofas', 'teapoys', 'takht', 'divans'],
  },
  { id: 'dining', label: 'Dining Suites', slugs: ['dining-sets', 'tables-and-chairs'] },
  {
    id: 'bedroom',
    label: 'Bedroom & Storage',
    slugs: ['beds', 'wooden-wardrobes', 'wooden-cupboards'],
  },
] as const;

const SAMPLE_RATINGS = [
  { rating: '4.9', count: 120 },
  { rating: '4.8', count: 98 },
  { rating: '4.8', count: 85 },
  { rating: '4.9', count: 72 },
  { rating: '4.7', count: 60 },
  { rating: '4.8', count: 54 },
];

const WHY_CHOOSE_PILLARS = [
  {
    icon: BadgeCheck,
    title: 'Premium Quality Wood',
    description: 'Seasoned hardwood and teak selected for lasting structural strength.',
  },
  {
    icon: Hand,
    title: 'Handcrafted Furniture',
    description: 'Joinery and smooth finishes shaped carefully by skilled artisans.',
  },
  {
    icon: Wrench,
    title: 'Custom Designs',
    description: 'Dimensions, stains, and upholstery tailored cleanly to your room.',
  },
  {
    icon: IndianRupee,
    title: 'Affordable Pricing',
    description: 'Transparent workshop-direct INR pricing without inflated markups.',
  },
  {
    icon: ShieldCheck,
    title: 'Trusted Craftsmanship',
    description: 'Built for everyday Indian living rooms, bedrooms, and workspaces.',
  },
];

const TESTIMONIAL_CARD_STYLES = [
  {
    card: 'bg-white border-[#E6D4BD] text-[#2E1B10]',
    backing: 'bg-[#EEDAC0]/85 border-[#DEC29F] -rotate-1',
    progress: 'from-[#D5A761] via-[#E7BA72] to-[#B39360]',
    quoteIcon: 'text-[#E5D2B7]',
    quoteText: 'font-serif text-base sm:text-[17px] text-[#2E1B10] leading-relaxed italic',
    divider: 'border-[#EFE3D2]',
    avatar: 'bg-gradient-to-br from-[#5A341C] to-[#3B2213] text-[#F4D08B] border-[#E3B469]/60',
    nameText: 'text-[#2E1B10]',
    cityText: 'text-chocolate/60',
    productText: 'text-gold-dark',
    samplePill: 'bg-[#FAF4EC] border-[#E6D4BD] text-walnut',
  },
  {
    card: 'bg-gradient-to-br from-[#2B190F] via-[#3B2213] to-[#23140B] border-[#66412A] text-[#FAF5EE]',
    backing: 'bg-[#D8B47A]/45 border-[#C49854] rotate-1',
    progress: 'from-[#E7BA72] via-[#F7DCAA] to-[#C89A54]',
    quoteIcon: 'text-[#734A30]',
    quoteText: 'font-sans text-sm sm:text-[15.5px] text-[#F3E7D7] leading-relaxed border-l-2 border-[#E7BA72] pl-4',
    divider: 'border-white/10',
    avatar: 'bg-[#E7BA72] text-[#2B190F] border-[#F6DBAA]/70',
    nameText: 'text-white',
    cityText: 'text-[#E5D5C3]/75',
    productText: 'text-[#E7BA72]',
    samplePill: 'bg-white/10 border-[#E7BA72]/40 text-[#E7BA72]',
  },
  {
    card: 'bg-gradient-to-br from-[#FAF0E3] to-[#EED9BD] border-[#DFBF96] text-[#2E1B10]',
    backing: 'bg-[#5B3826]/20 border-[#5B3826]/25 -rotate-1',
    progress: 'from-[#7D3F1C] via-[#A95C30] to-[#7D3F1C]',
    quoteIcon: 'text-[#D6B185]',
    quoteText: 'font-display text-lg sm:text-[19px] font-medium text-[#2B180D] leading-snug',
    divider: 'border-[#DCC1A0]',
    avatar: 'bg-[#7D3F1C] text-[#FAF5EE] border-[#A95C30]/50',
    nameText: 'text-[#2B180D]',
    cityText: 'text-[#5B3826]/75',
    productText: 'text-[#7D3F1C]',
    samplePill: 'bg-white/75 border-[#D6B185] text-[#5B3826]',
  },
  {
    card: 'bg-gradient-to-br from-[#243222] via-[#2F402C] to-[#1D281B] border-[#4A6146] text-[#F4EFE6]',
    backing: 'bg-[#DFC9AE]/75 border-[#CBB08E] rotate-1',
    progress: 'from-[#A8C19B] via-[#E7BA72] to-[#A8C19B]',
    quoteIcon: 'text-[#4E644A]',
    quoteText: 'font-serif text-base sm:text-[17px] text-[#F4EFE6] leading-relaxed italic',
    divider: 'border-[#4D6349]',
    avatar: 'bg-[#F4EFE6] text-[#243222] border-[#E7BA72]',
    nameText: 'text-white',
    cityText: 'text-[#D5DFD0]/75',
    productText: 'text-[#E7BA72]',
    samplePill: 'bg-white/10 border-[#A8C19B]/40 text-[#E5EEDC]',
  },
] as const;

const ABOUT_CRAFT_SLIDES = [
  {
    image: '/images/workshop-craftsmanship.jpg',
    label: 'Handcrafted Joinery',
    alt: 'MSP FURNITURES master craftsperson shaping solid teakwood furniture',
  },
  {
    image: '/images/cat-teakwood-sofa.jpg',
    label: 'Seasoned Teakwood',
    alt: 'Handcrafted solid teakwood living room furniture',
  },
  {
    image: '/images/cat-takht.jpg',
    label: 'Bespoke Timber Polish',
    alt: 'Traditional handcrafted solid wooden takht detail',
  },
] as const;

function AnimatedSectionHeader({ title }: { title: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, ease: LUXURY_EASE }}
      className="text-center max-w-xl mx-auto mb-7 sm:mb-9"
    >
      <div className="flex items-center justify-center gap-3.5">
        <span className="h-px w-8 sm:w-14 bg-[#D9C6AF]" aria-hidden="true" />
        <h2 className="font-display text-2xl sm:text-[2rem] font-semibold tracking-[-0.01em] text-[#2E1B10] leading-tight">
          {title}
        </h2>
        <span className="h-px w-8 sm:w-14 bg-[#D9C6AF]" aria-hidden="true" />
      </div>
    </motion.div>
  );
}

export function Home() {
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);
  const catalogLoading = useCatalogStore((s) => s.loading);
  const addItem = useCartStore((s) => s.addItem);
  const showToast = useToastStore((s) => s.showToast);
  const prefersReducedMotion = useReducedMotion();

  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
  const [testimonialPaused, setTestimonialPaused] = useState(false);
  const [aboutSlideIndex, setAboutSlideIndex] = useState(0);
  const [aboutPaused, setAboutPaused] = useState(false);
  const [hoveredPillarIdx, setHoveredPillarIdx] = useState<number | null>(null);

  useEffect(() => {
    if (aboutPaused || prefersReducedMotion) return;
    const timer = setInterval(() => {
      setAboutSlideIndex((prev) => (prev + 1) % ABOUT_CRAFT_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [aboutPaused, prefersReducedMotion]);

  const activeAboutSlide = ABOUT_CRAFT_SLIDES[aboutSlideIndex] || ABOUT_CRAFT_SLIDES[0];

  useEffect(() => {
    if (testimonialPaused || prefersReducedMotion) return;
    const timer = setInterval(() => {
      setSlideDirection(1);
      setTestimonialIndex((prev) =>
        prev === SAMPLE_TESTIMONIALS.length - 1 ? 0 : prev + 1
      );
    }, 5500);
    return () => clearInterval(timer);
  }, [testimonialPaused, prefersReducedMotion]);

  const activeTestimonial = SAMPLE_TESTIMONIALS[testimonialIndex] || SAMPLE_TESTIMONIALS[0];
  const activeStyle =
    TESTIMONIAL_CARD_STYLES[testimonialIndex % TESTIMONIAL_CARD_STYLES.length];

  const handlePrevTestimonial = () => {
    setSlideDirection(-1);
    setTestimonialIndex((prev) =>
      prev === 0 ? SAMPLE_TESTIMONIALS.length - 1 : prev - 1
    );
  };

  const handleNextTestimonial = () => {
    setSlideDirection(1);
    setTestimonialIndex((prev) =>
      prev === SAMPLE_TESTIMONIALS.length - 1 ? 0 : prev + 1
    );
  };

  const handleSelectTestimonial = (idx: number) => {
    setSlideDirection(idx >= testimonialIndex ? 1 : -1);
    setTestimonialIndex(idx);
  };

  const categoryCards = useMemo(() => {
    return LANDING_CATEGORY_SLOTS.map((slot) => {
      const matched = categories.find((c) => c.slug === slot.slug);
      return {
        slug: slot.slug,
        label: slot.label,
        tagline: matched?.tagline || 'Solid Hardwood Collection',
        image: matched?.image || slot.fallbackImage,
        fallbackImage: slot.fallbackImage,
        large: slot.large,
      };
    });
  }, [categories]);

  const [featuredTab, setFeaturedTab] =
    useState<(typeof FEATURED_TABS)[number]['id']>('all');
  const [spotlightId, setSpotlightId] = useState<string | null>(null);

  const featuredProducts = useMemo(() => {
    const activeConfig = FEATURED_TABS.find((t) => t.id === featuredTab);
    const pool = activeConfig?.slugs
      ? products.filter((p) =>
          (activeConfig.slugs as readonly string[]).includes(p.categorySlug)
        )
      : products.filter((p) => p.featured);

    const source = pool.length > 0 ? pool : products;
    const picked: typeof products = [];
    const seenCats = new Set<string>();

    // Prioritize variety across categories when showing 'all'
    for (const item of source) {
      if (featuredTab === 'all' && seenCats.has(item.categorySlug)) continue;
      picked.push(item);
      seenCats.add(item.categorySlug);
      if (picked.length === 4) break;
    }

    if (picked.length < 4) {
      const usedIds = new Set(picked.map((p) => p.id));
      for (const item of source) {
        if (!usedIds.has(item.id)) {
          picked.push(item);
          if (picked.length === 4) break;
        }
      }
    }

    return picked;
  }, [products, featuredTab]);

  const activeSpotlightProduct =
    featuredProducts.find((p) => p.id === spotlightId) || featuredProducts[0];
  const activeSpotlightIdx = Math.max(
    0,
    featuredProducts.findIndex((p) => p.id === activeSpotlightProduct?.id)
  );

  const handleQuickAdd = (product: (typeof featuredProducts)[number]) => {
    const selectedColor = product.colors[0]?.name || 'Natural Teak';
    addItem(product, 1, selectedColor);
    showToast({
      title: 'Added to Cart',
      description: `${product.name} (${selectedColor}) added to your shopping cart.`,
      type: 'success',
    });
  };

  return (
    <>
      <SeoHead
        title="Handcrafted Solid Wood Furniture"
        description={BUSINESS_CONFIG.description}
      />

      {/* SECTION 1 – Full-Screen Cinematic Hero */}
      <Hero />

      {/* SECTION 2 – Shop by Category (Full-bleed auto-sliding + cursor-steerable horizontal row) */}
      <section id="shop-by-category" className="py-10 sm:py-12 bg-[#FAF4EC] overflow-hidden">
        <div className="editorial-container">
          <AnimatedSectionHeader title="Shop by Category" />
        </div>

        <HorizontalMarqueeSlider
          speed={0.7}
          ariaLabel="Shop by Category horizontal slider"
          className="w-full"
        >
          {categoryCards.map((cat) => (
            <div key={cat.slug} className="shrink-0 w-[260px] sm:w-[300px] lg:w-[335px]">
              <Link
                to={`/shop?category=${cat.slug}`}
                draggable={false}
                className="group relative block aspect-[4/3] rounded-2xl overflow-hidden bg-[#2E1B10] shadow-card hover:shadow-elevated border border-[#E5D5C1] transition-shadow duration-300"
              >
                <img
                  src={cat.image}
                  alt={cat.label}
                  loading="lazy"
                  draggable={false}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== window.location.origin + cat.fallbackImage) {
                      img.src = cat.fallbackImage;
                    }
                  }}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div
                  className="absolute inset-0 transition-opacity duration-500 group-hover:opacity-95 opacity-85"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(46,27,16,0.05) 15%, rgba(46,27,16,0.55) 60%, rgba(32,17,9,0.94) 100%)',
                  }}
                />

                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-serif text-xl font-semibold text-[#FAF5EE] group-hover:text-[#E7BA72] transition-colors truncate">
                      {cat.label}
                    </h3>
                    <p className="text-xs text-beige/85 mt-1 line-clamp-1">{cat.tagline}</p>
                  </div>

                  <span className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 text-white flex items-center justify-center shrink-0 group-hover:bg-[#E7BA72] group-hover:border-[#E7BA72] group-hover:text-[#2E1B10] transition-all duration-300">
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </div>
          ))}
        </HorizontalMarqueeSlider>
      </section>

      {/* SECTION 3 – Featured Products Compact Atelier Spotlight Showcase */}
      <section className="py-10 sm:py-14 bg-[#FAF4EC]">
        <div className="editorial-container">
          <AnimatedSectionHeader title="Featured Products" />

          {/* Interactive Collection Filter Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {FEATURED_TABS.map((tab) => {
              const isSelected = featuredTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFeaturedTab(tab.id);
                    setSpotlightId(null);
                  }}
                  className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                    isSelected
                      ? 'text-[#FAF5EE]'
                      : 'text-chocolate/75 hover:text-walnut bg-white/85 hover:bg-white border border-[#E5D5C1]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="featured-tab-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#3B2213] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {catalogLoading && featuredProducts.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left Interactive Spotlight Stage */}
              {activeSpotlightProduct && (
                <div className="lg:col-span-5 relative rounded-3xl overflow-hidden bg-[#2B190F] border border-[#E5D5C1] shadow-elevated min-h-[370px] lg:min-h-[430px] flex flex-col justify-end">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSpotlightProduct.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 1.04 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                      transition={{ duration: 0.4, ease: LUXURY_EASE }}
                      className="absolute inset-0"
                    >
                      <img
                        src={
                          activeSpotlightProduct.images[0] ||
                          '/images/cat-teakwood-sofa.jpg'
                        }
                        alt={activeSpotlightProduct.name}
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(28,16,9,0.08) 25%, rgba(28,16,9,0.55) 62%, rgba(28,16,9,0.95) 100%)',
                        }}
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Category Pill Top-Left */}
                  <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#302017]/80 backdrop-blur-md border border-[#E7BA72]/35 text-[10px] font-semibold uppercase tracking-widest text-[#F5DFB8]">
                      {activeSpotlightProduct.category}
                    </span>
                  </div>

                  {/* Rating Pill Top-Right */}
                  <div className="absolute top-4 right-4 z-10">
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-xs font-semibold text-[#2E1B10] shadow-sm"
                      title="Illustrative rating"
                    >
                      <Star className="w-3.5 h-3.5 fill-[#F0A830] text-[#F0A830]" />
                      <span>
                        {SAMPLE_RATINGS[activeSpotlightIdx % SAMPLE_RATINGS.length].rating}
                      </span>
                    </span>
                  </div>

                  {/* Frosted Gallery Details Bar */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`meta-${activeSpotlightProduct.id}`}
                      initial={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }
                      }
                      transition={{ duration: 0.3, ease: LUXURY_EASE }}
                      className="relative z-10 p-5 sm:p-6 text-[#FAF5EE]"
                    >
                      <p className="text-[11px] text-[#E7BA72] font-medium truncate">
                        {activeSpotlightProduct.material}
                      </p>
                      <Link
                        to={`/product/${activeSpotlightProduct.slug}`}
                        className="mt-1 block font-display text-2xl sm:text-[1.7rem] font-semibold text-white hover:text-[#E7BA72] transition-colors leading-tight line-clamp-1"
                      >
                        {activeSpotlightProduct.name}
                      </Link>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xl font-bold text-[#F5DFB8]">
                          {formatINR(activeSpotlightProduct.price)}
                        </p>

                        <div className="flex items-center gap-2">
                          <Link
                            to={`/product/${activeSpotlightProduct.slug}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-medium transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Details</span>
                          </Link>

                          <motion.button
                            type="button"
                            disabled={activeSpotlightProduct.inStock === false}
                            whileHover={
                              activeSpotlightProduct.inStock === false
                                ? undefined
                                : { scale: 1.03 }
                            }
                            whileTap={
                              activeSpotlightProduct.inStock === false
                                ? undefined
                                : { scale: 0.96 }
                            }
                            onClick={() => handleQuickAdd(activeSpotlightProduct)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#F0C67F] to-[#DFAA56] hover:from-[#F6D396] hover:to-[#E7B564] disabled:opacity-50 text-[#2E1B10] text-xs font-semibold transition-all shadow-sm"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>
                              {activeSpotlightProduct.inStock === false
                                ? 'Out of Stock'
                                : 'Add to Cart'}
                            </span>
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              )}

              {/* Right 2x2 Compact Atelier Cards with Hover Angle-Reveal */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {featuredProducts.map((product, idx) => {
                  const sampleMeta = SAMPLE_RATINGS[idx % SAMPLE_RATINGS.length];
                  const isActive = product.id === activeSpotlightProduct?.id;
                  const isOutOfStock = product.inStock === false;
                  const secondImage = product.images[1] || product.images[0];

                  return (
                    <motion.div
                      key={product.id}
                      layout
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: Math.min(idx * 0.05, 0.2),
                        ease: LUXURY_EASE,
                      }}
                    >
                      <TiltCard
                        maxTilt={3}
                        className={`group h-full rounded-2xl border p-3 flex flex-col transition-all duration-300 ${
                          isActive
                            ? 'bg-white border-[#B39360] shadow-elevated ring-1 ring-[#B39360]/55'
                            : 'bg-white/85 hover:bg-white border-[#E5D5C1] shadow-card hover:shadow-soft'
                        }`}
                      >
                        <div
                          onMouseEnter={() => setSpotlightId(product.id)}
                          onClick={() => setSpotlightId(product.id)}
                          className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-beige/30 cursor-pointer"
                        >
                          <img
                            src={product.images[0] || '/images/cat-teakwood-sofa.jpg'}
                            alt={product.name}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                          {secondImage && secondImage !== product.images[0] && (
                            <img
                              src={secondImage}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                            />
                          )}
                          <span
                            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-[11px] font-semibold text-[#2E1B10] shadow-sm"
                            title="Illustrative rating"
                          >
                            <Star className="w-3 h-3 fill-[#F0A830] text-[#F0A830]" />
                            <span>{sampleMeta.rating}</span>
                          </span>
                        </div>

                        <div className="pt-3 px-1 flex-1 flex flex-col justify-between gap-2.5">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-dark">
                              {product.category}
                            </p>
                            <Link
                              to={`/product/${product.slug}`}
                              className="font-serif text-[15px] font-semibold text-[#2E1B10] hover:text-walnut transition-colors line-clamp-1"
                              title={product.name}
                            >
                              {product.name}
                            </Link>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EAE0D0]">
                            <p className="text-base font-bold text-[#2E1B10]">
                              {formatINR(product.price)}
                            </p>

                            <div className="flex items-center gap-1.5">
                              <Link
                                to={`/product/${product.slug}`}
                                aria-label={`View details for ${product.name}`}
                                className="w-8 h-8 rounded-full border border-walnut/25 bg-white hover:bg-cream text-chocolate flex items-center justify-center transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </Link>

                              <motion.button
                                type="button"
                                disabled={isOutOfStock}
                                whileHover={isOutOfStock ? undefined : { scale: 1.04 }}
                                whileTap={isOutOfStock ? undefined : { scale: 0.95 }}
                                onClick={() => handleQuickAdd(product)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#4E2C18] hover:bg-[#361D0F] disabled:opacity-50 text-white text-xs font-medium transition-colors"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                <span>{isOutOfStock ? 'Unavailable' : 'Add'}</span>
                              </motion.button>
                            </div>
                          </div>
                        </div>
                      </TiltCard>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-8 text-center">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/80 border border-walnut/30 hover:bg-walnut hover:text-cream text-chocolate text-xs sm:text-sm font-semibold transition-all duration-200"
            >
              <span>Explore Full Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4 – Why Choose MSP Furniture? (Cursor Spotlight & Reactive Card Motion) */}
      <section className="py-10 sm:py-14 bg-[#FAF4EC] overflow-hidden">
        <div className="editorial-container">
          <AnimatedSectionHeader title="Why Choose MSP Furniture?" />

          <div
            onMouseLeave={() => setHoveredPillarIdx(null)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5"
          >
            {WHY_CHOOSE_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              const isHighlighted = hoveredPillarIdx === idx;
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.06,
                    ease: LUXURY_EASE,
                  }}
                  className="h-full"
                >
                  <CursorSpotlightCard
                    onMouseEnter={() => setHoveredPillarIdx(idx)}
                    className={`group relative h-full overflow-hidden rounded-2xl border p-6 text-center transition-all duration-300 ${
                      isHighlighted
                        ? 'bg-white border-[#C89B5B] shadow-elevated'
                        : 'bg-white/90 border-[#E5D5C1] shadow-card'
                    }`}
                  >
                    {/* Gliding walnut-gold top indicator following hovered card */}
                    {isHighlighted && (
                      <motion.div
                        layoutId="why-choose-cursor-bar"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        aria-hidden="true"
                        className="absolute top-0 inset-x-4 h-[3px] rounded-b-full bg-gradient-to-r from-[#8D5B32] via-[#E3B469] to-[#8D5B32]"
                      />
                    )}

                    <div className="relative z-10 flex flex-col items-center">
                      <motion.div
                        animate={
                          !prefersReducedMotion && isHighlighted
                            ? { scale: 1.1, rotate: 6 }
                            : { scale: 1, rotate: 0 }
                        }
                        transition={{ type: 'spring', stiffness: 340, damping: 20 }}
                        className={`w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto mb-4 transition-colors duration-300 ${
                          isHighlighted
                            ? 'bg-[#4E2C18] border-[#4E2C18] text-[#F5DFB8] shadow-soft'
                            : 'bg-[#F3E2CD] border-[#D9BC99] text-[#5A341C]'
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </motion.div>

                      <h3 className="font-serif text-lg font-semibold text-[#2E1B10] leading-snug">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-[#4A3020]/80 leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  </CursorSpotlightCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5 – About Us & Customer Testimonials Side-by-Side Showcase */}
      <section className="py-10 sm:py-16 bg-[#FAF4EC] overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Half (50%): Animated Layered Craftsmanship & About Showcase */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.65, ease: LUXURY_EASE }}
              onMouseEnter={() => setAboutPaused(true)}
              onMouseLeave={() => setAboutPaused(false)}
              className="lg:col-span-6 relative"
            >
              {/* Matching subtle rotated backing deck for balanced editorial depth */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-x-3 top-2 -bottom-2 rounded-3xl bg-[#E4C7A2]/60 border border-[#D4B083]/70 -rotate-1 pointer-events-none"
              />

              <TiltCard
                maxTilt={2.5}
                className="relative h-full grid grid-cols-1 sm:grid-cols-2 rounded-3xl overflow-hidden bg-gradient-to-br from-[#F4E3CE] via-[#EED7BC] to-[#E9CCA8] border border-[#DEC09B] shadow-elevated"
              >
                {/* Live Auto-Crossfading Craftsmanship Showcase */}
                <div className="relative min-h-[270px] sm:min-h-full overflow-hidden bg-[#2E1B10]">
                  <AnimatePresence mode="sync">
                    <motion.img
                      key={activeAboutSlide.image}
                      src={activeAboutSlide.image}
                      alt={activeAboutSlide.alt}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.0 }}
                      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1.08 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        opacity: { duration: 1.0, ease: 'easeInOut' },
                        scale: { duration: 6, ease: 'linear' },
                      }}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  </AnimatePresence>

                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#241309]/80 via-[#241309]/25 to-transparent pointer-events-none"
                  />

                  <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2 z-10">
                    <motion.span
                      key={activeAboutSlide.label}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: LUXURY_EASE }}
                      className="px-3 py-1 rounded-full bg-[#2B190F]/80 backdrop-blur-md border border-[#E7BA72]/35 text-[11px] font-medium text-[#F5DFB8] tracking-wide"
                    >
                      {activeAboutSlide.label}
                    </motion.span>

                    <div className="flex items-center gap-1.5" aria-label="About workshop slides">
                      {ABOUT_CRAFT_SLIDES.map((slide, idx) => (
                        <button
                          key={slide.image}
                          type="button"
                          aria-label={`Show ${slide.label}`}
                          onClick={() => setAboutSlideIndex(idx)}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            idx === aboutSlideIndex
                              ? 'w-5 bg-[#E7BA72]'
                              : 'w-1.5 bg-white/60 hover:bg-white'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Editorial Story Panel with Staggered Motion */}
                <div className="relative p-6 sm:p-8 flex flex-col justify-center items-start gap-3.5">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, ease: LUXURY_EASE }}
                    style={{ transformOrigin: 'left' }}
                    className="w-10 h-[2px] bg-[#966230] rounded-full"
                    aria-hidden="true"
                  />

                  <p className="font-sans text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.24em] text-[#845326]">
                    About MSP Furniture
                  </p>

                  <h2 className="font-display text-2xl sm:text-[1.9rem] font-semibold text-[#2E1B10] leading-tight">
                    Crafting Comfort, Building Homes
                  </h2>

                  <p className="font-sans text-xs sm:text-sm text-[#3E2719]/90 leading-relaxed">
                    We bring you the finest wooden furniture, crafted with care and built to last.
                    Our passion is to create beautiful homes with quality hardwood pieces.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <span className="px-2.5 py-1 rounded-full bg-white/65 border border-[#D4B083] text-[11px] font-medium text-[#4E2C18]">
                      Solid Teakwood
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white/65 border border-[#D4B083] text-[11px] font-medium text-[#4E2C18]">
                      Custom Proportions
                    </span>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <motion.div whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                      <Link
                        to="/about"
                        className="group/btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4E2C18] hover:bg-[#361D0F] text-white text-xs sm:text-sm font-semibold transition-colors shadow-soft"
                      >
                        <span>Know More</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                      </Link>
                    </motion.div>

                    <motion.div whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                      <Link
                        to="/custom-furniture"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/45 hover:bg-white/80 border border-[#4E2C18]/25 text-[#3E2719] text-xs font-medium transition-colors"
                      >
                        <span>Custom Piece</span>
                      </Link>
                    </motion.div>
                  </div>
                </div>
              </TiltCard>
            </motion.div>

            {/* Right Half (50%): Luxury Animated Stacked Spotlight Testimonial Carousel */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.65, delay: 0.08, ease: LUXURY_EASE }}
              onMouseEnter={() => setTestimonialPaused(true)}
              onMouseLeave={() => setTestimonialPaused(false)}
              className="lg:col-span-6 min-w-0 flex flex-col justify-center"
            >
              <div className="text-center mb-5">
                <div className="flex items-center justify-center gap-3">
                  <span className="h-px w-8 sm:w-12 bg-[#D9C6AF]" aria-hidden="true" />
                  <h2 className="font-display text-2xl sm:text-[1.9rem] font-semibold text-[#2E1B10] leading-tight">
                    What Our Customers Say
                  </h2>
                  <span className="h-px w-8 sm:w-12 bg-[#D9C6AF]" aria-hidden="true" />
                </div>
              </div>

              <div className="px-2 sm:px-6">
                <div className="relative">
                  {/* Subtle layered backing card for editorial 3D depth that morphs per slide */}
                  <div
                    aria-hidden="true"
                    className={`hidden sm:block absolute inset-x-10 top-3 -bottom-2 rounded-3xl border transition-all duration-500 pointer-events-none ${activeStyle.backing}`}
                  />

                  <div className="relative flex items-center gap-2 sm:gap-3">
                    <motion.button
                      type="button"
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={handlePrevTestimonial}
                      aria-label="Previous customer review"
                      className="relative z-20 w-10 h-10 rounded-full bg-white border border-[#E5D5C1] text-[#3B2213] hover:bg-[#4E2C18] hover:text-white hover:border-[#4E2C18] shadow-soft flex items-center justify-center transition-colors shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </motion.button>

                    <div className="relative flex-1 min-w-0 overflow-hidden rounded-3xl">
                      <AnimatePresence mode="wait" custom={slideDirection}>
                        <motion.article
                          key={activeTestimonial.id}
                          custom={slideDirection}
                          drag={prefersReducedMotion ? false : 'x'}
                          dragConstraints={{ left: 0, right: 0 }}
                          dragElastic={0.16}
                          onDragEnd={(_, info) => {
                            if (info.offset.x < -40) handleNextTestimonial();
                            else if (info.offset.x > 40) handlePrevTestimonial();
                          }}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : {
                                  opacity: 0,
                                  x: slideDirection > 0 ? 44 : -44,
                                  scale: 0.97,
                                }
                          }
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : {
                                  opacity: 0,
                                  x: slideDirection > 0 ? -44 : 44,
                                  scale: 0.97,
                                }
                          }
                          transition={{ duration: 0.38, ease: LUXURY_EASE }}
                          className={`relative overflow-hidden rounded-3xl border shadow-elevated p-6 sm:p-7 cursor-grab active:cursor-grabbing select-none ${activeStyle.card}`}
                        >
                          {/* Auto-advance timer bar styled per active card theme */}
                          {!prefersReducedMotion && !testimonialPaused && (
                            <motion.div
                              key={`progress-${activeTestimonial.id}`}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 5.5, ease: 'linear' }}
                              style={{ transformOrigin: 'left' }}
                              aria-hidden="true"
                              className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${activeStyle.progress}`}
                            />
                          )}

                          <div className="flex items-start justify-between gap-4 mb-4">
                            <div
                              className="inline-flex items-center gap-1 text-[#F0A830]"
                              aria-label={`${activeTestimonial.rating} out of 5 stars`}
                            >
                              {Array.from({ length: activeTestimonial.rating }).map((_, s) => (
                                <Star key={s} className="w-4 h-4 fill-current" />
                              ))}
                            </div>
                            <Quote
                              aria-hidden="true"
                              className={`w-7 h-7 shrink-0 ${activeStyle.quoteIcon}`}
                            />
                          </div>

                          <p className={activeStyle.quoteText}>
                            "{activeTestimonial.review}"
                          </p>

                          <div className={`mt-5 pt-4 border-t flex items-center justify-between gap-3 ${activeStyle.divider}`}>
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-11 h-11 rounded-full font-serif text-sm font-bold flex items-center justify-center shrink-0 border shadow-sm ${activeStyle.avatar}`}
                                aria-hidden="true"
                              >
                                {activeTestimonial.customerName
                                  .split(' ')
                                  .map((part) => part[0])
                                  .join('')
                                  .slice(0, 2)}
                              </div>
                              <div className="min-w-0">
                                <p className={`font-serif text-sm sm:text-base font-semibold truncate ${activeStyle.nameText}`}>
                                  {activeTestimonial.customerName}{' '}
                                  <span className={`font-sans text-xs font-normal ${activeStyle.cityText}`}>
                                    · {activeTestimonial.city}
                                  </span>
                                </p>
                                <p className={`text-[11px] font-medium truncate ${activeStyle.productText}`}>
                                  {activeTestimonial.productPurchased}
                                </p>
                              </div>
                            </div>

                            <span className={`text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full border font-medium shrink-0 ${activeStyle.samplePill}`}>
                              Sample
                            </span>
                          </div>
                        </motion.article>
                      </AnimatePresence>
                    </div>

                    <motion.button
                      type="button"
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={handleNextTestimonial}
                      aria-label="Next customer review"
                      className="relative z-20 w-10 h-10 rounded-full bg-white border border-[#E5D5C1] text-[#3B2213] hover:bg-[#4E2C18] hover:text-white hover:border-[#4E2C18] shadow-soft flex items-center justify-center transition-colors shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>

                {/* Interactive Dot Indicators placed cleanly below tilted deck */}
                <div className="flex items-center justify-center gap-2 mt-6">
                  {SAMPLE_TESTIMONIALS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`View review by ${item.customerName}`}
                      onClick={() => handleSelectTestimonial(idx)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === testimonialIndex
                          ? 'w-7 bg-[#4E2C18]'
                          : 'w-2 bg-[#D6BE9F] hover:bg-[#B8976F]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  );
}
