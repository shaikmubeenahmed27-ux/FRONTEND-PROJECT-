import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';
import { formatINR } from '../utils/format';
import { buildCartWhatsAppMessage } from '../config/whatsapp';
import { WhatsAppButton } from '../components/WhatsAppButton';
import { SeoHead } from '../components/SeoHead';

export function Cart() {
  const navigate = useNavigate();
  const { items, removeItem, updateQuantity, clearCart, getSubtotal } = useCartStore();
  const { user, session } = useAuthStore();
  const isAuthenticated = Boolean(user && session);
  const showToast = useToastStore((s) => s.showToast);

  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const subtotal = getSubtotal();
  const totalAmount = subtotal;
  const whatsappMessage = buildCartWhatsAppMessage(items, totalAmount);

  const handleProceedToCheckout = () => {
    if (!isAuthenticated) {
      showToast({
        title: 'Sign in to complete checkout',
        description: 'Log in or create an account — your cart items remain saved.',
        type: 'info',
      });
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }
    navigate('/checkout');
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      showToast({
        title: 'Enquiry summary copied',
        description: 'You can paste this directly into WhatsApp or email.',
        type: 'success',
      });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast({
        title: 'Unable to copy automatically',
        description: 'Please select the prepared message below to copy.',
        type: 'warning',
      });
    }
  };

  return (
    <>
      <SeoHead
        title="Shopping Cart"
        description="Review your selected wooden furniture items and proceed to checkout or WhatsApp enquiry at MSP FURNITURES."
      />

      <section className="section-padding bg-cream min-h-[70vh]">
        <div className="editorial-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-2">
                Your Selection
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                Shopping Cart
              </h1>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-sm font-medium text-walnut hover:text-chocolate transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Continue Shopping</span>
            </Link>
          </div>

          {items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-beige p-12 sm:p-16 text-center max-w-xl mx-auto shadow-card">
              <div className="w-16 h-16 rounded-full bg-cream border border-beige flex items-center justify-center mx-auto mb-5 text-walnut">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-chocolate mb-2">
                Your Cart is Empty
              </h2>
              <p className="text-sm text-chocolate/70 leading-relaxed mb-7">
                Browse our solid teakwood sofas, takhts, beds, and dining collections to add pieces
                to your cart.
              </p>
              <Link
                to="/shop"
                className="inline-flex items-center justify-center px-7 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
              >
                Explore Furniture
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Cart Items List */}
              <div className="lg:col-span-8 space-y-4">
                {items.map((item) => {
                  const lineTotal = item.product.price * item.quantity;
                  return (
                    <div
                      key={item.cartKey}
                      className="bg-white rounded-xl border border-beige p-4 sm:p-6 shadow-card flex flex-col sm:flex-row gap-5"
                    >
                      <Link
                        to={`/product/${item.product.slug}`}
                        className="w-full sm:w-36 aspect-[4/3] rounded-lg overflow-hidden bg-beige/40 shrink-0"
                      >
                        <img
                          src={item.product.images[0]}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="text-[11px] uppercase tracking-wider text-gold-dark font-medium">
                              {item.product.category}
                            </span>
                            <Link to={`/product/${item.product.slug}`}>
                              <h3 className="font-serif text-xl font-semibold text-chocolate hover:text-walnut transition-colors">
                                {item.product.name}
                              </h3>
                            </Link>
                            {item.selectedColor && (
                              <p className="text-xs text-chocolate/70 mt-1">
                                Finish: <span className="font-medium">{item.selectedColor}</span>
                              </p>
                            )}
                            {item.customization && (
                              <div className="mt-2 text-xs text-walnut bg-cream/80 border border-beige rounded-md px-3 py-2 space-y-0.5">
                                {item.customization.preferredDimensions && (
                                  <p>Dimensions: {item.customization.preferredDimensions}</p>
                                )}
                                {item.customization.woodType && (
                                  <p>Wood: {item.customization.woodType}</p>
                                )}
                                {item.customization.finishColor && (
                                  <p>Custom Colour: {item.customization.finishColor}</p>
                                )}
                                {item.customization.customNotes && (
                                  <p>Notes: {item.customization.customNotes}</p>
                                )}
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              removeItem(item.cartKey);
                              showToast({
                                title: 'Removed from Cart',
                                description: item.product.name,
                                type: 'info',
                              });
                            }}
                            aria-label={`Remove ${item.product.name}`}
                            className="p-2 text-chocolate/50 hover:text-red-700 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-beige/70">
                          <div className="inline-flex items-center rounded-md border border-beige bg-cream/50">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="p-2 text-chocolate hover:text-walnut"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-sm font-semibold text-chocolate">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cartKey, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="p-2 text-chocolate hover:text-walnut"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-right">
                            <p className="text-xs text-chocolate/60">
                              {formatINR(item.product.price)} × {item.quantity}
                            </p>
                            <p className="text-lg font-semibold text-chocolate">
                              {formatINR(lineTotal)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearCart();
                      showToast({ title: 'Cart cleared', type: 'info' });
                    }}
                    className="text-xs font-medium text-chocolate/60 hover:text-red-700 underline"
                  >
                    Clear Cart
                  </button>
                </div>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-beige p-6 sm:p-7 shadow-card space-y-5 sticky top-28">
                <h2 className="font-serif text-2xl font-semibold text-chocolate">
                  Order Summary
                </h2>

                <div className="space-y-3 text-sm border-y border-beige py-4">
                  <div className="flex justify-between text-chocolate/80">
                    <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                    <span className="font-medium text-chocolate">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-chocolate/70 text-xs">
                    <span>Delivery & Custom Finishes</span>
                    <span>Calculated at Checkout</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-beige/70">
                    <span className="font-semibold text-chocolate">Total Amount</span>
                    <span className="text-xl font-bold text-chocolate">
                      {formatINR(totalAmount)}
                    </span>
                  </div>
                </div>

                {!isAuthenticated && (
                  <p className="flex items-start gap-2 text-xs text-chocolate/75 bg-cream rounded-lg p-3 border border-beige">
                    <Info className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                    <span>
                      Shopping as a guest. You will be prompted to sign in or create an account when
                      proceeding to checkout.
                    </span>
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full py-3.5 px-5 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-semibold tracking-wide transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {/* Optional WhatsApp Enquiry Helper */}
                {!enquiryOpen ? (
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen(true)}
                    className="w-full py-2.5 px-4 rounded-md border border-walnut/25 hover:bg-cream text-xs font-medium text-walnut transition-colors"
                  >
                    Or Request Quotation via WhatsApp
                  </button>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div className="rounded-lg bg-cream border border-beige p-3.5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-walnut">
                          Prepared WhatsApp Message
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyMessage}
                          className="inline-flex items-center gap-1 text-xs font-medium text-walnut hover:text-chocolate"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-xs text-chocolate/80 max-h-36 overflow-y-auto leading-relaxed">
                        {whatsappMessage}
                      </pre>
                    </div>

                    <WhatsAppButton
                      message={whatsappMessage}
                      label="Send Enquiry on WhatsApp"
                      variant="outline"
                      size="md"
                      fullWidth
                    />
                  </div>
                )}

                <Link
                  to="/shop"
                  className="block text-center text-xs font-medium text-walnut hover:underline pt-1"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
