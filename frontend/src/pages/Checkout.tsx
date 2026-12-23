import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Calendar,
  CheckCircle2,
  CreditCard,
  Edit3,
  Loader2,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { apiRequest } from '../config/api';
import { supabase } from '../config/supabase';
import { CustomerAddress, CustomerOrder, ShippingAddressSnapshot } from '../types';
import { cn, formatINR } from '../utils/format';
import {
  UPI_PAYMENT_APPS,
  UpiAppId,
  getEstimatedDeliveryDates,
  getUpiAppOption,
} from '../utils/orderTracking';
import { SeoHead } from '../components/SeoHead';

const checkoutAddressSchema = z.object({
  full_name: z.string().trim().min(2, 'Please enter recipient full name'),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,15}$/, 'Please enter a valid 10-digit mobile number'),
  house_flat_no: z.string().trim().min(1, 'House / Flat number is required'),
  street_area: z.string().trim().min(3, 'Street / Area is required'),
  landmark: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Please enter a valid 6-digit PIN code'),
  country: z.string().trim().min(2, 'Country is required'),
  notes: z.string().optional().default(''),
  saveAddress: z.boolean().optional().default(false),
  updateDefaultAddress: z.boolean().optional().default(false),
});

type CheckoutAddressFormData = z.infer<typeof checkoutAddressSchema>;

interface PaymentConfigResponse {
  gateway: string;
  configured: boolean;
  upiConfigured?: boolean;
  merchantName?: string;
  keyId: string | null;
  currency: string;
  supportedMethods: string[];
  setupMessage: string | null;
}

type AddressStep = 'confirm' | 'custom-form' | 'summary';

