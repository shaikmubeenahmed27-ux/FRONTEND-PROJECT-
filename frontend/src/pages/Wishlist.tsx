import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { useWishlistStore } from '../store/wishlistStore';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { formatINR } from '../utils/format';
import { SeoHead } from '../components/SeoHead';

export function Wishlist() {
  const { items, removeFromWishlist } = useWishlistStore();
  const addItem = useCartStore((s) => s.addItem);
  const showToast = useToastStore((s) => s.showToast);

  const handleMoveToCart = (product: (typeof items)[number]) => {
    addItem(product, 1, product.colors[0]?.name);
    removeFromWishlist(product.id);
    showToast({
      title: 'Moved to Cart',
      description: `${product.name} is now in your shopping cart.`,
      type: 'success',
    });
  };

  return (
    <>
      <SeoHead
        title="Your Wishlist"
        description="View your saved favourite wooden furniture pieces from MSP FURNITURES."
      />

      <section className="section-padding bg-cream min-h-[70vh]">
        <div className="editorial-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
                Saved Pieces
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                Your Wishlist
              </h1>
            </div>
            {items.length > 0 && (
              <p className="text-sm text-chocolate/70">
                {items.length} saved {items.length === 1 ? 'item' : 'items'}
              </p>
            )}
          </div>

          {items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-beige p-12 sm:p-16 text-center max-w-xl mx-auto shadow-card">
              <div className="w-16 h-16 rounded-full bg-cream border border-beige flex items-center justify-center mx-auto mb-5 text-walnut">
                <Heart className="w-7 h-7" />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-chocolate mb-2">
                Your Wishlist is Empty
              </h2>
              <p className="text-sm text-chocolate/70 leading-relaxed mb-7">
                Save your favourite teakwood sofas, beds, dining sets, and custom designs as you
                browse so you can compare finishes and shortlist items anytime.
              </p>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
              >
                <span>Browse Furniture</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {items.map((product) => (
                <article
                  key={product.id}
                  className="bg-white rounded-xl border border-beige overflow-hidden shadow-card flex flex-col"
                >
                  <Link to={`/product/${product.slug}`} className="aspect-[4/3] overflow-hidden bg-beige/40">
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </Link>

                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-[11px] uppercase tracking-wider text-gold-dark font-medium mb-1">
                      {product.category}
                    </p>
                    <Link to={`/product/${product.slug}`}>
                      <h3 className="font-serif text-lg font-semibold text-chocolate hover:text-walnut transition-colors">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="text-lg font-semibold text-chocolate mt-2">
                      {formatINR(product.price)}{' '}
                      <span className="text-[11px] font-normal text-chocolate/55">Indicative</span>
                    </p>

                    <div className="mt-auto pt-4 flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleMoveToCart(product)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-walnut hover:bg-chocolate text-cream text-xs font-medium transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Move to Cart</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          removeFromWishlist(product.id);
                          showToast({
                            title: 'Removed from Wishlist',
                            description: product.name,
                            type: 'info',
                          });
                        }}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="px-3 py-2.5 rounded-md border border-beige text-chocolate/70 hover:text-red-700 hover:border-red-200 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
