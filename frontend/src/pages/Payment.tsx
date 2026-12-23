import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { apiRequest } from '../config/api';
import { supabase } from '../config/supabase';
import { useAuthStore } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { CustomerOrder } from '../types';
import { cn, formatINR } from '../utils/format';
import {
  UPI_PAYMENT_APPS,
  UpiAppId,
  buildUpiAppDeepLink,
  extractUpiAppFromNotes,
  getEstimatedDeliveryDates,
  getUpiAppOption,
} from '../utils/orderTracking';
import { SeoHead } from '../components/SeoHead';

interface QrPaymentResponse {
  orderId: string;
  orderNumber: string;
  amount: number;
  currency: string;
  merchantName: string;
  upiId?: string;
  upiUri: string;
  qrDataUrl: string;
  qrSource: 'merchant-upi-uri' | 'razorpay-dynamic-qr';
  paymentStatus: string;
  verificationRequired: boolean;
  gatewayVerificationAvailable: boolean;
}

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

function getStatusBadgeClasses(status?: string) {
  switch (status) {
    case 'Paid':
      return 'bg-[#256D4B]/10 text-[#256D4B] border-[#256D4B]/30';
    case 'Pending Verification':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'Failed':
      return 'bg-red-50 text-red-800 border-red-200';
    case 'Cancelled':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-cream text-walnut border-beige';
  }
}