function loadRazorpayScript(): Promise<boolean> {
  if ((window as any).Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function formatAddressDisplay(addr: Partial<CustomerAddress> & Partial<ShippingAddressSnapshot>): string {
  const street =
    [addr.house_flat_no, addr.street_area, addr.landmark]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(', ') ||
    addr.address_line ||
    '';
  const region = [addr.city, addr.state].filter(Boolean).join(', ');
  return [street, `${region}${addr.pincode ? ` - ${addr.pincode}` : ''}`, addr.country || 'India']
    .filter(Boolean)
    .join(', ');
}

export function Checkout() {
  const navigate = useNavigate();
  const { items, getSubtotal, clearCart } = useCartStore();
  const {
    user,
    session,
    profile,
    savedAddresses: storeAddresses,
    addressesLoaded,
    fetchSavedAddresses,
  } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>(storeAddresses);
  const [selectedSavedId, setSelectedSavedId] = useState<string>('');
  const [addressStep, setAddressStep] = useState<AddressStep>('confirm');
  const [confirmedAddress, setConfirmedAddress] = useState<
    (ShippingAddressSnapshot & { notes?: string; saveAddress?: boolean; updateDefaultAddress?: boolean }) | null
  >(null);

  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigResponse | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'razorpay' | 'cod'>('upi');
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppId>('phonepe');
  const [orderNotes, setOrderNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Per-checkout idempotency key prevents duplicate orders on retries/double-clicks
  const idempotencyKeyRef = useRef(`chk-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);

  const subtotal = getSubtotal();
  const shipping = 0;
  const totalAmount = subtotal + shipping;
  const activeUpiApp = getUpiAppOption(selectedUpiApp);
  const deliveryEstimate = getEstimatedDeliveryDates(undefined, 'Pending');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CheckoutAddressFormData>({
    resolver: zodResolver(checkoutAddressSchema),
    defaultValues: {
      full_name: profile?.full_name || String(user?.user_metadata?.full_name || ''),
      phone: profile?.phone || String(user?.user_metadata?.phone || ''),
      house_flat_no: '',
      street_area: '',
      landmark: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
      notes: '',
      saveAddress: false,
      updateDefaultAddress: false,
    },
  });

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      try {
        const cfg = await apiRequest<PaymentConfigResponse>('/api/payments/config');
        if (active) setPaymentConfig(cfg);
      } catch {
        // Non-fatal
      }
    }
    void loadConfig();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function initAddresses() {
      if (!user) return;

      let loaded = useAuthStore.getState().savedAddresses;
      if (!addressesLoaded) {
        loaded = await fetchSavedAddresses(user.id, session?.access_token);
      }

      // If no address rows in DB table yet, check profile metadata fallback
      if (loaded.length === 0 && (profile?.pincode || user.user_metadata?.pincode)) {
        const metaAddr: CustomerAddress = {
          id: 'profile-saved-address',
          label: 'Saved Account Address',
          full_name: profile?.full_name || String(user.user_metadata?.full_name || ''),
          phone: profile?.phone || String(user.user_metadata?.phone || ''),
          house_flat_no:
            profile?.house_flat_no || String(user.user_metadata?.house_flat_no || ''),
          street_area:
            profile?.street_area ||
            String(user.user_metadata?.street_area || '') ||
            profile?.address ||
            String(user.user_metadata?.address || ''),
          landmark: profile?.landmark || String(user.user_metadata?.landmark || ''),
          address_line: profile?.address || String(user.user_metadata?.address || ''),
          city: profile?.city || String(user.user_metadata?.city || ''),
          state: profile?.state || String(user.user_metadata?.state || ''),
          pincode: profile?.pincode || String(user.user_metadata?.pincode || ''),
          country: profile?.country || String(user.user_metadata?.country || 'India'),
          is_default: true,
        };
        if (metaAddr.pincode && (metaAddr.street_area || metaAddr.address_line)) {
          loaded = [metaAddr];
        }
      }

      if (!active) return;
      setSavedAddresses(loaded);

      if (loaded.length > 0) {
        const def = loaded.find((a) => a.is_default) || loaded[0];
        setSelectedSavedId(def.id);
        setAddressStep((prev) => (prev === 'summary' ? 'summary' : 'confirm'));
      } else {
        setAddressStep('custom-form');
        reset({
          full_name: profile?.full_name || String(user?.user_metadata?.full_name || ''),
          phone: profile?.phone || String(user?.user_metadata?.phone || ''),
          house_flat_no: '',
          street_area: '',
          landmark: '',
          city: '',
          state: '',
          pincode: '',
          country: 'India',
          notes: '',
          saveAddress: true,
          updateDefaultAddress: true,
        });
      }
    }

    void initAddresses();
    return () => {
      active = false;
    };
  }, [user, session?.access_token, profile, addressesLoaded, fetchSavedAddresses, reset]);

  useEffect(() => {
    if (storeAddresses.length > 0) {
      setSavedAddresses(storeAddresses);
    }
  }, [storeAddresses]);

  const activeSavedAddress =
    savedAddresses.find((a) => a.id === selectedSavedId) || savedAddresses[0] || null;

  // YES – Continue with this address
  const handleConfirmSavedAddress = () => {
    if (!activeSavedAddress) return;
    const composedLine =
      [
        activeSavedAddress.house_flat_no,
        activeSavedAddress.street_area,
        activeSavedAddress.landmark,
      ]
        .filter(Boolean)
        .join(', ') || activeSavedAddress.address_line;

    setConfirmedAddress({
      full_name: activeSavedAddress.full_name,
      phone: activeSavedAddress.phone,
      house_flat_no: activeSavedAddress.house_flat_no || '',
      street_area: activeSavedAddress.street_area || activeSavedAddress.address_line || '',
      landmark: activeSavedAddress.landmark || '',
      address_line: composedLine,
      city: activeSavedAddress.city,
      state: activeSavedAddress.state || '',
      pincode: activeSavedAddress.pincode,
      country: activeSavedAddress.country || 'India',
      saveAddress: false,
      updateDefaultAddress: false,
    });
    setAddressStep('summary');
  };

  // NO – Enter a different address
  const handleEnterDifferentAddress = () => {
    reset({
      full_name: profile?.full_name || '',
      phone: profile?.phone || '',
      house_flat_no: '',
      street_area: '',
      landmark: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
      notes: orderNotes,
      saveAddress: false,
      updateDefaultAddress: false,
    });
    setAddressStep('custom-form');
  };

  const onSubmitAlternativeAddress = (data: CheckoutAddressFormData) => {
    const composedLine = [data.house_flat_no, data.street_area, data.landmark]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(', ');

    setConfirmedAddress({
      full_name: data.full_name,
      phone: data.phone,
      house_flat_no: data.house_flat_no,
      street_area: data.street_area,
      landmark: data.landmark || '',
      address_line: composedLine,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      country: data.country,
      notes: data.notes,
      saveAddress: Boolean(data.saveAddress),
      updateDefaultAddress: Boolean(data.updateDefaultAddress),
    });
    if (data.notes) setOrderNotes(data.notes);
    setAddressStep('summary');
  };

  const launchRazorpayCheckout = async (order: CustomerOrder) => {
    if (!session?.access_token) return;
    const rzOrder = await apiRequest<{
      razorpayOrderId: string;
      amount: number;
      currency: string;
      keyId: string;
      orderNumber: string;
    }>(
      '/api/payments/razorpay/create-order',
      {
        method: 'POST',
        body: JSON.stringify({ orderId: order.id }),
      },
      session.access_token
    );

    const scriptLoaded = await loadRazorpayScript();
    const RazorpayCtor = (window as any).Razorpay;
    if (!scriptLoaded || !RazorpayCtor) {
      throw new Error('Could not load Razorpay Checkout script. Check your internet connection.');
    }

    const rzp = new RazorpayCtor({
      key: rzOrder.keyId,
      amount: rzOrder.amount,
      currency: rzOrder.currency,
      name: paymentConfig?.merchantName || 'MSP FURNITURES',
      description: `Order ${rzOrder.orderNumber}`,
      order_id: rzOrder.razorpayOrderId,
      prefill: {
        name: confirmedAddress?.full_name || '',
        email: user?.email || '',
        contact: confirmedAddress?.phone || '',
      },
      theme: { color: '#5B3826' },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verification = await apiRequest<{ verified: boolean; order: CustomerOrder }>(
            '/api/payments/razorpay/verify',
            {
              method: 'POST',
              body: JSON.stringify({
                orderId: order.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            },
            session.access_token
          );

          if (verification.verified) {
            clearCart();
            showToast({
              title: 'Payment Verified & Order Confirmed',
              description: `Order ${order.order_number} has been paid.`,
              type: 'success',
            });
            navigate(`/order-confirmation/${order.id}`, {
              replace: true,
              state: { fallbackOrder: verification.order },
            });
          } else {
            setPaymentError('Payment verification failed. Order remains unpaid.');
          }
        } catch (err: any) {
          setPaymentError(err?.message || 'Backend signature verification failed.');
        } finally {
          setProcessing(false);
        }
      },
      modal: {
        ondismiss: async () => {
          try {
            await apiRequest(
              '/api/payments/razorpay/failure',
              {
                method: 'POST',
                body: JSON.stringify({
                  orderId: order.id,
                  razorpay_order_id: rzOrder.razorpayOrderId,
                  status: 'cancelled',
                  reason: 'Customer dismissed payment dialog.',
                }),
              },
              session.access_token
            );
          } catch {
            // Non-fatal
          }
          setPaymentError('Payment cancelled. Your order has NOT been marked as paid.');
          setProcessing(false);
        },
      },
    });

    rzp.open();
  };

  const handleProceedToPay = async () => {
    if (!user || !session) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }

    if (!confirmedAddress) {
      showToast({ title: 'Please confirm a delivery address first', type: 'warning' });
      return;
    }

    setProcessing(true);
    setPaymentError(null);

    try {
      let order: CustomerOrder | null = null;

      try {
        const res = await apiRequest<{ order: CustomerOrder }>(
          '/api/customer/checkout/create-order',
          {
            method: 'POST',
            body: JSON.stringify({
              items,
              shipping_address: confirmedAddress,
              notes: orderNotes,
              payment_method: paymentMethod,
              upi_app: paymentMethod === 'upi' ? activeUpiApp.label : '',
              idempotency_key: idempotencyKeyRef.current,
              save_address: Boolean(confirmedAddress.saveAddress),
              update_default_address: Boolean(confirmedAddress.updateDefaultAddress),
            }),
          },
          session.access_token
        );
        order = res.order;
      } catch (backendErr: any) {
        // Fallback: direct Supabase RLS creation when backend unavailable
        const sbClient = supabase;
        if (sbClient) {
          const orderNumber = `MSP-${Date.now().toString().slice(-6)}`;
          const snapshotItems = items.map((i) => ({
            productId: i.product.id,
            name: i.product.name,
            category: i.product.category,
            price: i.product.price,
            quantity: i.quantity,
            selectedColor: i.selectedColor,
            customization: i.customization,
            image: i.product.images[0],
          }));

          const fallbackMethodNote =
            paymentMethod === 'upi'
              ? `Payment: UPI (${activeUpiApp.label})`
              : paymentMethod === 'cod'
              ? 'Payment: Cash / Pay on Delivery'
              : 'Payment: Online Gateway';
          const combinedNotes = [orderNotes.trim(), fallbackMethodNote].filter(Boolean).join(' | ');
          const initialPaymentStatus = paymentMethod === 'cod' ? 'Unpaid' : 'Pending';
          const legacyNotes = [
            combinedNotes,
            `Delivery: ${formatAddressDisplay(confirmedAddress)} | Phone: ${confirmedAddress.phone}`,
          ]
            .filter(Boolean)
            .join(' | ');

          const attemptSbInsert = async (useLegacyColumns: boolean, statusValue: string) => {
            if (useLegacyColumns) {
              return sbClient
                .from('orders')
                .insert({
                  user_id: user.id,
                  order_number: orderNumber,
                  status: statusValue,
                  items: snapshotItems,
                  total_amount: totalAmount,
                  notes: legacyNotes,
                })
                .select()
                .single();
            }

            return sbClient
              .from('orders')
              .insert({
                user_id: user.id,
                order_number: orderNumber,
                status: statusValue,
                payment_status: initialPaymentStatus,
                payment_method: paymentMethod,
                subtotal_amount: subtotal,
                shipping_amount: shipping,
                total_amount: totalAmount,
                shipping_address: confirmedAddress,
                items: snapshotItems,
                notes: combinedNotes,
              })
              .select()
              .single();
          };

          let sbOrder: any = null;
          let sbErr: any = null;
          let useLegacy = false;

          for (const statusCandidate of ['Pending', 'Enquiry Submitted', 'pending', 'Confirmed']) {
            let res = await attemptSbInsert(useLegacy, statusCandidate);
            if (
              res.error &&
              !useLegacy &&
              (res.error.message.toLowerCase().includes('schema cache') ||
                res.error.message.toLowerCase().includes('column'))
            ) {
              useLegacy = true;
              res = await attemptSbInsert(true, statusCandidate);
            }

            sbOrder = res.data;
            sbErr = res.error;
            if (!sbErr && sbOrder) {
              if (useLegacy) {
                sbOrder = {
                  ...sbOrder,
                  payment_status: sbOrder.payment_status ?? initialPaymentStatus,
                  payment_method: sbOrder.payment_method ?? paymentMethod,
                  shipping_address: sbOrder.shipping_address ?? confirmedAddress,
                };
              }
              break;
            }

            const errMsg = (sbErr?.message || '').toLowerCase();
            if (!errMsg.includes('orders_status_check') && !errMsg.includes('check constraint')) {
              break;
            }
          }

          if (sbErr || !sbOrder) {
            throw new Error(sbErr?.message || backendErr?.message || 'Unable to create order.');
          }
          order = sbOrder as CustomerOrder;
        } else {
          throw backendErr;
        }
      }

      if (!order) {
        throw new Error('Could not initialize order.');
      }

      if (confirmedAddress.saveAddress || confirmedAddress.updateDefaultAddress) {
        await fetchSavedAddresses(user.id, session.access_token);
      }

      if (paymentMethod === 'upi') {
        setProcessing(false);
        navigate(`/payment/${order.id}`, {
          state: { order, upiApp: selectedUpiApp },
        });
        return;
      }

      if (paymentMethod === 'razorpay') {
        await launchRazorpayCheckout(order);
        return;
      }

      // Cash on Delivery
      clearCart();
      showToast({
        title: 'Order Placed (Pay on Delivery)',
        description: `Order ${order.order_number} placed. Est. delivery: ${deliveryEstimate.shortDateLabel}.`,
        type: 'success',
      });
      setProcessing(false);
      navigate(`/order-confirmation/${order.id}`, {
        replace: true,
        state: { fallbackOrder: order },
      });
    } catch (err: any) {
      setPaymentError(err?.message || 'Checkout failed. Please try again.');
      setProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <>
        <SeoHead title="Checkout" />
        <section className="section-padding bg-cream min-h-[65vh] flex items-center">
          <div className="editorial-container">
            <div className="max-w-lg mx-auto bg-white rounded-2xl border border-beige p-10 text-center shadow-card space-y-5">
              <h1 className="font-serif text-3xl font-semibold text-chocolate">
                Your Cart is Empty
              </h1>
              <p className="text-sm text-chocolate/75">
                Add furniture pieces to your cart before proceeding to checkout.
              </p>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Browse Shop</span>
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <SeoHead
        title="Checkout & Delivery"
        description="Confirm your saved delivery address, review order totals, and pay via dynamic UPI QR or Razorpay."
      />

      <section className="py-10 sm:py-14 bg-cream min-h-[75vh]">
        <div className="editorial-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-1.5">
                Delivery &amp; Payment
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                Checkout
              </h1>
            </div>
            <Link
              to="/cart"
              className="inline-flex items-center gap-2 text-sm font-medium text-walnut hover:text-chocolate"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Cart</span>
            </Link>
          </div>

          {paymentError && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 flex items-start gap-3 text-sm text-red-900"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-700" />
              <div>
                <p className="font-semibold">Checkout Notice</p>
                <p className="text-xs mt-0.5">{paymentError}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Address Confirmation / Form / Confirmed Summary */}
            <div className="lg:col-span-7 space-y-6">
              {/* STEP 1A: Smart Address Confirmation Prompt */}
              {addressStep === 'confirm' && activeSavedAddress && (
                <div className="bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-6">
                  <div className="flex items-start gap-3 pb-4 border-b border-beige">
                    <MapPin className="w-5 h-5 text-walnut shrink-0 mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-dark">
                        Saved Address Found
                      </p>
                      <h2 className="font-serif text-2xl font-semibold text-chocolate mt-0.5">
                        Do you want to continue with your saved delivery address?
                      </h2>
                    </div>
                  </div>

                  {savedAddresses.length > 1 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-chocolate/70">
                        Choose from saved addresses:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {savedAddresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => setSelectedSavedId(addr.id)}
                            className={cn(
                              'px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors',
                              selectedSavedId === addr.id
                                ? 'border-walnut bg-cream text-chocolate'
                                : 'border-beige bg-white text-chocolate/75 hover:border-walnut/40'
                            )}
                          >
                            {addr.label} ({addr.pincode})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-gold/60 bg-cream/60 p-5 space-y-1.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-lg font-semibold text-chocolate">
                        {activeSavedAddress.full_name}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-beige text-[11px] font-semibold text-walnut">
                        {activeSavedAddress.label}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-chocolate/80 leading-relaxed">
                      {formatAddressDisplay(activeSavedAddress)}
                    </p>
                    <p className="text-xs text-chocolate/75 pt-1">
                      Mobile: <strong className="text-chocolate">{activeSavedAddress.phone}</strong>
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleConfirmSavedAddress}
                      className="flex-1 py-3.5 px-5 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>YES – Continue with this address</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleEnterDifferentAddress}
                      className="flex-1 py-3.5 px-5 rounded-md border border-walnut/40 hover:bg-cream text-chocolate text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>NO – Enter a different address</span>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 1B: Alternative / New Delivery Address Form */}
              {addressStep === 'custom-form' && (
                <form
                  onSubmit={handleSubmit(onSubmitAlternativeAddress)}
                  noValidate
                  className="bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-beige">
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-5 h-5 text-walnut" />
                      <div>
                        <h2 className="font-serif text-2xl font-semibold text-chocolate">
                          {savedAddresses.length > 0
                            ? 'Enter Different Delivery Address'
                            : 'Add Delivery Address'}
                        </h2>
                        <p className="text-xs text-chocolate/70">
                          {savedAddresses.length > 0
                            ? 'Your saved default address remains unchanged unless you check update below.'
                            : 'No saved delivery address on your account yet. Enter one to continue.'}
                        </p>
                      </div>
                    </div>

                    {savedAddresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAddressStep('confirm')}
                        className="text-xs font-medium text-walnut hover:underline"
                      >
                        Use Saved Address
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="alt-fullName"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="alt-fullName"
                        type="text"
                        {...register('full_name')}
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.full_name && (
                        <p className="text-xs text-red-700 mt-1">{errors.full_name.message}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="alt-phone"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        Mobile Number *
                      </label>
                      <input
                        id="alt-phone"
                        type="tel"
                        {...register('phone')}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.phone && (
                        <p className="text-xs text-red-700 mt-1">{errors.phone.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="alt-house"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        House / Flat Number *
                      </label>
                      <input
                        id="alt-house"
                        type="text"
                        {...register('house_flat_no')}
                        placeholder="e.g. Flat 402, Plot 14"
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.house_flat_no && (
                        <p className="text-xs text-red-700 mt-1">{errors.house_flat_no.message}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="alt-street"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        Street / Area *
                      </label>
                      <input
                        id="alt-street"
                        type="text"
                        {...register('street_area')}
                        placeholder="Road / Locality"
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.street_area && (
                        <p className="text-xs text-red-700 mt-1">{errors.street_area.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="alt-landmark"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        Landmark (Optional)
                      </label>
                      <input
                        id="alt-landmark"
                        type="text"
                        {...register('landmark')}
                        placeholder="Near Metro / Temple"
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="alt-city"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        City *
                      </label>
                      <input
                        id="alt-city"
                        type="text"
                        {...register('city')}
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.city && (
                        <p className="text-xs text-red-700 mt-1">{errors.city.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="alt-state"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        State *
                      </label>
                      <input
                        id="alt-state"
                        type="text"
                        {...register('state')}
                        placeholder="e.g. Telangana"
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.state && (
                        <p className="text-xs text-red-700 mt-1">{errors.state.message}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="alt-pincode"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        PIN Code *
                      </label>
                      <input
                        id="alt-pincode"
                        type="text"
                        {...register('pincode')}
                        placeholder="500033"
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.pincode && (
                        <p className="text-xs text-red-700 mt-1">{errors.pincode.message}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="alt-country"
                        className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                      >
                        Country *
                      </label>
                      <input
                        id="alt-country"
                        type="text"
                        {...register('country')}
                        className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      {errors.country && (
                        <p className="text-xs text-red-700 mt-1">{errors.country.message}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="alt-notes"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Delivery Instructions (Optional)
                    </label>
                    <input
                      id="alt-notes"
                      type="text"
                      {...register('notes')}
                      placeholder="Service elevator, preferred delivery slot"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                  </div>

                  <div className="space-y-2 pt-1 text-xs text-chocolate/80">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        {...register('saveAddress')}
                        className="w-4 h-4 rounded border-beige text-walnut focus:ring-walnut"
                      />
                      <span>Save this address to my account</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        {...register('updateDefaultAddress')}
                        className="w-4 h-4 rounded border-beige text-walnut focus:ring-walnut"
                      />
                      <span>Also set this as my default saved address</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-semibold transition-colors"
                  >
                    Continue to Order Summary &amp; Payment
                  </button>
                </form>
              )}

              {/* STEP 2: Confirmed Delivery Address + Payment Selection */}
              {addressStep === 'summary' && confirmedAddress && (
                <div className="bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-6">
                  <div className="flex items-start justify-between gap-4 pb-4 border-b border-beige">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-[#256D4B]" />
                      <h2 className="font-serif text-2xl font-semibold text-chocolate">
                        Delivery Details Confirmed
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAddressStep(savedAddresses.length > 0 ? 'confirm' : 'custom-form')
                      }
                      className="text-xs font-semibold text-walnut hover:underline inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Change Address</span>
                    </button>
                  </div>

                  <div className="rounded-xl bg-cream/60 border border-beige p-4 space-y-1 text-sm">
                    <p className="font-semibold text-chocolate">{confirmedAddress.full_name}</p>
                    <p className="text-xs text-chocolate/80 leading-relaxed">
                      {formatAddressDisplay(confirmedAddress)}
                    </p>
                    <p className="text-xs text-chocolate/70">Mobile: {confirmedAddress.phone}</p>
                  </div>

                  <div>
                    <label
                      htmlFor="summary-notes"
                      className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                    >
                      Delivery Notes (Optional)
                    </label>
                    <input
                      id="summary-notes"
                      type="text"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="Service elevator available, preferred delivery timing"
                      className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Order Summary & Payment Action */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-5 sticky top-28">
              <h2 className="font-serif text-2xl font-semibold text-chocolate">
                Order Summary
              </h2>

              <div className="divide-y divide-beige max-h-64 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.cartKey} className="py-3 flex items-center gap-3">
                    <img
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="w-16 h-12 rounded-md object-cover bg-beige/40 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-chocolate truncate">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-chocolate/65">
                        Qty: {item.quantity} · {item.selectedColor}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-chocolate shrink-0">
                      {formatINR(item.product.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 text-sm border-y border-beige py-4">
                <div className="flex justify-between text-chocolate/80">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-chocolate/70 text-xs">
                  <span>Delivery Charges</span>
                  <span>Free / Showroom Standard</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-beige/70">
                  <span className="font-semibold text-chocolate">Total Payable</span>
                  <span className="text-2xl font-bold text-chocolate">
                    {formatINR(totalAmount)}
                  </span>
                </div>
              </div>

              {/* Payment Method Selection */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-chocolate/80">
                  Payment Method
                </p>

                <div
                  className={cn(
                    'rounded-xl border transition-colors',
                    paymentMethod === 'upi'
                      ? 'border-walnut bg-cream/70'
                      : 'border-beige bg-white hover:border-walnut/40'
                  )}
                >
                  <label className="flex items-start gap-3 p-3.5 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="upi"
                      checked={paymentMethod === 'upi'}
                      onChange={() => setPaymentMethod('upi')}
                      className="mt-1 text-walnut focus:ring-walnut"
                    />
                    <div className="flex-1 text-xs">
                      <span className="font-semibold text-chocolate flex items-center gap-1.5 text-sm">
                        <QrCode className="w-4 h-4 text-walnut" />
                        Dynamic UPI QR Code
                      </span>
                      <p className="text-chocolate/70 mt-0.5">
                        Generates a real UPI QR code pre-filled with {formatINR(totalAmount)} for
                        PhonePe, Google Pay, Paytm, or other UPI apps.
                      </p>
                    </div>
                  </label>

                  {paymentMethod === 'upi' && (
                    <div className="px-3.5 pb-3.5 pt-2 border-t border-beige/80 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-walnut flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Select UPI Payment App</span>
                      </p>
                      <div
                        className="grid grid-cols-2 gap-2"
                        role="radiogroup"
                        aria-label="UPI Payment App Options"
                      >
                        {UPI_PAYMENT_APPS.map((app) => {
                          const isSelected = selectedUpiApp === app.id;
                          return (
                            <button
                              key={app.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => setSelectedUpiApp(app.id)}
                              className={cn(
                                'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors text-xs',
                                isSelected
                                  ? 'border-walnut bg-white text-chocolate font-semibold shadow-sm'
                                  : 'border-beige bg-white/70 text-chocolate/80 hover:border-walnut/40'
                              )}
                            >
                              <span
                                className="w-6 h-6 rounded-md text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                                style={{ backgroundColor: app.accentHex }}
                              >
                                {app.badgeText}
                              </span>
                              <span className="truncate">{app.shortLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-chocolate/75 bg-white rounded-lg border border-beige px-3 py-2">
                        Ready to generate live QR for <strong>{formatINR(totalAmount)}</strong> via{' '}
                        <strong>{activeUpiApp.label}</strong> when you click Proceed to Pay.
                      </p>
                    </div>
                  )}
                </div>

                {paymentConfig?.configured && (
                  <label
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors',
                      paymentMethod === 'razorpay'
                        ? 'border-walnut bg-cream/70'
                        : 'border-beige bg-white hover:border-walnut/40'
                    )}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="razorpay"
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => setPaymentMethod('razorpay')}
                      className="mt-1 text-walnut focus:ring-walnut"
                    />
                    <div className="flex-1 text-xs">
                      <span className="font-semibold text-chocolate flex items-center gap-1.5 text-sm">
                        <CreditCard className="w-4 h-4 text-walnut" />
                        Razorpay Online (UPI / Cards / Netbanking)
                      </span>
                      <p className="text-chocolate/70 mt-0.5">
                        Instant gateway checkout with server-side signature verification.
                      </p>
                    </div>
                  </label>
                )}

                <div
                  className={cn(
                    'rounded-xl border transition-colors',
                    paymentMethod === 'cod'
                      ? 'border-walnut bg-cream/70'
                      : 'border-beige bg-white hover:border-walnut/40'
                  )}
                >
                  <label className="flex items-start gap-3 p-3.5 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 text-walnut focus:ring-walnut"
                    />
                    <div className="flex-1 text-xs">
                      <span className="font-semibold text-chocolate flex items-center gap-1.5 text-sm">
                        <Banknote className="w-4 h-4 text-walnut" />
                        Cash / Pay on Delivery
                      </span>
                      <p className="text-chocolate/70 mt-0.5">
                        Place your order now with estimated delivery date and live order tracking.
                      </p>
                    </div>
                  </label>

                  {paymentMethod === 'cod' && (
                    <div className="px-3.5 pb-3.5 pt-2 border-t border-beige/80 space-y-1.5 text-[11px] text-chocolate/80">
                      <p className="flex items-center gap-1.5 font-semibold text-[#256D4B]">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>Estimated Delivery: {deliveryEstimate.fullDateLabel}</span>
                      </p>
                      <p className="flex items-center gap-1.5 text-chocolate/70">
                        <Truck className="w-3.5 h-3.5 text-walnut shrink-0" />
                        <span>
                          Window: {deliveryEstimate.rangeLabel} · Live tracking included immediately
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleProceedToPay}
                disabled={addressStep !== 'summary' || processing}
                className="w-full py-3.5 px-6 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-50 text-cream text-sm font-semibold tracking-wide transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Order...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>
                      {paymentMethod === 'cod' ? 'Place Order (Pay on Delivery)' : 'Proceed to Pay'}
                    </span>
                  </>
                )}
              </button>

              {addressStep !== 'summary' && (
                <p className="text-[11px] text-center text-walnut font-medium">
                  Confirm your delivery address on the left before clicking Proceed to Pay.
                </p>
              )}

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-chocolate/60">
                <ShieldCheck className="w-3.5 h-3.5 text-[#256D4B]" />
                <span>Order totals and QR amounts are validated server-side.</span>
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
