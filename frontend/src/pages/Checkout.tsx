import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { apiRequest } from '../config/api';
import { supabase } from '../config/supabase';
import { CustomerAddress, CustomerOrder } from '../types';
import { cn, formatINR } from '../utils/format';
import { SeoHead } from '../components/SeoHead';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, callback: (resp: any) => void) => void;
    };
  }
}

const addressSchema = z.object({
  full_name: z.string().trim().min(2, 'Please enter recipient full name'),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,15}$/, 'Please enter a valid 10-digit mobile number'),
  address_line: z.string().trim().min(5, 'Please enter street address and house/flat number'),
  city: z.string().trim().min(2, 'Please enter your city'),
  state: z.string().trim().optional().default(''),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Please enter a valid 6-digit PIN code'),
  notes: z.string().optional().default(''),
  saveAddress: z.boolean().optional().default(true),
});

type CheckoutFormData = z.infer<typeof addressSchema>;

interface PaymentConfigResponse {
  gateway: string;
  configured: boolean;
  keyId: string | null;
  currency: string;
  supportedMethods: string[];
  setupMessage: string | null;
}

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const MULTI_UPI_APPS = [
  { id: 'Google Pay', label: 'Google Pay', tag: 'GPay' },
  { id: 'PhonePe', label: 'PhonePe', tag: 'PhonePe' },
  { id: 'Paytm', label: 'Paytm', tag: 'Paytm' },
  { id: 'BHIM / Any UPI App', label: 'BHIM / Other UPI', tag: 'BHIM' },
] as const;

const CARD_MODES = [
  {
    id: 'Card on Delivery (Portable POS)',
    label: 'Card on Delivery (Portable POS Swipe)',
    description: 'Pay via Visa, Mastercard, or RuPay tap/swipe machine on delivery.',
  },
  {
    id: 'Request Secure Card Payment Link',
    label: 'Request Card Payment Link',
    description: 'Receive a secure checkout link for Debit/Credit Card prior to dispatch.',
  },
] as const;

