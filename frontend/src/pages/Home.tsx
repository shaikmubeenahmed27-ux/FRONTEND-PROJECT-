import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Hammer,
  HeartHandshake,
  Layers,
  Mail,
  MapPin,
  Phone,
  Ruler,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Hero } from '../components/Hero';
import { CategoryCard } from '../components/CategoryCard';
import { ProductCard } from '../components/ProductCard';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { SeoHead } from '../components/SeoHead';
import { SAMPLE_TESTIMONIALS } from '../data/testimonials';
import { BUSINESS_CONFIG } from '../config/business';
import { buildGeneralWhatsAppMessage } from '../config/whatsapp';
import { useRecentlyViewedStore } from '../store/recentlyViewedStore';
import { useCatalogStore } from '../store/catalogStore';

const WHY_CHOOSE_US = [
  {
    icon: ShieldCheck,
    title: 'Quality Wooden Materials',
    description:
      'Properly seasoned solid teakwood and hardwoods selected for grain consistency, strength, and multi-decade stability.',
  },
  {
    icon: Ruler,
    title: 'Custom-Made Designs',
    description:
      'Every room has unique proportions. We tailor dimensions, wood polish, and upholstery to suit your exact floor plan.',
  },
  {
    icon: Hammer,
    title: 'Skilled Craftsmanship',
    description:
      'Traditional joinery, hand-rubbed finishes, and clean structural bracing crafted by experienced woodworkers.',
  },
  {
    icon: Layers,
    title: 'Attention to Detail',
    description:
      'Smooth rounded corners, aligned grain panels, reliable brass hardware, and balanced seating ergonomics in every piece.',
  },
  {
    icon: HeartHandshake,
    title: 'Customer Satisfaction',
    description:
      'Transparent guidance from timber selection through final finishing so you know exactly what enters your home.',
  },
  {
    icon: Award,
    title: 'Personalized Furniture Solutions',
    description:
      'From single statement takhts to complete home and office suites, every requirement receives dedicated attention.',
  },
];

