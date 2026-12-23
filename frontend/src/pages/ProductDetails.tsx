import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Heart,
  Image as ImageIcon,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Sliders,
} from 'lucide-react';
import { useCatalogStore } from '../store/catalogStore';
import { ProductCard } from '../components/ProductCard';
import { Furniture3DViewer } from '../components/Furniture3DViewer';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { SeoHead } from '../components/SeoHead';
import { formatINR, cn } from '../utils/format';
import { buildProductWhatsAppMessage } from '../config/whatsapp';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useToastStore } from '../store/toastStore';
import { CustomizationSelection } from '../types';

const WOOD_TYPES = [
  'Seasoned Nilambur Teakwood',
  'CP Teakwood',
  'Solid Sheesham (Indian Rosewood)',
  'Walnut-Finished Hardwood',
];

export function ProductDetails() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const products = useCatalogStore((s) => s.products);
  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const initial3D = searchParams.get('view') === '3d';
  const [viewMode, setViewMode] = useState<'photos' | '3d'>(initial3D ? '3d' : 'photos');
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

  useEffect(() => {
    setViewMode(searchParams.get('view') === '3d' ? '3d' : 'photos');
  }, [searchParams]);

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
    }
  }, [product]);

  if (!product) {
    return (
      <div className="section-padding bg-[#FAF4EC]">
        <div className="editorial-container text-center max-w-lg mx-auto bg-white p-10 rounded-3xl border border-[#E5D5C1] shadow-card">
          <h1 className="font-display text-3xl font-semibold text-[#2E1B10] mb-3">
            Furniture Piece Not Found
          </h1>
          <p className="text-sm text-[#432E21]/75 mb-6">
            The item you are looking for may have moved or is currently unavailable.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#3B2213] text-[#FAF5EE] text-sm font-medium hover:bg-[#27150B] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Shop</span>
          </Link>
        </div>
      </div>
    );
  }

  const activeColorObj =
    product.colors.find((c) => c.name === selectedColor) || product.colors[0];

  const customizationPayload: CustomizationSelection | undefined =
    preferredDimensions || woodType || finishColor || customNotes
      ? {
          preferredDimensions: preferredDimensions || undefined,
          woodType: woodType || undefined,
          finishColor: finishColor || undefined,
          customNotes: customNotes || undefined,
        }
      : undefined;

  const relatedProducts = products
    .filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, 3);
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

  const handleOrderNow = () => {
    if (isOutOfStock) {
      navigate('/custom-furniture');
      return;
    }
    addItem(product, quantity, selectedColor, customizationPayload);
    navigate('/checkout');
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
    <div className="bg-[#FAF4EC]">
      <SeoHead title={product.name} description={product.shortDescription} />

      <section className="py-8 sm:py-12 bg-[#FAF4EC]">
        <div className="editorial-container">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-chocolate/65 mb-7"
          >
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
            <span className="text-[#2E1B10] font-medium">{product.name}</span>
          </nav>

          {/* Main Product Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Image Gallery + Interactive 3D Viewer Stage */}
            <div className="lg:col-span-7 space-y-4">
              {/* View Switcher Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E5D5C1] p-1 shadow-card">
                  <button
                    type="button"
                    onClick={() => setViewMode('photos')}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors',
                      viewMode === 'photos'
                        ? 'bg-[#3B2213] text-[#FAF5EE]'
                        : 'text-[#432E21] hover:bg-[#FAF4EC]'
                    )}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>
                      {product.images.length <= 1 ? 'Product Photo' : `Photos (${product.images.length})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('3d')}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors',
                      viewMode === '3d'
                        ? 'bg-[#3B2213] text-[#FAF5EE]'
                        : 'text-[#432E21] hover:bg-[#FAF4EC]'
                    )}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>3D Interactive View</span>
                  </button>
                </div>

                {viewMode === '3d' && activeColorObj && (
                  <span className="text-xs font-medium text-[#5B3826] bg-white px-3.5 py-1.5 rounded-full border border-[#E5D5C1]">
                    Finish Preview: <strong>{activeColorObj.name}</strong>
                  </span>
                )}
              </div>

              {viewMode === '3d' ? (
                <Furniture3DViewer
                  product={product}
                  selectedColorHex={activeColorObj?.hex}
                  selectedColorName={activeColorObj?.name}
                />
              ) : (
                <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-[#E5D5C1] shadow-card">
                  <img
                    src={product.images[activeImageIdx] || product.images[0]}
                    alt={`${product.name} view ${activeImageIdx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {product.images.length > 1 && viewMode === 'photos' && (
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {product.images.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={cn(
                        'w-24 h-20 rounded-xl overflow-hidden border-2 transition-all shrink-0 bg-white',
                        activeImageIdx === idx
                          ? 'border-[#5B3826] shadow-sm scale-[1.02]'
                          : 'border-[#E5D5C1] opacity-80 hover:opacity-100'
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
            <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E5D5C1] p-6 sm:p-8 shadow-card space-y-6">
              <div>
                <Link
                  to={`/shop?category=${product.categorySlug}`}
                  className="inline-block text-xs font-semibold uppercase tracking-[0.18em] text-[#845326] hover:text-[#2E1B10] mb-2"
                >
                  {product.category}
                </Link>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2E1B10] leading-tight">
                  {product.name}
                </h1>
              </div>

              {/* Clean Price */}
              <div className="pb-4 border-b border-[#EAE0D0]">
                <span className="text-3xl font-bold text-[#2E1B10]">
                  {formatINR(product.price)}
                </span>
              </div>

              {/* Specifications */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-[#EAE0D0] text-sm">
                <div>
                  <span className="block text-[11px] uppercase tracking-wider text-chocolate/55 mb-1">
                    Wood &amp; Material
                  </span>
                  <span className="font-medium text-[#2E1B10]">{product.material}</span>
                </div>
                <div>
                  <span className="block text-[11px] uppercase tracking-wider text-chocolate/55 mb-1">
                    Standard Dimensions
                  </span>
                  <span className="font-medium text-[#2E1B10]">{product.dimensions}</span>
                </div>
              </div>

              {/* Finish / Colour Selector */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-chocolate/75">
                    Available Wood Finishes
                  </span>
                  <span className="text-xs font-medium text-[#5B3826]">{selectedColor}</span>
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
                            ? 'border-[#5B3826] bg-[#FAF4EC] text-[#2E1B10] ring-1 ring-[#5B3826]'
                            : 'border-[#E5D5C1] bg-white text-chocolate/80 hover:border-[#B39360]'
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
                <div className="rounded-2xl border border-[#E5D5C1] bg-[#FAF4EC]/75 p-4">
                  <button
                    type="button"
                    onClick={() => setShowCustomOptions((prev) => !prev)}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B3826]">
                      <Sliders className="w-4 h-4 text-[#845326]" />
                      <span>Customize Dimensions, Wood &amp; Finish</span>
                    </span>
                    <span className="text-xs font-medium text-[#5B3826] underline">
                      {showCustomOptions ? 'Hide' : 'Optional'}
                    </span>
                  </button>

                  {showCustomOptions && (
                    <div className="mt-4 pt-4 border-t border-[#E5D5C1] space-y-3">
                      <div>
                        <label
                          htmlFor="custom-dims"
                          className="block text-xs font-medium text-[#2E1B10] mb-1"
                        >
                          Preferred Dimensions (L × W × H)
                        </label>
                        <input
                          id="custom-dims"
                          type="text"
                          value={preferredDimensions}
                          onChange={(e) => setPreferredDimensions(e.target.value)}
                          placeholder={`e.g. ${product.dimensions}`}
                          className="w-full px-3 py-2 rounded-lg border border-[#E5D5C1] bg-white text-xs text-[#2E1B10] focus:outline-none focus:border-[#5B3826]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="custom-wood"
                          className="block text-xs font-medium text-[#2E1B10] mb-1"
                        >
                          Preferred Wood Type
                        </label>
                        <select
                          id="custom-wood"
                          value={woodType}
                          onChange={(e) => setWoodType(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#E5D5C1] bg-white text-xs text-[#2E1B10] focus:outline-none focus:border-[#5B3826]"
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
                          className="block text-xs font-medium text-[#2E1B10] mb-1"
                        >
                          Custom Polish / Upholstery Colour
                        </label>
                        <input
                          id="custom-finish"
                          type="text"
                          value={finishColor}
                          onChange={(e) => setFinishColor(e.target.value)}
                          placeholder="e.g. Matte walnut polish with beige linen fabric"
                          className="w-full px-3 py-2 rounded-lg border border-[#E5D5C1] bg-white text-xs text-[#2E1B10] focus:outline-none focus:border-[#5B3826]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="custom-notes"
                          className="block text-xs font-medium text-[#2E1B10] mb-1"
                        >
                          Custom Design Requirements
                        </label>
                        <textarea
                          id="custom-notes"
                          rows={2}
                          value={customNotes}
                          onChange={(e) => setCustomNotes(e.target.value)}
                          placeholder="Any carving detail, storage modification, or layout notes..."
                          className="w-full px-3 py-2 rounded-lg border border-[#E5D5C1] bg-white text-xs text-[#2E1B10] focus:outline-none focus:border-[#5B3826]"
                        />
                      </div>

                      <p className="text-[11px] text-chocolate/65 flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 text-[#845326] shrink-0" />
                        <span>
                          Custom options are included in your Cart &amp; WhatsApp quote request.
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Quantity & Action Buttons */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-full border border-[#E5D5C1] bg-[#FAF4EC]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="p-3 text-[#2E1B10] hover:text-[#7D3F1C] transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-semibold text-[#2E1B10] min-w-[2rem] text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="p-3 text-[#2E1B10] hover:text-[#7D3F1C] transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#3B2213] hover:bg-[#27150B] disabled:opacity-50 text-[#FAF5EE] text-sm font-semibold transition-colors shadow-soft"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleWishlist}
                    aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    className={cn(
                      'p-3.5 rounded-full border transition-colors',
                      isWishlisted
                        ? 'border-[#3B2213] bg-[#3B2213] text-[#FAF5EE]'
                        : 'border-[#E5D5C1] bg-white text-[#2E1B10] hover:bg-[#FAF4EC]'
                    )}
                  >
                    <Heart className={cn('w-4 h-4', isWishlisted && 'fill-current')} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleOrderNow}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#F3E2CD] hover:bg-[#E9CEAA] border border-[#D4B894] text-[#2E1B10] text-sm font-semibold transition-colors"
                >
                  <span>{isOutOfStock ? 'Request Custom Build' : 'Order Now · Express Checkout'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <WhatsAppButton
                  message={whatsappMessage}
                  label="Enquire on WhatsApp"
                  variant="primary"
                  size="lg"
                  fullWidth
                  className="rounded-full"
                />
              </div>
            </div>
          </div>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <div className="mt-16 pt-12 border-t border-[#E5D5C1]">
              <div className="flex items-end justify-between mb-8">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#845326] mb-1">
                    Similar Craftsmanship
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2E1B10]">
                    Related {product.category}
                  </h2>
                </div>
                <Link
                  to={`/shop?category=${product.categorySlug}`}
                  className="text-sm font-medium text-[#5B3826] hover:underline"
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
    </div>
  );
}
