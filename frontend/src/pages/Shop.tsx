import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useCatalogStore } from '../store/catalogStore';
import { ProductGrid } from '../components/ProductGrid';
import { SearchBar } from '../components/SearchBar';
import { SeoHead } from '../components/SeoHead';
import { cn } from '../utils/format';

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'featured';

export function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);

  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialFeatured = searchParams.get('featured') === 'true';

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [onlyFeatured, setOnlyFeatured] = useState(initialFeatured);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync URL query params when navigating from Navbar/Category cards/Global Search
  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSearchQuery(searchParams.get('search') || '');
    setOnlyFeatured(searchParams.get('featured') === 'true');
  }, [searchParams]);

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next, { replace: true });
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('featured');
    setOnlyFeatured(false);
    setSearchParams({}, { replace: true });
  };

  const activeFilterCount =
    (searchQuery.trim() ? 1 : 0) +
    (selectedCategory !== 'all' ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (onlyFeatured ? 1 : 0);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Infinity;

    const list = products.filter((product) => {
      if (selectedCategory !== 'all' && product.categorySlug !== selectedCategory) {
        return false;
      }
      if (onlyFeatured && !product.featured) {
        return false;
      }
      if (product.price < min || product.price > max) {
        return false;
      }
      if (query) {
        const haystack = `${product.name} ${product.category} ${product.material} ${product.shortDescription}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        sorted.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
      case 'featured':
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
        break;
    }

    return sorted;
  }, [products, searchQuery, selectedCategory, minPrice, maxPrice, sortBy, onlyFeatured]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  return (
    <>
      <SeoHead
        title={activeCategoryObj ? `${activeCategoryObj.name} — Shop` : 'Shop Solid Wood Furniture'}
        description="Browse handcrafted teakwood sofas, takhts, teapoys, divans, dining sets, beds, cupboards, wardrobes, tables and chairs at MSP FURNITURES."
      />

      {/* Page Header */}
      <section className="bg-beige/55 border-b border-beige py-12 sm:py-16">
        <div className="editorial-container">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
            Furniture Catalog
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-chocolate">
                {activeCategoryObj ? activeCategoryObj.name : 'All Handcrafted Furniture'}
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-chocolate/75 max-w-2xl leading-relaxed">
                {activeCategoryObj
                  ? activeCategoryObj.description
                  : 'Explore our complete showroom catalog. Prices shown are indicative sample prices in INR—custom dimensions and wood polishes are available on request.'}
              </p>
            </div>
            <p className="text-xs font-medium text-walnut bg-white px-4 py-2 rounded-full border border-beige shrink-0">
              Showing <span className="font-semibold">{filteredProducts.length}</span> of{' '}
              {products.length} pieces
            </p>
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-14 bg-cream">
        <div className="editorial-container">
          {/* Top Search & Sort Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                className="flex-1 max-w-md"
              />
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="lg:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-beige bg-white text-sm font-medium text-chocolate"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="sort-select" className="text-xs font-medium text-chocolate/70">
                Sort by:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3.5 py-2.5 rounded-lg border border-beige bg-white text-sm text-chocolate focus:outline-none focus:border-walnut"
              >
                <option value="featured">Featured First</option>
                <option value="newest">Newest Designs</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-walnut/25 bg-white hover:bg-beige/60 text-xs font-medium text-walnut transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Sidebar Filters */}
            <aside
              className={cn(
                'lg:col-span-3 bg-white rounded-xl border border-beige p-6 shadow-card space-y-7',
                mobileFiltersOpen ? 'block' : 'hidden lg:block'
              )}
            >
              {/* Categories */}
              <div>
                <h2 className="font-serif text-lg font-semibold text-chocolate mb-3.5">
                  Categories
                </h2>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('all')}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center justify-between',
                      selectedCategory === 'all'
                        ? 'bg-walnut text-cream font-medium'
                        : 'text-chocolate/80 hover:bg-beige/50'
                    )}
                  >
                    <span>All Furniture</span>
                    <span className="text-xs opacity-75">{products.length}</span>
                  </button>
                  {categories.map((cat) => {
                    const count = products.filter((p) => p.categorySlug === cat.slug).length;
                    const active = selectedCategory === cat.slug;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryChange(cat.slug)}
                        className={cn(
                          'w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center justify-between',
                          active
                            ? 'bg-walnut text-cream font-medium'
                            : 'text-chocolate/80 hover:bg-beige/50'
                        )}
                      >
                        <span>{cat.name}</span>
                        <span className="text-xs opacity-75">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Filter */}
              <div className="pt-5 border-t border-beige">
                <h2 className="font-serif text-lg font-semibold text-chocolate mb-3.5">
                  Price Range (INR)
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="min-price"
                      className="block text-[11px] uppercase tracking-wider text-chocolate/65 mb-1"
                    >
                      Min (₹)
                    </label>
                    <input
                      id="min-price"
                      type="number"
                      min={0}
                      step={1000}
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      placeholder="15000"
                      className="w-full px-3 py-2 rounded-md border border-beige bg-cream/40 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="max-price"
                      className="block text-[11px] uppercase tracking-wider text-chocolate/65 mb-1"
                    >
                      Max (₹)
                    </label>
                    <input
                      id="max-price"
                      type="number"
                      min={0}
                      step={1000}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder="150000"
                      className="w-full px-3 py-2 rounded-md border border-beige bg-cream/40 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                  </div>
                </div>
              </div>

              {/* Featured Filter */}
              <div className="pt-5 border-t border-beige">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyFeatured}
                    onChange={(e) => setOnlyFeatured(e.target.checked)}
                    className="w-4 h-4 rounded border-walnut/40 text-walnut focus:ring-gold"
                  />
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-chocolate">
                    <Sparkles className="w-3.5 h-3.5 text-gold-dark" />
                    Featured Pieces Only
                  </span>
                </label>
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="w-full py-2.5 rounded-md border border-walnut/30 text-xs font-medium text-walnut hover:bg-beige/60 transition-colors"
                >
                  Reset All Filters
                </button>
              )}
            </aside>

            {/* Product Grid */}
            <div className="lg:col-span-9">
              <ProductGrid
                products={filteredProducts}
                onResetFilters={handleClearFilters}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
