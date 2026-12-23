import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCatalogStore } from '../store/catalogStore';
import { SeoHead } from '../components/SeoHead';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { formatINR } from '../utils/format';

export function Collections() {
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);

  return (
    <div className="bg-[#FAF4EC] min-h-[calc(100vh-5rem)]">
      <SeoHead
        title="Furniture Collections"
        description="Explore MSP FURNITURES curated wooden furniture collections across living room, dining, bedroom, and custom storage."
      />

      {/* Unified Warm Cream Header */}
      <section className="pt-10 sm:pt-14 pb-8 bg-[#FAF4EC]">
        <div className="editorial-container">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#2E1B10] leading-[1.08] tracking-[-0.01em]">
              MSP FURNITURES Collections
            </h1>
            <div
              className="mt-4 w-16 h-[2px] rounded-full bg-gradient-to-r from-[#845326] to-[#E3B469]"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Static Editorial Category Showcases on #FAF4EC */}
      <section className="pt-4 pb-16 sm:pb-24 bg-[#FAF4EC]">
        <div className="editorial-container space-y-12 sm:space-y-14">
          {categories.map((category, index) => {
            const catProducts = products.filter((p) => p.categorySlug === category.slug);
            const count = catProducts.length;
            const previewPieces = catProducts.slice(0, 3);
            const isEven = index % 2 === 0;

            return (
              <div key={category.id} className="relative">
                {/* Soft offset layered backing panel */}
                <div
                  aria-hidden="true"
                  className={`hidden lg:block absolute inset-x-4 top-2 -bottom-2 rounded-3xl border pointer-events-none ${
                    isEven
                      ? 'bg-[#EED9BD]/65 border-[#DFC29B] -rotate-[0.55deg]'
                      : 'bg-[#E8D0B0]/55 border-[#D6B589] rotate-[0.55deg]'
                  }`}
                />

                <div className="relative bg-white rounded-3xl border border-[#E5D5C1] overflow-hidden shadow-elevated grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  {/* Collection Photography Column */}
                  <div
                    className={`lg:col-span-6 relative aspect-[4/3] lg:aspect-auto lg:h-[390px] overflow-hidden bg-[#2E1B10] ${
                      !isEven ? 'lg:order-2' : ''
                    }`}
                  >
                    <img
                      src={category.image}
                      alt={category.name}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover"
                    />

                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#241309]/55 via-transparent to-transparent pointer-events-none"
                    />

                    {/* Top Index Badge */}
                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#302017]/85 backdrop-blur-md border border-[#E7BA72]/40 text-[10px] font-semibold uppercase tracking-widest text-[#F5DFB8]">
                        Collection {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-semibold uppercase tracking-wider text-[#2E1B10] shadow-sm">
                        {count} {count === 1 ? 'Design' : 'Designs'}
                      </span>
                    </div>

                    {/* Quick-Preview Strip of Live Pieces */}
                    {previewPieces.length > 0 && (
                      <div className="absolute inset-x-4 bottom-4 hidden sm:flex items-center gap-2">
                        {previewPieces.map((piece) => (
                          <Link
                            key={piece.id}
                            to={`/product/${piece.slug}`}
                            className="flex items-center gap-2 pr-3 pl-1.5 py-1.5 rounded-full bg-[#FAF4EC]/95 hover:bg-white backdrop-blur-md border border-[#E5D5C1] shadow-card transition-colors duration-200 max-w-[180px]"
                          >
                            <img
                              src={piece.images[0] || category.image}
                              alt={piece.name}
                              loading="lazy"
                              className="w-7 h-7 rounded-full object-cover shrink-0 border border-[#D4B894]"
                            />
                            <div className="min-w-0 leading-tight">
                              <p className="text-[10px] font-semibold text-[#2E1B10] truncate">
                                {piece.name}
                              </p>
                              <p className="text-[9px] font-medium text-[#845326]">
                                {formatINR(piece.price)}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Collection Details & Actions Column */}
                  <div
                    className={`lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-4 ${
                      !isEven ? 'lg:order-1' : ''
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#845326]">
                      {category.tagline}
                    </p>

                    <h2 className="font-display text-3xl sm:text-[2.25rem] font-semibold text-[#2E1B10] leading-tight">
                      {category.name}
                    </h2>

                    <p className="font-editorial text-sm sm:text-[15.5px] text-[#432E21]/85 leading-relaxed">
                      {category.description}
                    </p>

                    <div className="pt-3 flex flex-wrap items-center gap-3">
                      <Link
                        to={`/shop?category=${category.slug}`}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#4E2C18] hover:bg-[#361D0F] text-[#FAF5EE] text-xs sm:text-sm font-semibold transition-colors shadow-soft"
                      >
                        <span>Explore {category.name}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>

                      <WhatsAppButton
                        message={`Hello MSP FURNITURES, I would like to explore designs and custom options in your ${category.name} collection.`}
                        label="Enquire"
                        variant="outline"
                        className="rounded-full bg-[#FAF4EC]/70 hover:bg-[#FAF4EC] border-[#D4B894] text-[#2E1B10]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