export function Home() {
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);
  const recentIds = useRecentlyViewedStore((s) => s.productIds);
  const recentlyViewedProducts = recentIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 3);

  return (
    <>
      <SeoHead
        title="Handcrafted Solid Wood Furniture"
        description={BUSINESS_CONFIG.description}
      />

      {/* SECTION A – Hero Section */}
      <Hero />

      {/* SECTION B – Shop by Categories */}
      <section className="section-padding bg-cream">
        <div className="editorial-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
                Curated Categories
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                Shop by Categories
              </h2>
            </div>
            <p className="text-sm text-chocolate/75 max-w-md leading-relaxed">
              Explore ten dedicated collections spanning classic Indian living room seating,
              dining suites, restful bedrooms, and bespoke storage.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {categories.map((category, index) => (
              <CategoryCard key={category.id} category={category} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION C – About MSP FURNITURES */}
      <section className="section-padding bg-white border-y border-beige/80">
        <div className="editorial-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-2xl overflow-hidden shadow-elevated border border-beige">
                <img
                  src="/images/workshop-craftsmanship.jpg"
                  alt="MSP FURNITURES master woodworking workshop and timber craftsmanship"
                  className="w-full aspect-[4/3] object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-chocolate/90 backdrop-blur-md text-cream px-5 py-3.5 rounded-xl border border-gold/30">
                  <p className="font-serif text-sm font-medium text-gold">
                    {BUSINESS_CONFIG.tagline}
                  </p>
                  <p className="text-xs text-beige/80 mt-0.5">
                    Hand-finished solid timber crafted for Indian homes & offices
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                About MSP FURNITURES
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-chocolate leading-tight">
                Craftsmanship That Lasts Generations.
              </h2>
              <p className="text-base text-chocolate/80 leading-relaxed">
                {BUSINESS_CONFIG.description} Every sofa, takht, dining table, and wardrobe begins
                with carefully selected wood, thoughtful proportioning, and skilled joinery built
                for everyday living.
              </p>
              <p className="text-sm text-chocolate/75 leading-relaxed">
                Whether you choose a design from our showroom catalog or commission custom-sized
                pieces tailored to your home, we focus on honest materials, smooth hand-rubbed
                polishes, and enduring visual warmth.
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[
                  'Solid teak & seasoned hardwood',
                  'Custom dimensions & wood finishes',
                  'Mortise, tenon & dowel strength',
                  'Direct WhatsApp design guidance',
                ].map((point) => (
                  <li key={point} className="flex items-center gap-2.5 text-sm text-chocolate">
                    <CheckCircle2 className="w-4 h-4 text-gold-dark shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 flex flex-wrap gap-4">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
                >
                  <span>Our Craftsmanship Story</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/custom-furniture"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-walnut/30 hover:bg-beige/60 text-chocolate text-sm font-medium transition-colors"
                >
                  <span>Commission Custom Work</span>
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION E – Why Choose Us */}
      <section className="section-padding bg-beige/45 border-y border-beige">
        <div className="editorial-container">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
              The MSP Standard
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
              Why Families & Designers Choose Us
            </h2>
            <p className="mt-3 text-sm text-chocolate/75 leading-relaxed">
              Every detail—from raw timber selection to final upholstery—is handled with care so
              your furniture looks distinguished and performs reliably year after year.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_US.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  className="bg-white rounded-xl p-7 border border-beige shadow-card hover:shadow-soft transition-shadow"
                >
                  <div className="w-11 h-11 rounded-lg bg-cream border border-beige flex items-center justify-center text-walnut mb-5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-chocolate mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-chocolate/75 leading-relaxed">{item.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION F – Custom Furniture Banner */}
      <section className="relative py-20 sm:py-24 overflow-hidden bg-chocolate text-cream">
        <div
          className="absolute inset-0 opacity-20 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/cat-takht.jpg')" }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-chocolate via-chocolate/95 to-chocolate/80" />

        <div className="relative z-10 editorial-container">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <span className="inline-block px-4 py-1.5 rounded-full border border-gold/40 text-gold text-xs uppercase tracking-[0.2em]">
              Bespoke Woodworking
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight">
              Have a Design in Mind?
            </h2>
            <p className="text-base sm:text-lg text-beige/85 leading-relaxed max-w-xl mx-auto">
              Tell us what you imagine. We'll help turn it into beautiful furniture.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/custom-furniture"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-md bg-gold hover:bg-gold-dark text-chocolate font-semibold text-sm tracking-wide transition-colors shadow-elevated"
              >
                <span>Request Custom Furniture</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <WhatsAppButton
                message="Hello MSP FURNITURES, I would like to discuss a custom wooden furniture design."
                label="Discuss on WhatsApp"
                variant="outline"
                size="lg"
                className="border-cream/40 bg-white/10 text-cream hover:bg-white/20"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Recently Viewed (if user has viewed products) */}
      {recentlyViewedProducts.length > 0 && (
        <section className="py-14 bg-cream border-t border-beige">
          <div className="editorial-container">
            <div className="flex items-center justify-between mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-dark mb-1">
                  Continue Exploring
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
                  Recently Viewed Furniture
                </h2>
              </div>
              <Link to="/shop" className="text-sm font-medium text-walnut hover:underline">
                View All
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentlyViewedProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION H – Customer Testimonials (Clearly Marked Sample Reviews) */}
      <section className="section-padding bg-cream border-t border-beige">
        <div className="editorial-container">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
              Client Experiences
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
              Trusted in Homes & Studios
            </h2>
            <p className="mt-2.5 text-xs text-chocolate/65 bg-beige/70 inline-block px-3.5 py-1 rounded-full">
              Sample Testimonials — Illustrative preview reviews shown until live customer reviews are published
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {SAMPLE_TESTIMONIALS.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                className="bg-white rounded-xl p-6 border border-beige shadow-card flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-0.5 text-gold" aria-label={`${item.rating} out of 5 stars`}>
                      {Array.from({ length: item.rating }).map((_, s) => (
                        <Star key={s} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-beige/70 text-walnut font-medium">
                      Sample
                    </span>
                  </div>
                  <p className="text-sm text-chocolate/80 leading-relaxed italic">
                    "{item.review}"
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-beige/70">
                  <p className="font-serif text-base font-semibold text-chocolate">
                    {item.customerName}
                  </p>
                  <p className="text-xs text-chocolate/60">{item.city}</p>
                  <p className="text-[11px] text-gold-dark font-medium mt-1">
                    {item.productPurchased}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION I – Contact Information & Banner */}
      <section className="py-16 sm:py-20 bg-beige/60 border-t border-beige">
        <div className="editorial-container">
          <div className="bg-white rounded-2xl border border-beige p-8 sm:p-12 lg:p-14 shadow-soft space-y-8">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="max-w-xl space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                  Start a Conversation
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                  Let's Create Something Beautiful Together.
                </h2>
                <p className="text-sm sm:text-base text-chocolate/75 leading-relaxed">
                  Have questions about dimensions, wood finishes, or custom pricing? Speak directly
                  with our team via WhatsApp or visit our showroom.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <WhatsAppButton
                  message={buildGeneralWhatsAppMessage()}
                  label="Message on WhatsApp"
                  variant="primary"
                  size="lg"
                />
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md border border-walnut/30 hover:bg-cream text-chocolate font-medium text-sm transition-colors"
                >
                  <span>Contact Us</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-7 border-t border-beige text-sm">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-gold-dark shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-chocolate/55 font-semibold">
                    Showroom Phone
                  </p>
                  <p className="text-chocolate font-medium mt-0.5">
                    {BUSINESS_CONFIG.contact.phoneDisplay}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-gold-dark shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-chocolate/55 font-semibold">
                    Email
                  </p>
                  <a
                    href={`mailto:${BUSINESS_CONFIG.contact.email}`}
                    className="text-chocolate font-medium hover:text-walnut break-all mt-0.5 block"
                  >
                    {BUSINESS_CONFIG.contact.email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gold-dark shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-chocolate/55 font-semibold">
                    Address
                  </p>
                  <p className="text-chocolate/80 text-xs mt-0.5">
                    {BUSINESS_CONFIG.contact.addressLine1}, {BUSINESS_CONFIG.contact.addressLine2}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-gold-dark shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-chocolate/55 font-semibold">
                    Working Hours
                  </p>
                  <p className="text-chocolate/80 text-xs mt-0.5">
                    {BUSINESS_CONFIG.contact.workingHours[0].day}:{' '}
                    {BUSINESS_CONFIG.contact.workingHours[0].hours}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