export function Checkout() {
  const navigate = useNavigate();
  const { items, getSubtotal, clearCart } = useCartStore();
  const { user, session, profile } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigResponse | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'cod' | 'razorpay'>('upi');
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>(MULTI_UPI_APPS[0].id);
  const [selectedCardMode, setSelectedCardMode] = useState<string>(CARD_MODES[0].id);
  const [upiReference, setUpiReference] = useState('');
  const [upiScannerOpen, setUpiScannerOpen] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<CheckoutFormData | null>(null);
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<CustomerOrder | null>(null);
  const [gatewayNotice, setGatewayNotice] = useState<string | null>(null);

  const subtotal = getSubtotal();
  const shipping = 0;
  const totalAmount = subtotal + shipping;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      full_name: profile?.full_name || String(user?.user_metadata?.full_name || ''),
      phone: profile?.phone || String(user?.user_metadata?.phone || ''),
      address_line: profile?.address || '',
      city: profile?.city || '',
      state: '',
      pincode: profile?.pincode || '',
      notes: '',
      saveAddress: true,
    },
  });

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      // Load Razorpay capability status from backend
      try {
        const cfg = await apiRequest<PaymentConfigResponse>('/api/payments/config');
        if (active) setPaymentConfig(cfg);
      } catch {
        if (active) {
          setPaymentConfig({
            gateway: 'razorpay',
            configured: false,
            keyId: null,
            currency: 'INR',
            supportedMethods: ['upi', 'card', 'netbanking'],
            setupMessage:
              'Backend payment server is unreachable or Razorpay keys are not yet configured.',
          });
        }
      }

      // Load saved customer addresses
      if (!user) return;
      let loaded: CustomerAddress[] = [];
      if (session?.access_token) {
        try {
          const res = await apiRequest<{ addresses: CustomerAddress[] }>(
            '/api/customer/addresses',
            {},
            session.access_token
          );
          loaded = res.addresses || [];
        } catch {
          // Fallback to Supabase direct query
        }
      }

      if (loaded.length === 0 && supabase) {
        try {
          const { data } = await supabase
            .from('addresses')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
          if (data) {
            loaded = (data as CustomerAddress[]).sort(
              (a, b) => Number(Boolean(b.is_default)) - Number(Boolean(a.is_default))
            );
          }
        } catch {
          // Non-fatal
        }
      }

      if (!active) return;
      setSavedAddresses(loaded);
      if (loaded.length > 0) {
        const defaultAddr = loaded.find((a) => a.is_default) || loaded[0];
        setSelectedAddressId(defaultAddr.id);
        setValue('full_name', defaultAddr.full_name);
        setValue('phone', defaultAddr.phone);
        setValue('address_line', defaultAddr.address_line);
        setValue('city', defaultAddr.city);
        setValue('state', defaultAddr.state || '');
        setValue('pincode', defaultAddr.pincode);
      }
    }

    void loadInitialData();
    return () => {
      active = false;
    };
  }, [user, session, setValue]);

  const handleSelectAddress = (addr: CustomerAddress | 'new') => {
    if (addr === 'new') {
      setSelectedAddressId('new');
      setValue('full_name', profile?.full_name || '');
      setValue('phone', profile?.phone || '');
      setValue('address_line', profile?.address || '');
      setValue('city', profile?.city || '');
      setValue('state', '');
      setValue('pincode', profile?.pincode || '');
      return;
    }

    setSelectedAddressId(addr.id);
    setValue('full_name', addr.full_name);
    setValue('phone', addr.phone);
    setValue('address_line', addr.address_line);
    setValue('city', addr.city);
    setValue('state', addr.state || '');
    setValue('pincode', addr.pincode);
  };

  const initiatePaymentForOrder = async (order: CustomerOrder, data: CheckoutFormData) => {
    if (!session?.access_token) {
      setPaymentError('Your session expired. Please sign in again.');
      return;
    }

    try {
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
      if (!scriptLoaded || !window.Razorpay) {
        setPaymentError('Could not load Razorpay Checkout script. Please check your internet connection.');
        setProcessing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: rzOrder.keyId,
        amount: rzOrder.amount,
        currency: rzOrder.currency,
        name: 'MSP FURNITURES',
        description: `Order ${rzOrder.orderNumber}`,
        order_id: rzOrder.razorpayOrderId,
        prefill: {
          name: data.full_name,
          email: user?.email || '',
          contact: data.phone,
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
                description: `Order ${order.order_number} has been confirmed.`,
                type: 'success',
              });
              navigate(`/order-confirmation/${order.id}`, { replace: true });
            } else {
              setPaymentError('Payment verification failed. Your order was not marked as paid.');
            }
          } catch (err: any) {
            setPaymentError(
              err?.message || 'Backend payment signature verification failed. Order remains unpaid.'
            );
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
                    reason: 'Customer cancelled payment window.',
                  }),
                },
                session.access_token
              );
            } catch {
              // Non-fatal
            }
            setPaymentError('Payment was cancelled before completion. No payment was captured.');
            setProcessing(false);
          },
        },
      });

      rzp.on('payment.failed', async (resp: any) => {
        const reason = resp?.error?.description || 'Payment failed at gateway.';
        try {
          await apiRequest(
            '/api/payments/razorpay/failure',
            {
              method: 'POST',
              body: JSON.stringify({
                orderId: order.id,
                razorpay_order_id: rzOrder.razorpayOrderId,
                razorpay_payment_id: resp?.error?.metadata?.payment_id || '',
                status: 'failed',
                reason,
              }),
            },
            session.access_token
          );
        } catch {
          // Non-fatal
        }
        setPaymentError(`Payment failed: ${reason} Your order has NOT been marked as paid.`);
        setProcessing(false);
      });

      rzp.open();
    } catch (err: any) {
      if (err?.code === 'RAZORPAY_NOT_CONFIGURED' || err?.status === 503) {
        setGatewayNotice(
          err.message ||
            'Razorpay credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured on backend/.env.'
        );
      } else {
        setPaymentError(err?.message || 'Unable to start Razorpay checkout.');
      }
      setProcessing(false);
    }
  };

  const finalizeOrder = async (data: CheckoutFormData) => {
    if (!user || !session) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }

    setProcessing(true);
    setPaymentError(null);
    setGatewayNotice(null);

    try {
      // Optionally save new address for future orders
      if (selectedAddressId === 'new' && data.saveAddress) {
        try {
          await apiRequest(
            '/api/customer/addresses',
            {
              method: 'POST',
              body: JSON.stringify({
                label: 'Delivery Address',
                full_name: data.full_name,
                phone: data.phone,
                address_line: data.address_line,
                city: data.city,
                state: data.state,
                pincode: data.pincode,
                is_default: savedAddresses.length === 0,
              }),
            },
            session.access_token
          );
        } catch {
          // Non-fatal if address save fails
        }
      }

      // Create or reuse pending order on backend
      let order = createdOrder;
      const cleanedUpiRef = paymentMethod === 'upi' ? upiReference.trim() : '';
      const methodNote =
        paymentMethod === 'upi'
          ? `Payment: UPI (${selectedUpiApp})${cleanedUpiRef ? ` (UTR/Ref: ${cleanedUpiRef})` : ''}`
          : paymentMethod === 'card'
          ? `Payment: Credit / Debit Card (${selectedCardMode})`
          : paymentMethod === 'cod'
          ? 'Payment: Cash / Pay on Delivery'
          : 'Payment: Online Gateway';
      const combinedNotes = [data.notes.trim(), methodNote].filter(Boolean).join(' | ');
      const initialPaymentStatus =
        paymentMethod === 'cod' || paymentMethod === 'card' ? 'Unpaid' : 'Pending';

      if (!order) {
        try {
          const res = await apiRequest<{ order: CustomerOrder }>(
            '/api/customer/checkout/create-order',
            {
              method: 'POST',
              body: JSON.stringify({
                items,
                shipping_address: {
                  full_name: data.full_name,
                  phone: data.phone,
                  address_line: data.address_line,
                  city: data.city,
                  state: data.state,
                  pincode: data.pincode,
                },
                notes: data.notes,
                payment_method: paymentMethod,
                upi_app: paymentMethod === 'upi' ? selectedUpiApp : '',
                upi_reference: cleanedUpiRef,
                card_option: paymentMethod === 'card' ? selectedCardMode : '',
              }),
            },
            session.access_token
          );
          order = res.order;
          setCreatedOrder(order);
        } catch (backendErr: any) {
          // Fallback: create order directly via Supabase RLS if backend unreachable or schema partially migrated
          if (supabase) {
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

            let { data: sbOrder, error: sbErr } = await supabase
              .from('orders')
              .insert({
                user_id: user.id,
                order_number: orderNumber,
                status: 'Pending',
                payment_status: initialPaymentStatus,
                payment_method: paymentMethod,
                subtotal_amount: subtotal,
                shipping_amount: shipping,
                total_amount: totalAmount,
                shipping_address: {
                  full_name: data.full_name,
                  phone: data.phone,
                  address_line: data.address_line,
                  city: data.city,
                  state: data.state,
                  pincode: data.pincode,
                },
                items: snapshotItems,
                notes: combinedNotes,
              })
              .select()
              .single();

            // Compatibility fallback for earlier orders table before schema upgrade
            if (
              sbErr &&
              (sbErr.message.toLowerCase().includes('schema cache') ||
                sbErr.message.toLowerCase().includes('column'))
            ) {
              const legacyNotes = [
                combinedNotes,
                `Delivery: ${data.full_name}, ${data.phone}, ${data.address_line}, ${data.city}${data.state ? `, ${data.state}` : ''} - ${data.pincode}`,
              ]
                .filter(Boolean)
                .join(' | ');

              const legacyRes = await supabase
                .from('orders')
                .insert({
                  user_id: user.id,
                  order_number: orderNumber,
                  status: 'Pending',
                  items: snapshotItems,
                  total_amount: totalAmount,
                  notes: legacyNotes,
                })
                .select()
                .single();

              sbOrder = legacyRes.data;
              sbErr = legacyRes.error;
            }

            if (sbErr || !sbOrder) {
              throw new Error(backendErr?.message || sbErr?.message || 'Unable to create order.');
            }
            order = {
              ...(sbOrder as CustomerOrder),
              payment_method: (sbOrder as CustomerOrder).payment_method || paymentMethod,
              payment_status: (sbOrder as CustomerOrder).payment_status || initialPaymentStatus,
              shipping_address: (sbOrder as CustomerOrder).shipping_address || {
                full_name: data.full_name,
                phone: data.phone,
                address_line: data.address_line,
                city: data.city,
                state: data.state,
                pincode: data.pincode,
              },
            };
            setCreatedOrder(order);
          } else {
            throw backendErr;
          }
        }
      }

      if (!order) {
        throw new Error('Order could not be initialized.');
      }

      if (paymentMethod === 'razorpay' || (paymentMethod === 'card' && selectedCardMode === 'razorpay')) {
        await initiatePaymentForOrder(order, data);
        return;
      }

      setUpiScannerOpen(false);
      clearCart();
      showToast({
        title:
          paymentMethod === 'upi'
            ? 'Order Placed — Pending UPI Verification'
            : paymentMethod === 'card'
            ? 'Card Order Confirmed'
            : 'Order Placed (Pay on Delivery)',
        description: `Order ${order.order_number} has been recorded.`,
        type: 'success',
      });
      setProcessing(false);
      navigate(`/order-confirmation/${order.id}`, {
        replace: true,
        state: { fallbackOrder: order },
      });
    } catch (err: any) {
      setUpiScannerOpen(false);
      setPaymentError(err?.message || 'Checkout failed. Please try again.');
      setProcessing(false);
    }
  };

  const onSubmit = async (data: CheckoutFormData) => {
    if (!user || !session) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }

    if (paymentMethod === 'upi') {
      setPaymentError(null);
      setPendingFormData(data);
      setUpiScannerOpen(true);
      return;
    }

    await finalizeOrder(data);
  };

  if (items.length === 0 && !createdOrder) {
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
        title="Secure Checkout"
        description="Complete your MSP FURNITURES delivery details and secure Razorpay payment."
      />

      <section className="py-10 sm:py-14 bg-cream min-h-[75vh]">
        <div className="editorial-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark mb-1.5">
                Order & Payment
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
                <p className="font-semibold">Payment Not Completed</p>
                <p className="text-xs mt-0.5">{paymentError}</p>
              </div>
            </div>
          )}

          {gatewayNotice && (
            <div className="mb-6 rounded-xl border border-gold bg-white p-5 space-y-3 shadow-card">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-walnut shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm text-chocolate">
                  <p className="font-semibold">
                    Order Saved ({createdOrder?.order_number}) — Payment Pending
                  </p>
                  <p className="text-xs text-chocolate/75 leading-relaxed">{gatewayNotice}</p>
                  <p className="text-xs text-chocolate/75">
                    Your order has <strong>not</strong> been marked as paid. Once Razorpay keys are
                    configured in <code>backend/.env</code>, you can complete payment.
                  </p>
                </div>
              </div>
              {createdOrder && (
                <Link
                  to={`/orders/${createdOrder.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-walnut text-cream text-xs font-medium hover:bg-chocolate"
                >
                  View Pending Order Details
                </Link>
              )}
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Delivery Address Form */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-6">
              <div className="flex items-center gap-2.5 pb-4 border-b border-beige">
                <MapPin className="w-5 h-5 text-walnut" />
                <h2 className="font-serif text-2xl font-semibold text-chocolate">
                  Delivery Details
                </h2>
              </div>

              {/* Saved Address Selector */}
              {savedAddresses.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-chocolate/70">
                    Select Saved Address
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((addr) => {
                      const active = selectedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => handleSelectAddress(addr)}
                          className={cn(
                            'text-left p-3.5 rounded-xl border transition-all text-xs space-y-1',
                            active
                              ? 'border-walnut bg-cream ring-1 ring-walnut'
                              : 'border-beige bg-white hover:border-walnut/40'
                          )}
                        >
                          <div className="flex items-center justify-between font-semibold text-chocolate">
                            <span>{addr.label}</span>
                            {addr.is_default && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-beige text-walnut">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-chocolate/80">{addr.full_name}</p>
                          <p className="text-chocolate/65 line-clamp-2">
                            {addr.address_line}, {addr.city} - {addr.pincode}
                          </p>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => handleSelectAddress('new')}
                      className={cn(
                        'text-left p-3.5 rounded-xl border border-dashed transition-all text-xs flex items-center justify-center font-medium',
                        selectedAddressId === 'new'
                          ? 'border-walnut bg-cream text-walnut'
                          : 'border-beige text-chocolate/70 hover:border-walnut/40'
                      )}
                    >
                      + Use a New Delivery Address
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="checkout-name"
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
                    htmlFor="checkout-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="checkout-phone"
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

              <div>
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                >
                  Street Address / Landmark *
                </label>
                <textarea
                  id="checkout-address"
                  rows={2}
                  {...register('address_line')}
                  placeholder="House / Flat No., Building, Street, Locality"
                  className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
                {errors.address_line && (
                  <p className="text-xs text-red-700 mt-1">{errors.address_line.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="checkout-city"
                    className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                  >
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    {...register('city')}
                    className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {errors.city && (
                    <p className="text-xs text-red-700 mt-1">{errors.city.message}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-state"
                    className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                  >
                    State
                  </label>
                  <input
                    id="checkout-state"
                    type="text"
                    {...register('state')}
                    placeholder="e.g. Telangana"
                    className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-pincode"
                    className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                  >
                    PIN Code *
                  </label>
                  <input
                    id="checkout-pincode"
                    type="text"
                    {...register('pincode')}
                    placeholder="500001"
                    className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                  {errors.pincode && (
                    <p className="text-xs text-red-700 mt-1">{errors.pincode.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="block text-xs font-semibold uppercase tracking-wider text-chocolate/80 mb-1.5"
                >
                  Delivery / Floor Access Notes (Optional)
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  {...register('notes')}
                  placeholder="e.g. Service elevator available, preferred afternoon delivery"
                  className="w-full px-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
              </div>

              {selectedAddressId === 'new' && (
                <label className="inline-flex items-center gap-2.5 text-xs text-chocolate/80 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('saveAddress')}
                    className="w-4 h-4 rounded border-walnut/40 text-walnut focus:ring-gold"
                  />
                  <span>Save this delivery address to my account</span>
                </label>
              )}
            </div>

            {/* Order Review & Payment Column */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-beige p-6 sm:p-8 shadow-card space-y-5 sticky top-28">
              <h2 className="font-serif text-2xl font-semibold text-chocolate">
                Order Review
              </h2>

              <div className="divide-y divide-beige max-h-72 overflow-y-auto pr-1">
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

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-chocolate/80">
                  Select Payment Option
                </p>

                <div className="space-y-2.5">
                  {/* Option 1: Multi-UPI */}
                  <div
                    className={cn(
                      'rounded-xl border transition-colors',
                      paymentMethod === 'upi'
                        ? 'border-walnut bg-cream/60'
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
                          <Smartphone className="w-4 h-4 text-walnut" />
                          UPI (GPay, PhonePe, Paytm &amp; BHIM)
                        </span>
                        <p className="text-chocolate/70 mt-0.5">
                          Choose your UPI app, then scan our QR code on the next step.
                        </p>
                      </div>
                    </label>

                    {paymentMethod === 'upi' && (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-beige/70 space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-walnut">
                          Select UPI App
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {MULTI_UPI_APPS.map((app) => (
                            <button
                              key={app.id}
                              type="button"
                              onClick={() => setSelectedUpiApp(app.id)}
                              className={cn(
                                'px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors flex items-center justify-between',
                                selectedUpiApp === app.id
                                  ? 'border-walnut bg-white text-chocolate shadow-sm'
                                  : 'border-beige bg-white/70 text-chocolate/75 hover:border-walnut/40'
                              )}
                            >
                              <span>{app.label}</span>
                              {selectedUpiApp === app.id && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-walnut shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option 2: Credit / Debit Card */}
                  <div
                    className={cn(
                      'rounded-xl border transition-colors',
                      paymentMethod === 'card'
                        ? 'border-walnut bg-cream/60'
                        : 'border-beige bg-white hover:border-walnut/40'
                    )}
                  >
                    <label className="flex items-start gap-3 p-3.5 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="card"
                        checked={paymentMethod === 'card'}
                        onChange={() => setPaymentMethod('card')}
                        className="mt-1 text-walnut focus:ring-walnut"
                      />
                      <div className="flex-1 text-xs">
                        <span className="font-semibold text-chocolate flex items-center gap-1.5 text-sm">
                          <CreditCard className="w-4 h-4 text-walnut" />
                          Credit / Debit Card
                        </span>
                        <p className="text-chocolate/70 mt-0.5">
                          Visa, Mastercard, RuPay &amp; Maestro supported.
                        </p>
                      </div>
                    </label>

                    {paymentMethod === 'card' && (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-beige/70 space-y-2">
                        <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-walnut">
                          <span className="px-2 py-0.5 rounded bg-white border border-beige">
                            Visa
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-beige">
                            Mastercard
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-beige">
                            RuPay
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {CARD_MODES.map((mode) => (
                            <label
                              key={mode.id}
                              className={cn(
                                'flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs',
                                selectedCardMode === mode.id
                                  ? 'border-walnut bg-white'
                                  : 'border-beige bg-white/70'
                              )}
                            >
                              <input
                                type="radio"
                                name="cardMode"
                                value={mode.id}
                                checked={selectedCardMode === mode.id}
                                onChange={() => setSelectedCardMode(mode.id)}
                                className="mt-0.5 text-walnut focus:ring-walnut"
                              />
                              <div>
                                <p className="font-medium text-chocolate">{mode.label}</p>
                                <p className="text-[11px] text-chocolate/65">{mode.description}</p>
                              </div>
                            </label>
                          ))}
                          {paymentConfig?.configured && (
                            <label
                              className={cn(
                                'flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs',
                                selectedCardMode === 'razorpay'
                                  ? 'border-walnut bg-white'
                                  : 'border-beige bg-white/70'
                              )}
                            >
                              <input
                                type="radio"
                                name="cardMode"
                                value="razorpay"
                                checked={selectedCardMode === 'razorpay'}
                                onChange={() => setSelectedCardMode('razorpay')}
                                className="mt-0.5 text-walnut focus:ring-walnut"
                              />
                              <div>
                                <p className="font-medium text-chocolate">
                                  Pay Online Now via Razorpay
                                </p>
                                <p className="text-[11px] text-chocolate/65">
                                  Instant verified card payment gateway.
                                </p>
                              </div>
                            </label>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option 3: Cash / Pay on Delivery */}
                  <label
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors',
                      paymentMethod === 'cod'
                        ? 'border-walnut bg-cream/70'
                        : 'border-beige bg-white hover:border-walnut/40'
                    )}
                  >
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
                        Confirm your furniture order now and settle payment at delivery.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-3.5 px-6 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-sm font-semibold tracking-wide transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {paymentMethod === 'razorpay'
                        ? 'Initializing Payment...'
                        : 'Confirming Order...'}
                    </span>
                  </>
                ) : (
                  <>
                    {paymentMethod === 'upi' ? (
                      <QrCode className="w-4 h-4" />
                    ) : paymentMethod === 'card' ? (
                      <CreditCard className="w-4 h-4" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                    <span>
                      {paymentMethod === 'upi'
                        ? 'Confirm with UPI'
                        : paymentMethod === 'card'
                        ? selectedCardMode === 'razorpay'
                          ? 'Pay with Card'
                          : 'Confirm Card Order'
                        : paymentMethod === 'cod'
                        ? 'Place Order (Pay on Delivery)'
                        : 'Proceed to Payment'}
                    </span>
                  </>
                )}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-chocolate/60">
                <ShieldCheck className="w-3.5 h-3.5 text-[#256D4B]" />
                <span>
                  {paymentMethod === 'upi'
                    ? 'Click Confirm with UPI to open your UPI QR code scanner.'
                    : paymentMethod === 'card'
                    ? 'Card payment details are never stored insecurely on this website.'
                    : 'Our showroom team will confirm delivery timing by phone.'}
                </span>
              </p>
            </div>
          </form>
        </div>
      </section>

      {/* Post-Confirmation UPI QR Code Scanner Modal */}
      {upiScannerOpen && pendingFormData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upi-scanner-title"
          className="fixed inset-0 z-50 bg-chocolate/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-3xl border border-beige shadow-elevated max-w-md w-full p-6 sm:p-7 space-y-5 relative my-8">
            <button
              type="button"
              onClick={() => setUpiScannerOpen(false)}
              disabled={processing}
              aria-label="Close UPI scanner"
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-cream text-chocolate/70 hover:text-chocolate"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1.5 pr-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-dark">
                {selectedUpiApp} · UPI Payment
              </p>
              <h2 id="upi-scanner-title" className="font-serif text-2xl font-semibold text-chocolate">
                Scan QR Code to Pay
              </h2>
              <p className="text-sm text-chocolate/80">
                Payable Amount:{' '}
                <strong className="text-chocolate font-bold">{formatINR(totalAmount)}</strong>
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5">
              {MULTI_UPI_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedUpiApp(app.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors',
                    selectedUpiApp === app.id
                      ? 'bg-walnut text-cream border-walnut'
                      : 'bg-cream text-chocolate border-beige hover:border-walnut/50'
                  )}
                >
                  {app.tag}
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-cream/70 border border-gold/50 p-4 text-center space-y-3">
              <div className="inline-block rounded-2xl bg-white p-3 border border-beige shadow-sm">
                <img
                  src="/images/upi-qr-scanner.jpg"
                  alt="MSP FURNITURES UPI QR Code Scanner"
                  className="w-56 h-56 sm:w-64 sm:h-64 object-contain mx-auto rounded-lg"
                />
              </div>
              <p className="text-xs text-chocolate/75 leading-relaxed">
                Open <strong>{selectedUpiApp}</strong> on your phone and scan this QR code to pay{' '}
                <strong>{formatINR(totalAmount)}</strong>.
              </p>
            </div>

            <div>
              <label
                htmlFor="checkout-upi-ref"
                className="block text-[11px] font-semibold uppercase tracking-wider text-chocolate/75 mb-1.5"
              >
                UPI Transaction ID / UTR (Optional)
              </label>
              <input
                id="checkout-upi-ref"
                type="text"
                value={upiReference}
                onChange={(e) => setUpiReference(e.target.value)}
                placeholder="e.g. 432198765432 (12-digit UTR after paying)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setUpiScannerOpen(false)}
                disabled={processing}
                className="sm:w-1/3 py-3 px-4 rounded-md border border-beige hover:bg-cream text-xs font-semibold text-chocolate"
              >
                Back
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => finalizeOrder(pendingFormData)}
                className="sm:w-2/3 py-3 px-5 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Placing Order...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>I Have Paid — Complete Order</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
