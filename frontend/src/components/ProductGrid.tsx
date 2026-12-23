import { Product } from '../types';
import { ProductCard } from './ProductCard';
import { SkeletonCard } from './SkeletonCard';

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  onResetFilters?: () => void;
}

export function ProductGrid({
  products,
  loading = false,
  emptyTitle = 'No furniture pieces matched your search',
  emptyMessage = 'Try clearing filters or explore our custom furniture service to have a piece crafted to your specifications.',
  onResetFilters,
}: ProductGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
        {Array.from({ length: 6 }).map((_, idx) => (
          <SkeletonCard key={idx} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="bg-white border border-[#E5D5C1] rounded-2xl p-10 sm:p-14 text-center max-w-xl mx-auto shadow-card">
        <h3 className="font-display text-2xl font-semibold text-[#2E1B10] mb-2">
          {emptyTitle}
        </h3>
        <p className="font-editorial text-sm text-[#432E21]/80 leading-relaxed mb-6">{emptyMessage}</p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="px-6 py-2.5 rounded-full bg-[#3B2213] hover:bg-[#27150B] text-[#FAF5EE] text-sm font-semibold transition-colors"
          >
            Clear All Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}
