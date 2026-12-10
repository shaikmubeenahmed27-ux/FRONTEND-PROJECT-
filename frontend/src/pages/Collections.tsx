import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCatalogStore } from '../store/catalogStore';
import { SeoHead } from '../components/SeoHead';
import { WhatsAppButton } from '../components/WhatsAppButton';

export function Collections() {
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);

  return (
    <>
      <SeoHead
        title="Furniture Collections"
        description="Explore MSP FURNITURES curated wooden furniture collections across living room, dining, bedroom, and custom storage."
      />

      {/* Editorial Header */}
      <section className="bg-chocolate text-cream py-16 sm:py-20 border-b border-walnut/40">
        <div className="editorial-container">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold mb-3">
              Curated Living Spaces
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-tight">
              MSP FURNITURES Collections
            </h1>
            <p className="mt-4 text-base text-beige/85 leading-relaxed">
              Ten signature wooden furniture categories crafted to harmonize traditional Indian
              warmth with clean contemporary interiors.
            </p>
          </div>
        </div>
      </section>

      {/* Alternating Editorial Category Showcase */}
      <section className="section-padding bg-cream">
        <div className="editorial-container space-y-12 sm:space-y-16">
          {categories.map((category, index) => {
            const count = products.filter((p) => p.categorySlug === category.slug).length;
            const isEven = index % 2 === 0;

            return (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.45 }}
                className="bg-white rounded-2xl border border-beige overflow-hidden shadow-card grid grid-cols-1 lg:grid-cols-12 items-center"
              >
                <div
                  className={`lg:col-span-6 aspect-[4/3] overflow-hidden bg-beige/40 ${
                    !isEven ? 'lg:order-2' : ''
                  }`}
                >
                  <img
                    src={category.image}
                    alt={category.name}
                    loading="lazy"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                  />
                </div>

                <div
                  className={`lg:col-span-6 p-7 sm:p-10 lg:p-12 space-y-4 ${
                    !isEven ? 'lg:order-1' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-gold-dark font-semibold">
                    <span>Collection {String(index + 1).padStart(2, '0')}</span>
                    <span>{count} Designs</span>
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                    {category.name}
                  </h2>
                  <p className="text-sm font-medium text-walnut">{category.tagline}</p>
                  <p className="text-sm sm:text-base text-chocolate/75 leading-relaxed">
                    {category.description}
                  </p>
                  <div className="pt-3 flex flex-wrap gap-3">
                    <Link
                      to={`/shop?category=${category.slug}`}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
                    >
                      <span>Explore {category.name}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <WhatsAppButton
                      message={`Hello MSP FURNITURES, I would like to explore designs and custom options in your ${category.name} collection.`}
                      label="Enquire"
                      variant="outline"
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>
    </>
  );
}