export function Payment() {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, session } = useAuthStore();
  const clearCart = useCartStore((s) => s.clearCart);
  const showToast = useToastStore((s) => s.showToast);

  const initialState = (location.state as { order?: CustomerOrder; upiApp?: UpiAppId } | null) ?? null;
  const initialOrder = initialState?.order ?? null;

  const [order, setOrder] = useState<CustomerOrder | null>(initialOrder);
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppId>(
    initialState?.upiApp || extractUpiAppFromNotes(initialOrder?.notes)
  );
  const [qrData, setQrData] = useState<QrPaymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrError, setQrError] = useState<string | null>(null);
  const [utrReference, setUtrReference] = useState('');
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);
  const [copiedUpiId, setCopiedUpiId] = useState(false);
  const [verifyingGateway, setVerifyingGateway] = useState(false);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const loadOrderAndQr = useCallback(async () => {
    if (!orderId || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setQrError(null);

    try {
      let currentOrder = initialOrder;

      if (session?.access_token) {
        try {
          const orderRes = await apiRequest<{ order: CustomerOrder }>(
            `/api/customer/orders/${orderId}`,
            {},
            session.access_token
          );
          if (orderRes.order) {
            currentOrder = orderRes.order;
          }
        } catch {
          // Fall back to direct Supabase check if API offline
        }
      }

      if (!currentOrder && supabase) {
        const { data } = await supabase
          .from('orders')
          .select('*')
          .eq('id', orderId)
          .eq('user_id', user.id)
          .maybeSingle();
        if (data) currentOrder = data as CustomerOrder;
      }

      setOrder(currentOrder);
      if (!initialState?.upiApp && currentOrder?.notes) {
        setSelectedUpiApp(extractUpiAppFromNotes(currentOrder.notes));
      }

      if (!currentOrder) {
        setLoading(false);
        return;
      }

      if (currentOrder.payment_status === 'Paid') {
        clearCart();
        setLoading(false);
        return;
      }

      if (session?.access_token) {
        try {
          const qr = await apiRequest<QrPaymentResponse>(
            '/api/payments/upi/generate-qr',
            {
              method: 'POST',
              body: JSON.stringify({ orderId: currentOrder.id }),
            },
            session.access_token
          );
          setQrData(qr);
        } catch (err: any) {
          setQrError(
            err?.message ||
              'Could not generate dynamic UPI QR code. Check backend/.env MERCHANT_UPI_ID or Razorpay configuration.'
          );
        }
      } else {
        setQrError('Please sign in again to generate a secure payment QR code.');
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, user, session, initialOrder, clearCart]);

  useEffect(() => {
    void loadOrderAndQr();
  }, [loadOrderAndQr]);

  const refreshOrderStatus = useCallback(async () => {
    if (!orderId || !session?.access_token) return;
    setCheckingStatus(true);
    try {
      const res = await apiRequest<{ order: CustomerOrder }>(
        `/api/customer/orders/${orderId}`,
        {},
        session.access_token
      );
      if (res.order) {
        setOrder(res.order);
        if (res.order.payment_status === 'Paid') {
          clearCart();
          showToast({
            title: 'Payment Verified!',
            description: `Order ${res.order.order_number} is now Confirmed.`,
            type: 'success',
          });
          navigate(`/order-confirmation/${res.order.id}`, {
            replace: true,
            state: { fallbackOrder: res.order },
          });
        }
      }
    } catch {
      // Ignore silent poll errors
    } finally {
      setCheckingStatus(false);
    }
  }, [orderId, session, clearCart, showToast, navigate]);

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !session?.access_token) return;
    const cleaned = utrReference.trim();
    if (cleaned.length < 8) {
      showToast({
        title: 'Invalid UTR / Transaction Reference',
        description: 'Enter at least 8 characters from your UPI payment receipt.',
        type: 'warning',
      });
      return;
    }

    setSubmittingUtr(true);
    try {
      const res = await apiRequest<{
        recorded: boolean;
        paymentStatus: string;
        order?: CustomerOrder;
        message?: string;
      }>(
        '/api/payments/upi/submit-reference',
        {
          method: 'POST',
          body: JSON.stringify({ orderId: order.id, utrReference: cleaned }),
        },
        session.access_token
      );

      if (res.order) {
        setOrder(res.order);
      } else {
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                payment_status: res.paymentStatus || 'Pending Verification',
                payment_transaction_id: cleaned,
              }
            : prev
        );
      }

      clearCart();
      showToast({
        title: 'UTR Reference Submitted',
        description:
          'Your order is marked Pending Verification and will confirm once payment is verified.',
        type: 'info',
      });
    } catch (err: any) {
      showToast({
        title: 'Could not submit reference',
        description: err?.message || 'Please check the UTR reference and try again.',
        type: 'error',
      });
    } finally {
      setSubmittingUtr(false);
    }
  };

  const handleVerifiedGatewayCheckout = async () => {
    if (!order || !session?.access_token) return;
    setVerifyingGateway(true);
    setGatewayError(null);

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
      const RazorpayCtor = (window as any).Razorpay;
      if (!scriptLoaded || !RazorpayCtor) {
        setGatewayError('Could not load Razorpay Checkout script. Please check your connection.');
        setVerifyingGateway(false);
        return;
      }

      const rzp = new RazorpayCtor({
        key: rzOrder.keyId,
        amount: rzOrder.amount,
        currency: rzOrder.currency,
        name: qrData?.merchantName || 'MSP FURNITURES',
        description: `Order ${rzOrder.orderNumber}`,
        order_id: rzOrder.razorpayOrderId,
        prefill: {
          name: order.shipping_address?.full_name || '',
          email: user?.email || '',
          contact: order.shipping_address?.phone || '',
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
                description: `Order ${order.order_number} is paid.`,
                type: 'success',
              });
              navigate(`/order-confirmation/${order.id}`, {
                replace: true,
                state: { fallbackOrder: verification.order },
              });
            } else {
              setGatewayError('Payment signature could not be verified. Order remains unpaid.');
            }
          } catch (err: any) {
            setGatewayError(err?.message || 'Verification failed on server. Order not marked paid.');
          } finally {
            setVerifyingGateway(false);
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
                    reason: 'Customer closed payment modal.',
                  }),
                },
                session.access_token
              );
              setOrder((prev) => (prev ? { ...prev, payment_status: 'Cancelled' } : prev));
            } catch {
              // Non-fatal
            }
            setGatewayError('Payment cancelled before completion.');
            setVerifyingGateway(false);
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
          setOrder((prev) => (prev ? { ...prev, payment_status: 'Failed' } : prev));
        } catch {
          // Non-fatal
        }
        setGatewayError(`Payment failed: ${reason} Order was NOT marked paid.`);
        setVerifyingGateway(false);
      });

      rzp.open();
    } catch (err: any) {
      setGatewayError(err?.message || 'Unable to start Razorpay checkout.');
      setVerifyingGateway(false);
    }
  };

  if (loading) {
    return (
      <section className="section-padding bg-cream min-h-[70vh] flex items-center justify-center">
        <div className="bg-white rounded-2xl border border-beige p-10 text-center shadow-card space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-walnut mx-auto" />
          <p className="text-sm text-chocolate/75">Generating dynamic UPI payment QR code...</p>
        </div>
      </section>
    );
  }

  if (!order) {
    return (
      <section className="section-padding bg-cream min-h-[70vh]">
        <div className="editorial-container max-w-lg mx-auto bg-white rounded-2xl border border-beige p-10 text-center shadow-card space-y-4">
          <h1 className="font-serif text-2xl font-semibold text-chocolate">Order Not Found</h1>
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut text-cream text-sm font-medium"
          >
            Go to My Orders
          </Link>
        </div>
      </section>
    );
  }

  const isPaid = order.payment_status === 'Paid';

  return (
    <>
      <SeoHead
        title={`Pay for Order ${order.order_number}`}
        description="Dynamic UPI QR code payment with exact order total and server-verified status for MSP FURNITURES."
      />

      <section className="py-10 sm:py-14 bg-cream min-h-[78vh]">
        <div className="editorial-container max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <Link
              to={`/orders/${order.id}`}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-walnut hover:text-chocolate"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>View Order Details</span>
            </Link>

            <button
              type="button"
              onClick={refreshOrderStatus}
              disabled={checkingStatus}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-beige bg-white hover:bg-cream text-xs font-semibold text-chocolate"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
              <span>Refresh Payment Status</span>
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-beige shadow-elevated overflow-hidden">
            {/* Header Bar */}
            <div className="bg-chocolate text-cream p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-gold font-semibold">
                  {qrData?.merchantName || 'MSP FURNITURES'} · Dynamic UPI Payment
                </p>
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
                  Order {order.order_number}
                </h1>
                <p className="text-xs text-cream/75 mt-1 font-mono">Order ID: {order.id}</p>
                <p className="text-xs text-cream/85 mt-1.5 inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-gold" />
                  <span>
                    Estimated Delivery: {getEstimatedDeliveryDates(order.created_at, order.status).shortDateLabel}
                  </span>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs uppercase tracking-wider text-cream/75">Total Amount</p>
                <p className="font-serif text-3xl font-bold text-gold">
                  {formatINR(qrData?.amount ?? order.total_amount)}
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full border text-xs font-semibold ${getStatusBadgeClasses(
                    order.payment_status
                  )}`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Status: {order.payment_status || 'Pending'}</span>
                </span>
              </div>
            </div>

            {isPaid ? (
              <div className="p-8 sm:p-12 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-[#256D4B]/10 text-[#256D4B] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-chocolate">
                  Payment Verified &amp; Order Confirmed!
                </h2>
                <p className="text-sm text-chocolate/75 max-w-md mx-auto">
                  We received verified payment confirmation for order{' '}
                  <strong>{order.order_number}</strong>.
                </p>
                <Link
                  to={`/order-confirmation/${order.id}`}
                  state={{ fallbackOrder: order }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium"
                >
                  View Order Confirmation
                </Link>
              </div>
            ) : (
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Dynamic QR Code Column */}
                <div className="lg:col-span-6 bg-cream/60 rounded-2xl border border-gold/50 p-6 text-center space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-walnut flex items-center justify-center gap-1.5">
                      <QrCode className="w-4 h-4" />
                      <span>Dynamic UPI QR Code</span>
                    </p>
                    <p className="text-xs text-chocolate/70">
                      Amount{' '}
                      <strong className="text-chocolate">
                        {formatINR(qrData?.amount ?? order.total_amount)}
                      </strong>{' '}
                      is locked inside this QR automatically
                    </p>
                  </div>

                  {qrError ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-left text-xs text-amber-950 space-y-2"
                    >
                      <p className="font-semibold flex items-center gap-1.5 text-sm">
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>UPI QR Not Configured on Backend</span>
                      </p>
                      <p className="leading-relaxed">{qrError}</p>
                    </div>
                  ) : qrData ? (
                    <>
                      <div className="inline-block rounded-2xl bg-white p-3.5 border border-beige shadow-sm">
                        <img
                          src={qrData.qrDataUrl}
                          alt={`Dynamic UPI QR Code for ${order.order_number}`}
                          className="w-60 h-60 sm:w-64 sm:h-64 object-contain mx-auto"
                        />
                      </div>

                      <div className="text-xs text-chocolate/80 space-y-1">
                        <p>
                          Merchant: <strong className="text-chocolate">{qrData.merchantName}</strong>
                        </p>
                        {qrData.upiId && (
                          <p className="inline-flex items-center gap-2 font-mono text-chocolate">
                            <span>UPI ID: {qrData.upiId}</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(qrData.upiId || '');
                                setCopiedUpiId(true);
                                setTimeout(() => setCopiedUpiId(false), 2000);
                              }}
                              className="p-1 rounded hover:bg-white text-walnut"
                              title="Copy UPI ID"
                            >
                              {copiedUpiId ? (
                                <Check className="w-3.5 h-3.5 text-[#256D4B]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </p>
                        )}
                      </div>

                      {/* UPI App Options + Deep-Link Launchers */}
                      {qrData.upiUri && (
                        <div className="space-y-3 pt-2">
                          <div className="space-y-2 text-left">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-walnut">
                              Pay with UPI App (PhonePe / GPay / Paytm / Others)
                            </p>
                            <div
                              className="grid grid-cols-2 gap-2"
                              role="radiogroup"
                              aria-label="Choose UPI payment app"
                            >
                              {UPI_PAYMENT_APPS.map((app) => {
                                const active = selectedUpiApp === app.id;
                                return (
                                  <button
                                    key={app.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => setSelectedUpiApp(app.id)}
                                    className={cn(
                                      'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors',
                                      active
                                        ? 'border-walnut bg-white text-chocolate font-semibold shadow-sm'
                                        : 'border-beige bg-white/75 text-chocolate/80 hover:border-walnut/40'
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
                          </div>

                          {selectedUpiApp !== 'other' && (
                            <a
                              href={buildUpiAppDeepLink(qrData.upiUri, selectedUpiApp)}
                              className="w-full py-3 px-5 rounded-md text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-opacity hover:opacity-95"
                              style={{ backgroundColor: getUpiAppOption(selectedUpiApp).accentHex }}
                            >
                              <Smartphone className="w-4 h-4" />
                              <span>Pay with {getUpiAppOption(selectedUpiApp).shortLabel}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <a
                            href={qrData.upiUri}
                            className="w-full py-3.5 px-5 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                          >
                            <Smartphone className="w-4 h-4" />
                            <span>Pay using UPI App</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(qrData.upiUri);
                              setCopiedUri(true);
                              showToast({ title: 'UPI payment URI copied', type: 'info' });
                              setTimeout(() => setCopiedUri(false), 2000);
                            }}
                            className="w-full py-2 px-3 rounded-md border border-beige bg-white hover:bg-cream text-xs font-medium text-chocolate inline-flex items-center justify-center gap-1.5"
                          >
                            {copiedUri ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#256D4B]" />
                                <span>Copied UPI Link</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy UPI Intent Link</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  ) : null}
                </div>

                {/* Instructions & Server Verification Column */}
                <div className="lg:col-span-6 space-y-6">
                  {gatewayError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-300 bg-red-50 p-4 flex items-start gap-2.5 text-xs text-red-900"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                      <div>
                        <p className="font-semibold">Payment Not Completed</p>
                        <p className="mt-0.5">{gatewayError}</p>
                      </div>
                    </div>
                  )}

                  <div className="rounded-2xl border border-beige bg-cream/30 p-5 space-y-3">
                    <h2 className="font-serif text-xl font-semibold text-chocolate">
                      UPI Payment Instructions
                    </h2>
                    <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-chocolate/80 leading-relaxed">
                      <li>
                        Open <strong>Google Pay</strong>, <strong>PhonePe</strong>,{' '}
                        <strong>Paytm</strong>, or <strong>BHIM</strong> on your mobile device.
                      </li>
                      <li>
                        Scan the QR code on the left (or tap <strong>Pay using UPI App</strong> on
                        mobile).
                      </li>
                      <li>
                        Verify merchant name (<strong>{qrData?.merchantName || 'MSP FURNITURES'}</strong>)
                        and confirm the exact pre-filled amount{' '}
                        <strong>{formatINR(qrData?.amount ?? order.total_amount)}</strong>.
                      </li>
                      <li>
                        Complete UPI PIN authorization in your UPI app only — never share your UPI PIN
                        on any website.
                      </li>
                    </ol>
                  </div>

                  <div className="rounded-xl border border-beige bg-white p-4 flex items-start gap-3 text-xs text-chocolate/80">
                    <ShieldCheck className="w-5 h-5 text-[#256D4B] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong className="text-chocolate">Authentic Verification Policy:</strong>{' '}
                      Scanning this QR code does not automatically mark your order as paid. Order
                      status updates to <strong>Paid &amp; Confirmed</strong> only after payment
                      gateway verification or verified receipt confirmation.
                    </p>
                  </div>

                  {qrData?.gatewayVerificationAvailable && (
                    <div className="rounded-2xl border border-walnut/30 bg-cream/40 p-5 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-walnut">
                        Instant Verified Payment (Recommended)
                      </p>
                      <button
                        type="button"
                        onClick={handleVerifiedGatewayCheckout}
                        disabled={verifyingGateway}
                        className="w-full py-3 px-5 rounded-md bg-chocolate hover:bg-walnut disabled:opacity-60 text-cream text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
                      >
                        {verifyingGateway ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Opening Gateway...</span>
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4" />
                            <span>Pay &amp; Verify Instantly via Razorpay</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Submit UPI Transaction Reference Form (Never auto-marks Paid) */}
                  <form
                    onSubmit={handleSubmitUtr}
                    className="rounded-2xl border border-beige bg-white p-5 space-y-3"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-chocolate/80">
                      Submit UPI Reference for Verification
                    </p>
                    <p className="text-xs text-chocolate/70">
                      After paying via the QR code or UPI app, enter your 12-digit UTR / UPI
                      Transaction ID below.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id="payment-utr-input"
                        type="text"
                        value={utrReference}
                        onChange={(e) => setUtrReference(e.target.value)}
                        placeholder="e.g. 432198765432"
                        aria-label="UPI Transaction Reference / UTR"
                        className="flex-1 px-3.5 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                      <button
                        type="submit"
                        disabled={submittingUtr}
                        className="px-5 py-2.5 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-xs sm:text-sm font-semibold"
                      >
                        {submittingUtr ? 'Submitting...' : 'Submit UTR'}
                      </button>
                    </div>
                    {order.payment_transaction_id && (
                      <p className="text-xs text-[#256D4B] font-medium">
                        Recorded Reference: <span className="font-mono">{order.payment_transaction_id}</span>{' '}
                        ({order.payment_status})
                      </p>
                    )}
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-beige text-xs">
                    <Link
                      to={`/orders/${order.id}`}
                      className="text-walnut hover:text-chocolate font-medium underline"
                    >
                      View Order Summary
                    </Link>
                    <Link to="/shop" className="text-chocolate/70 hover:text-chocolate">
                      Continue Shopping
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
