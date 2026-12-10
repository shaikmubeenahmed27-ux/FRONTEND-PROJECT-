import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { Product } from '../types';
import { formatINR, cn } from '../utils/format';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useToastStore } from '../store/toastStore';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const isWishlisted = useWishlistStore((s) =>
    s.items.some((item) => item.id === product.id)
  );
  const showToast = useToastStore((s) => s.showToast);
  const isOutOfStock = product.inStock === false;

  const handleAddToCart = () => {
    if (isOutOfStock) {
      showToast({
        title: 'Currently Out of Stock',
        description: 'Contact us or request a custom order for this design.',
        type: 'warning',
      });
      return;
    }

    addItem(product, 1, product.colors[0]?.name);
    showToast({
      title: 'Added to Cart',
      description: `${product.name} has been added to your shopping cart.`,
      type: 'success',
    });
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const added = toggleWishlist(product);
    showToast({
      title: added ? 'Saved to Wishlist' : 'Removed from Wishlist',
      description: product.name,
      type: added ? 'success' : 'info',
    });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.24) }}
      className="group bg-white rounded-xl border border-beige/90 shadow-card hover:shadow-elevated transition-all duration-300 flex flex-col overflow-hidden"
    >
      {/* Image Container */}
      <div className="relative aspect-[4/3] overflow-hidden bg-beige/40">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Subtle Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          {isOutOfStock && (
            <span className="px-2.5 py-1 rounded-full bg-red-900/90 text-white text-[10px] font-medium uppercase tracking-wider backdrop-blur-sm">
              Out of Stock
            </span>
          )}
          {product.bestseller && !isOutOfStock && (
            <span className="px-2.5 py-1 rounded-full bg-chocolate/90 text-cream text-[10px] font-medium uppercase tracking-wider backdrop-blur-sm">
              Bestseller
            </span>
          )}
          {product.customizable && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cream/95 text-walnut text-[10px] font-medium uppercase tracking-wider border border-beige backdrop-blur-sm">
              <Sparkles className="w-2.5 h-2.5 text-gold" />
              Custom Sizes
            </span>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          className={cn(
            'absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 backdrop-blur-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-gold',
            isWishlisted
              ? 'bg-walnut text-cream'
              : 'bg-white/90 text-chocolate hover:bg-walnut hover:text-cream'
          )}
        >
          <Heart className={cn('w-4 h-4', isWishlisted && 'fill-current')} />
        </button>
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <Link
            to={`/shop?category=${product.categorySlug}`}
            className="text-[11px] font-medium uppercase tracking-[0.14em] text-gold-dark hover:text-walnut transition-colors"
          >
            {product.category}
          </Link>
        </div>

        <Link to={`/product/${product.slug}`} className="group/title">
          <h3 className="font-serif text-lg font-semibold text-chocolate group-hover/title:text-walnut transition-colors line-clamp-2 leading-snug">
            {product.name}
          </h3>
        </Link>

        <p className="mt-2 text-xs text-chocolate/70 line-clamp-2 leading-relaxed">
          {product.shortDescription}
        </p>

        {/* Price & Actions */}
        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between mb-3.5">
            <div>
              <span className="text-lg font-semibold text-chocolate tracking-tight">
                {formatINR(product.price)}
              </span>
              <span className="ml-1.5 text-[11px] text-chocolate/55">
                {isOutOfStock ? 'Unavailable' : 'INR'}
              </span>
            </div>
            <div className="flex items-center gap-1" title="Available wood finishes">
              {product.colors.slice(0, 3).map((color) => (
                <span
                  key={color.name}
                  className="w-3 h-3 rounded-full border border-chocolate/20"
                  style={{ backgroundColor: color.hex }}
                  title={color.name}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to={`/product/${product.slug}`}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md border border-walnut/25 text-xs font-medium text-chocolate hover:bg-beige/60 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Details</span>
            </Link>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-50 text-cream text-xs font-medium transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
