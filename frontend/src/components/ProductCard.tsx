import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, Heart, Minus, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { formatINR, cn } from '../utils/format';
import { buildCartKey, useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useToastStore } from '../store/toastStore';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product }: ProductCardProps) {
  const navigate = useNavigate();
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const isWishlisted = useWishlistStore((s) =>
    s.items.some((item) => item.id === product.id)
  );
  const showToast = useToastStore((s) => s.showToast);
  const isOutOfStock = product.inStock === false;

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const activeColor = product.colors[selectedColorIdx] || product.colors[0];

  const expectedKey = buildCartKey(product.id, activeColor?.name);
  const matchingCartItem = cartItems.find((item) => item.cartKey === expectedKey);
  const totalProductQty = cartItems
    .filter((item) => item.product.id === product.id)
    .reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = () => {
    if (isOutOfStock) {
      showToast({
        title: 'Currently Out of Stock',
        description: 'Contact us or request a custom order for this design.',
        type: 'warning',
      });
      return;
    }

    addItem(product, 1, activeColor?.name);
    showToast({
      title: 'Added to Cart',
      description: `${product.name}${activeColor ? ` (${activeColor.name})` : ''} added to your cart.`,
      type: 'success',
    });
  };

  const handleOrderNow = () => {
    if (isOutOfStock) {
      navigate(`/custom-furniture`);
      return;
    }

    if (!matchingCartItem) {
      addItem(product, 1, activeColor?.name);
    }
    navigate('/checkout');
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
    <article className="group h-full bg-white rounded-2xl border border-[#E5D5C1] shadow-card hover:shadow-elevated hover:border-[#C89B5B]/75 transition-all duration-200 flex flex-col overflow-hidden">
      {/* Image Container */}
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F3E2CD]/40">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Subtle Single Status Badge */}
        <div className="absolute top-3 left-3 pointer-events-none">
          {isOutOfStock ? (
            <span className="px-2.5 py-1 rounded-full bg-red-900/90 text-white text-[10px] font-medium uppercase tracking-wider backdrop-blur-sm">
              Out of Stock
            </span>
          ) : product.bestseller ? (
            <span className="px-2.5 py-1 rounded-full bg-[#302017]/90 text-[#FAF5EE] text-[10px] font-medium uppercase tracking-wider backdrop-blur-sm">
              Bestseller
            </span>
          ) : product.customizable ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF4EC]/95 text-[#5B3826] text-[10px] font-medium uppercase tracking-wider border border-[#E5D5C1] backdrop-blur-sm">
              <Sparkles className="w-2.5 h-2.5 text-[#B39360]" />
              Custom Sizes
            </span>
          ) : null}
        </div>

        {/* Wishlist Toggle */}
        <div className="absolute top-3 right-3">
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={
              isWishlisted
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            className={cn(
              'w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-200 backdrop-blur-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-gold',
              isWishlisted
                ? 'bg-[#3B2213] text-[#FAF5EE]'
                : 'bg-white/90 text-[#2E1B10] hover:bg-[#3B2213] hover:text-[#FAF5EE]'
            )}
          >
            <Heart className={cn('w-4 h-4', isWishlisted && 'fill-current')} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col">
        <div className="mb-1 flex items-center justify-between gap-2">
          <Link
            to={`/shop?category=${product.categorySlug}`}
            className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#845326] hover:text-[#2E1B10] transition-colors"
          >
            {product.category}
          </Link>
          <Link
            to={`/product/${product.slug}`}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5B3826] hover:text-[#2E1B10]"
          >
            <Eye className="w-3 h-3" />
            <span>Specs</span>
          </Link>
        </div>

        <Link to={`/product/${product.slug}`} className="group/title">
          <h3 className="font-display text-xl font-semibold text-[#2E1B10] group-hover/title:text-[#7D3F1C] transition-colors line-clamp-2 leading-snug">
            {product.name}
          </h3>
        </Link>

        {/* Key craft metadata for fast comparison */}
        <p className="mt-1.5 text-xs font-medium text-[#5B3826]/80 truncate">
          {product.material}
          {product.dimensions ? ` · ${product.dimensions}` : ''}
        </p>

        {/* Selectable Finish Swatches */}
        {product.colors.length > 0 && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#432E21]/75 truncate">
              Finish: <strong className="font-medium text-[#2E1B10]">{activeColor?.name}</strong>
            </span>
            <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Select finish">
              {product.colors.slice(0, 4).map((color, idx) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setSelectedColorIdx(idx)}
                  aria-label={`Select ${color.name} finish`}
                  aria-pressed={idx === selectedColorIdx}
                  title={color.name}
                  className={cn(
                    'w-4 h-4 rounded-full border transition-transform',
                    idx === selectedColorIdx
                      ? 'ring-2 ring-[#7D3F1C] ring-offset-1 scale-110 border-[#2E1B10]'
                      : 'border-chocolate/25 hover:scale-105'
                  )}
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Price & Fast Ordering Actions */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 mb-3 pt-3 border-t border-[#EAE0D0]">
            <div>
              <span className="text-xl font-bold text-[#2E1B10] tracking-tight">
                {formatINR(product.price)}
              </span>
              {isOutOfStock && (
                <span className="ml-2 text-[11px] font-medium text-red-800">Unavailable</span>
              )}
            </div>

            {totalProductQty > 0 && matchingCartItem ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF4EC] border border-[#D4B894] px-2 py-0.5">
                <button
                  type="button"
                  onClick={() =>
                    updateQuantity(matchingCartItem.cartKey, matchingCartItem.quantity - 1)
                  }
                  aria-label={`Decrease quantity for ${product.name}`}
                  className="p-1 text-[#5B3826] hover:text-[#2E1B10]"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-xs font-semibold text-[#2E1B10] min-w-[16px] text-center">
                  {matchingCartItem.quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateQuantity(matchingCartItem.cartKey, matchingCartItem.quantity + 1)
                  }
                  aria-label={`Increase quantity for ${product.name}`}
                  className="p-1 text-[#5B3826] hover:text-[#2E1B10]"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            ) : totalProductQty > 0 ? (
              <Link
                to="/cart"
                className="text-[11px] font-semibold text-[#7D3F1C] hover:underline"
              >
                In Cart ({totalProductQty}) →
              </Link>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-[#3B2213] hover:bg-[#27150B] disabled:opacity-50 text-[#FAF5EE] text-xs font-semibold transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              onClick={handleOrderNow}
              className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-full bg-[#F3E2CD] hover:bg-[#E9CEAA] border border-[#D4B894] text-[#2E1B10] text-xs font-semibold transition-colors"
            >
              <span>{isOutOfStock ? 'Custom Order' : 'Order Now'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
