import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  Info,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Sliders,
} from 'lucide-react';
import { useCatalogStore } from '../store/catalogStore';
import { ProductCard } from '../components/ProductCard';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { SeoHead } from '../components/SeoHead';
import { formatINR, cn } from '../utils/format';
import { buildProductWhatsAppMessage } from '../config/whatsapp';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useToastStore } from '../store/toastStore';
import { useRecentlyViewedStore } from '../store/recentlyViewedStore';
import { CustomizationSelection } from '../types';

const WOOD_TYPES = [
  'Seasoned Nilambur Teakwood',
  'CP Teakwood',
  'Solid Sheesham (Indian Rosewood)',
  'Walnut-Finished Hardwood',
];

export function ProductDetails() {
  const { slug } = useParams<{ slug: string }>();
  const products = useCatalogStore((s) => s.products);
  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [showCustomOptions, setShowCustomOptions] = useState(false);
  const [preferredDimensions, setPreferredDimensions] = useState('');
  const [woodType, setWoodType] = useState('');
  const [finishColor, setFinishColor] = useState('');
  const [customNotes, setCustomNotes] = useState('');

  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const isWishlisted = useWishlistStore((s) =>
    product ? s.items.some((item) => item.id === product.id) : false
  );
  const showToast = useToastStore((s) => s.showToast);
  const addViewed = useRecentlyViewedStore((s) => s.addViewed);

  useEffect(() => {
    if (product) {
      setActiveImageIdx(0);
      setSelectedColor(product.colors[0]?.name || '');
      setQuantity(1);
      setShowCustomOptions(false);
      setPreferredDimensions('');
      setWoodType('');
      setFinishColor('');
      setCustomNotes('');
      addViewed(product.id);
    }
  }, [product, addViewed]);

  if (!product) {
    return (
      <div className="section-padding bg-cream">
        <div className="editorial-container text-center max-w-lg mx-auto bg-white p-10 rounded-2xl border border-beige shadow-card">
          <h1 className="font-serif text-3xl font-semibold text-chocolate mb-3">
            Furniture Piece Not Found
          </h1>
          <p className="text-sm text-chocolate/75 mb-6">
            The item you are looking for may have moved or is currently unavailable in our sample catalog.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut text-cream text-sm font-medium hover:bg-chocolate transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Shop</span>
          </Link>
        </div>
      </div>
    );
  }

  const customizationPayload: CustomizationSelection | undefined =
    preferredDimensions || woodType || finishColor || customNotes
      ? {
          preferredDimensions: preferredDimensions || undefined,
          woodType: woodType || undefined,
          finishColor: finishColor || undefined,
          customNotes: customNotes || undefined,
        }
      : undefined;

  const relatedProducts = products.filter(
    (p) => p.categorySlug === product.categorySlug && p.id !== product.id
  ).slice(0, 3);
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
    addItem(product, quantity, selectedColor, customizationPayload);
    showToast({
      title: 'Added to Cart',
      description: `${quantity} × ${product.name} (${selectedColor})`,
      type: 'success',
    });
  };

  const handleWishlist = () => {
    const added = toggleWishlist(product);
    showToast({
      title: added ? 'Saved to Wishlist' : 'Removed from Wishlist',
      description: product.name,
      type: added ? 'success' : 'info',
    });
  };

  const whatsappMessage = buildProductWhatsAppMessage(
    product,
    quantity,
    selectedColor,
    customizationPayload
  );

  return (
    <>
      <SeoHead title={product.name} description={product.shortDescription} />

      <section className="py-8 sm:py-12 bg-cream">
        <div className="editorial-container">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-chocolate/65 mb-8">
            <Link to="/" className="hover:text-walnut">
              Home
            </Link>
            <span>/</span>
            <Link to="/shop" className="hover:text-walnut">
              Shop
            </Link>
            <span>/</span>
            <Link to={`/shop?category=${product.categorySlug}`} className="hover:text-walnut">
              {product.category}
            </Link>
            <span>/</span>
            <span className="text-chocolate font-medium">{product.name}</span>
          </nav>

          {/* Main Product Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Image Gallery */}
            <div className="lg:col-span-7 space-y-4">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-beige shadow-card">
                <img
                  src={product.images[activeImageIdx] || product.images[0]}
                  alt={`${product.name} view ${activeImageIdx + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>

              {product.images.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {product.images.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={cn(
                        'w-24 h-20 rounded-xl overflow-hidden border-2 transition-all shrink-0 bg-white',
                        activeImageIdx === idx
                          ? 'border-walnut shadow-sm scale-[1.02]'
                          : 'border-beige opacity-75 hover:opacity-100'
                      )}
                      aria-label={`View image ${idx + 1} of ${product.name}`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details & Purchase / Enquiry Controls */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-6">
              <div>
                <Link
                  to={`/shop?category=${product.categorySlug}`}
                  className="inline-block text-xs font-semibold uppercase tracking-[0.18em] text-gold-dark hover:text-walnut mb-2"
                >
                  {product.category}
                </Link>
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate leading-tight">
                  {product.name}
                </h1>
              </div>

              {/* Price & Pricing Disclaimer */}
              <div className="pb-5 border-b border-beige space-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-semibold text-chocolate">
                    {formatINR(product.price)}
                  </span>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-beige/80 text-walnut">
                    Indicative Sample Price
                  </span>
                </div>
                <p className="flex items-start gap-2 text-xs text-chocolate/70 leading-relaxed">
                  <Info className="w-3.5 h-3.5 text-gold-dark shrink-0 mt-0.5" />
                  <span>
                    Standard showroom pricing is indicative. Confirmed quotations are provided
                    based on wood grade, polish, and custom dimensions.
                  </span>
                </p>
              </div>

              <p className="text-sm sm:text-base text-chocolate/80 leading-relaxed">
                {product.fullDescription}
              </p>

              {/* Specifications */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-beige text-sm">
                <div>
                  <span className="block text-[11px] uppercase tracking-wider text-chocolate/55 mb-1">
                    Wood & Material
                  </span>
                  <span className="font-medium text-chocolate">{product.material}</span>
                </div>
                <div>
                  <span className="block text-[11px] uppercase tracking-wider text-chocolate/55 mb-1">
                    Standard Dimensions
                  </span>
                  <span className="font-medium text-chocolate">{product.dimensions}</span>
                </div>
              </div>

              {/* Finish / Colour Selector */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-chocolate/75">
                    Available Wood Finishes
                  </span>
                  <span className="text-xs font-medium text-walnut">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.colors.map((color) => {
                    const active = selectedColor === color.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color.name)}
                        className={cn(
                          'inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-all',
                          active
                            ? 'border-walnut bg-cream text-chocolate ring-1 ring-walnut'
                            : 'border-beige bg-white text-chocolate/80 hover:border-walnut/40'
                        )}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-chocolate/20 flex items-center justify-center"
                          style={{ backgroundColor: color.hex }}
                        >
                          {active && <Check className="w-2.5 h-2.5 text-white" />}
                        </span>
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Customizable Furniture Options */}
              {product.customizable && (
                <div className="rounded-xl border border-beige bg-cream/60 p-4">
                  <button
                    type="button"
                    onClick={() => setShowCustomOptions((prev) => !prev)}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-walnut">
                      <Sliders className="w-4 h-4 text-gold-dark" />
                      <span>Customize Dimensions, Wood & Finish</span>
                    </span>
                    <span className="text-xs font-medium text-walnut underline">
                      {showCustomOptions ? 'Hide' : 'Optional'}
                    </span>
                  </button>

                  {showCustomOptions && (
                    <div className="mt-4 pt-4 border-t border-beige space-y-3">
                      <div>
                        <label
                          htmlFor="custom-dims"
                          className="block text-xs font-medium text-chocolate mb-1"
                        >
                          Preferred Dimensions (L × W × H)
                        </label>
                        <input
                          id="custom-dims"
                          type="text"
                          value={preferredDimensions}
                          onChange={(e) => setPreferredDimensions(e.target.value)}
                          placeholder={`e.g. ${product.dimensions}`}
                          className="w-full px-3 py-2 rounded-md border border-beige bg-white text-xs text-chocolate focus:outline-none focus:border-walnut"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="custom-wood"
                          className="block text-xs font-medium text-chocolate mb-1"
                        >
                          Preferred Wood Type
                        </label>
                        <select
                          id="custom-wood"
                          value={woodType}
                          onChange={(e) => setWoodType(e.target.value)}
                          className="w-full px-3 py-2 rounded-md border border-beige bg-white text-xs text-chocolate focus:outline-none focus:border-walnut"
                        >
                          <option value="">Keep standard ({product.material})</option>
                          {WOOD_TYPES.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="custom-finish"
                          className="block text-xs font-medium text-chocolate mb-1"
                        >
                          Custom Polish / Upholstery Colour
                        </label>
                        <input
                          id="custom-finish"
                          type="text"
                          value={finishColor}
                          onChange={(e) => setFinishColor(e.target.value)}
                          placeholder="e.g. Matte walnut polish with beige linen fabric"
                          className="w-full px-3 py-2 rounded-md border border-beige bg-white text-xs text-chocolate focus:outline-none focus:border-walnut"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="custom-notes"
                          className="block text-xs font-medium text-chocolate mb-1"
                        >
                          Custom Design Requirements
                        </label>
                        <textarea
                          id="custom-notes"
                          rows={2}
                          value={customNotes}
                          onChange={(e) => setCustomNotes(e.target.value)}
                          placeholder="Any carving detail, storage modification, or layout notes..."
                          className="w-full px-3 py-2 rounded-md border border-beige bg-white text-xs text-chocolate focus:outline-none focus:border-walnut"
                        />
                      </div>

                      <p className="text-[11px] text-chocolate/65 flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 text-gold-dark shrink-0" />
                        <span>
                          Custom options are included in your Cart & WhatsApp quote request.
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Quantity & Action Buttons */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-md border border-beige bg-cream/50">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="p-3 text-chocolate hover:text-walnut transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-semibold text-chocolate min-w-[2.5rem] text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="p-3 text-chocolate hover:text-walnut transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-50 text-cream text-sm font-medium transition-colors shadow-sm"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleWishlist}
                    aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    className={cn(
                      'p-3.5 rounded-md border transition-colors',
                      isWishlisted
                        ? 'border-walnut bg-walnut text-cream'
                        : 'border-beige bg-white text-chocolate hover:bg-beige/60'
                    )}
                  >
                    <Heart className={cn('w-4 h-4', isWishlisted && 'fill-current')} />
                  </button>
                </div>

                <WhatsAppButton
                  message={whatsappMessage}
                  label="Enquire on WhatsApp"
                  variant="primary"
                  size="lg"
                  fullWidth
                />
              </div>
            </div>
          </div>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <div className="mt-20 pt-14 border-t border-beige">
              <div className="flex items-end justify-between mb-8">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-dark mb-1">
                    Similar Craftsmanship
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
                    Related {product.category}
                  </h2>
                </div>
                <Link
                  to={`/shop?category=${product.categorySlug}`}
                  className="text-sm font-medium text-walnut hover:underline"
                >
                  View Category
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                {relatedProducts.map((rel, idx) => (
                  <ProductCard key={rel.id} product={rel} index={idx} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
