import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  MessageCircle,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useCatalogStore } from '../store/catalogStore';
import { useCartStore } from '../store/cartStore';
import { ProductGrid } from '../components/ProductGrid';
import { SearchBar } from '../components/SearchBar';
import { SeoHead } from '../components/SeoHead';
import { buildGeneralWhatsAppMessage, buildWhatsAppUrl } from '../config/whatsapp';
import { cn, formatINR } from '../utils/format';

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'featured';

const BUDGET_PRESETS = [
  { id: 'all', label: 'All Budgets', min: '', max: '' },
  { id: 'under-25k', label: 'Under ₹25,000', min: '', max: '25000' },
  { id: '25k-60k', label: '₹25,000 – ₹60,000', min: '25000', max: '60000' },
  { id: 'above-60k', label: 'Above ₹60,000', min: '60000', max: '' },
] as const;

export function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);
  const cartItems = useCartStore((s) => s.items);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialFeatured = searchParams.get('featured') === 'true';

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [onlyFeatured, setOnlyFeatured] = useState(initialFeatured);
  const [onlyInStock, setOnlyInStock] = useState(false);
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
    setOnlyInStock(false);
    setSearchParams({}, { replace: true });
  };

  const activeFilterCount =
    (searchQuery.trim() ? 1 : 0) +
    (selectedCategory !== 'all' ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (onlyFeatured ? 1 : 0) +
    (onlyInStock ? 1 : 0);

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
      if (onlyInStock && product.inStock === false) {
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
  }, [products, searchQuery, selectedCategory, minPrice, maxPrice, sortBy, onlyFeatured, onlyInStock]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const whatsappUrl = buildWhatsAppUrl(buildGeneralWhatsAppMessage());

  return (
    <div className="bg-[#FAF4EC] min-h-[calc(100vh-5rem)]">
      <SeoHead
        title={activeCategoryObj ? `${activeCategoryObj.name} — Shop` : 'Shop Solid Wood Furniture'}
        description="Browse handcrafted teakwood sofas, takhts, teapoys, divans, dining sets, beds, cupboards, wardrobes, tables and chairs at MSP FURNITURES."
      />

      {/* Unified Warm Cream Header */}
      <section className="pt-10 sm:pt-14 pb-6 bg-[#FAF4EC]">
        <div className="editorial-container">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#2E1B10] leading-tight">
                {activeCategoryObj ? activeCategoryObj.name : 'All Handcrafted Furniture'}
              </h1>
              {activeCategoryObj && (
                <p className="mt-2.5 font-editorial text-sm sm:text-base text-[#432E21]/80 max-w-2xl leading-relaxed">
                  {activeCategoryObj.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <p className="text-xs font-medium text-[#5B3826] bg-white px-4 py-2 rounded-full border border-[#E5D5C1] shadow-card">
                Showing <span className="font-semibold text-[#2E1B10]">{filteredProducts.length}</span>{' '}
                of {products.length} pieces
              </p>

              {cartCount > 0 && (
                <Link
                  to="/cart"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#3B2213] hover:bg-[#27150B] text-[#FAF5EE] text-xs font-semibold shadow-soft transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#E7BA72]" />
                  <span>
                    View Cart ({cartCount}) · {formatINR(cartSubtotal)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Horizontal Quick-Select Category Pill Strip for fast 1-click filtering */}
          <div className="mt-7 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={cn(
                'shrink-0 px-4 py-2 rounded-full text-xs font-medium transition-colors border',
                selectedCategory === 'all'
                  ? 'bg-[#3B2213] text-[#FAF5EE] border-[#3B2213] shadow-sm'
                  : 'bg-white text-[#432E21] border-[#E5D5C1] hover:border-[#B39360]'
              )}
            >
              All Furniture ({products.length})
            </button>
            {categories.map((cat) => {
              const count = products.filter((p) => p.categorySlug === cat.slug).length;
              const isSelected = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.slug)}
                  className={cn(
                    'shrink-0 px-4 py-2 rounded-full text-xs font-medium transition-colors border',
                    isSelected
                      ? 'bg-[#3B2213] text-[#FAF5EE] border-[#3B2213] shadow-sm'
                      : 'bg-white text-[#432E21] border-[#E5D5C1] hover:border-[#B39360]'
                  )}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pt-2 pb-16 sm:pb-24 bg-[#FAF4EC]">
        <div className="editorial-container">
          {/* Unified Search, Budget Presets & Sort Controls Bar */}
          <div className="bg-white rounded-2xl border border-[#E5D5C1] p-4 shadow-card mb-8 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                className="flex-1 xl:max-w-md"
              />
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="lg:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5D5C1] bg-[#FAF4EC]/60 text-sm font-medium text-[#2E1B10]"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#845326]" />
                <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Quick Budget Presets */}
              <div className="hidden sm:flex items-center gap-1.5 mr-2">
                {BUDGET_PRESETS.map((preset) => {
                  const isActive = minPrice === preset.min && maxPrice === preset.max;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setMinPrice(preset.min);
                        setMaxPrice(preset.max);
                      }}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-medium transition-colors border',
                        isActive
                          ? 'bg-[#F3E2CD] text-[#3B2213] border-[#C89B5B]'
                          : 'bg-[#FAF4EC]/60 text-[#432E21]/80 border-[#E5D5C1] hover:bg-[#FAF4EC]'
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="text-xs font-medium text-[#5B3826]">
                  Sort by:
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="px-3.5 py-2 rounded-xl border border-[#E5D5C1] bg-[#FAF4EC]/40 text-xs sm:text-sm text-[#2E1B10] focus:outline-none focus:border-[#5B3826]"
                >
                  <option value="featured">Featured First</option>
                  <option value="newest">Newest Designs</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4B894] bg-[#FAF4EC] hover:bg-[#F3E2CD] text-xs font-semibold text-[#5B3826] transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Sticky Sidebar Filters */}
            <aside
              className={cn(
                'lg:col-span-3 lg:sticky lg:top-24 bg-white rounded-2xl border border-[#E5D5C1] p-5 shadow-card space-y-6',
                mobileFiltersOpen ? 'block' : 'hidden lg:block'
              )}
            >
              {/* Categories */}
              <div>
                <h2 className="font-display text-xl font-semibold text-[#2E1B10] mb-3">
                  Categories
                </h2>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('all')}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-xl text-sm transition-colors flex items-center justify-between',
                      selectedCategory === 'all'
                        ? 'bg-[#3B2213] text-[#FAF5EE] font-medium'
                        : 'text-[#432E21] hover:bg-[#FAF4EC]'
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
                          'w-full text-left px-3 py-2 rounded-xl text-sm transition-colors flex items-center justify-between',
                          active
                            ? 'bg-[#3B2213] text-[#FAF5EE] font-medium'
                            : 'text-[#432E21] hover:bg-[#FAF4EC]'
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
              <div className="pt-5 border-t border-[#EAE0D0]">
                <h2 className="font-display text-xl font-semibold text-[#2E1B10] mb-3">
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
                      className="w-full px-3 py-2 rounded-xl border border-[#E5D5C1] bg-[#FAF4EC]/40 text-sm text-[#2E1B10] focus:outline-none focus:border-[#5B3826]"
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
                      className="w-full px-3 py-2 rounded-xl border border-[#E5D5C1] bg-[#FAF4EC]/40 text-sm text-[#2E1B10] focus:outline-none focus:border-[#5B3826]"
                    />
                  </div>
                </div>
              </div>

              {/* Availability & Featured Checkboxes */}
              <div className="pt-5 border-t border-[#EAE0D0] space-y-3">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyFeatured}
                    onChange={(e) => setOnlyFeatured(e.target.checked)}
                    className="w-4 h-4 rounded border-walnut/40 text-walnut focus:ring-gold"
                  />
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2E1B10]">
                    <Sparkles className="w-3.5 h-3.5 text-[#845326]" />
                    Featured Pieces Only
                  </span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="w-4 h-4 rounded border-walnut/40 text-walnut focus:ring-gold"
                  />
                  <span className="text-sm font-medium text-[#2E1B10]">
                    Ready to Order (In Stock)
                  </span>
                </label>
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="w-full py-2.5 rounded-full border border-[#D4B894] bg-[#FAF4EC] hover:bg-[#F3E2CD] text-xs font-semibold text-[#5B3826] transition-colors"
                >
                  Reset All Filters
                </button>
              )}

              {/* Quick Custom Order Concierge Box */}
              <div className="rounded-xl bg-[#FAF4EC] border border-[#E5D5C1] p-4 space-y-2.5">
                <p className="font-display text-lg font-semibold text-[#2E1B10] leading-snug">
                  Need Custom Dimensions?
                </p>
                <p className="text-xs text-[#432E21]/80 leading-relaxed">
                  Share room measurements or preferred wood polish for a bespoke workshop quote.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    to="/custom-furniture"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3826] hover:text-[#2E1B10]"
                  >
                    <span>Custom Order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <span className="text-[#D4B894]">·</span>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#256D4B] hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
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
    </div>
  );
}
