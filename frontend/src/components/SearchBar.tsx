import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCatalogStore } from '../store/catalogStore';
import { formatINR } from '../utils/format';

interface SearchBarInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search sofas, beds, dining sets, takht...',
  className = '',
}: SearchBarInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="w-4 h-4 text-walnut/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search furniture products"
        className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-beige bg-white text-sm text-chocolate placeholder:text-chocolate/45 focus:outline-none focus:border-walnut focus:ring-1 focus:ring-walnut transition-colors"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-chocolate/50 hover:text-chocolate"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(trimmed) ||
        p.category.toLowerCase().includes(trimmed) ||
        p.material.toLowerCase().includes(trimmed) ||
        p.shortDescription.toLowerCase().includes(trimmed)
    ).slice(0, 6);
  }, [query, products]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    onClose();
    navigate(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : '/shop');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-chocolate/60 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-cream rounded-2xl border border-beige shadow-elevated overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Search MSP FURNITURES catalog"
          >
            <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 border-b border-beige bg-white">
              <Search className="w-5 h-5 text-walnut shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Teakwood Sofas, Takht, Dining Sets, Wardrobes..."
                className="flex-1 bg-transparent text-chocolate placeholder:text-chocolate/45 text-base focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="p-1 text-chocolate/50 hover:text-chocolate"
                  aria-label="Clear search query"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-2.5 py-1 text-xs font-medium text-chocolate/70 hover:text-chocolate border border-beige rounded"
              >
                ESC
              </button>
            </form>

            <div className="p-5 max-h-[65vh] overflow-y-auto">
              {!query.trim() ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-walnut/75 mb-3">
                    Browse Popular Categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/shop?category=${cat.slug}`}
                        onClick={onClose}
                        className="px-3.5 py-2 rounded-full bg-white border border-beige text-xs font-medium text-chocolate hover:border-walnut hover:bg-beige/50 transition-colors"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : results.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-walnut/75 mb-2">
                    Matching Furniture ({results.length})
                  </p>
                  {results.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      onClick={onClose}
                      className="flex items-center gap-4 p-2.5 rounded-xl bg-white hover:bg-beige/40 border border-beige/70 transition-colors group"
                    >
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="w-16 h-12 rounded-lg object-cover shrink-0 bg-beige"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-gold-dark font-medium">
                          {item.category}
                        </p>
                        <h4 className="font-serif text-base font-medium text-chocolate group-hover:text-walnut truncate">
                          {item.name}
                        </h4>
                      </div>
                      <span className="text-sm font-semibold text-chocolate shrink-0">
                        {formatINR(item.price)}
                      </span>
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="mt-3 w-full py-2.5 rounded-lg bg-walnut hover:bg-chocolate text-cream text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>View all results in Shop</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="font-serif text-lg text-chocolate mb-1">
                    No matching items found for "{query}"
                  </p>
                  <p className="text-xs text-chocolate/65 mb-4">
                    Looking for a bespoke piece? Share your requirements with our craftsmen.
                  </p>
                  <Link
                    to="/custom-furniture"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-walnut text-cream text-xs font-medium hover:bg-chocolate transition-colors"
                  >
                    Request Custom Furniture
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
