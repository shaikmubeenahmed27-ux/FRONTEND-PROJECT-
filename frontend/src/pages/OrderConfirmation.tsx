import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowRight, AlertCircle, Calendar, CheckCircle2, Package, ShieldCheck, Truck } from 'lucide-react';
import { apiRequest } from '../config/api';
import { supabase } from '../config/supabase';
import { useAuthStore } from '../store/authStore';
import { CustomerOrder, PaymentTransaction } from '../types';
import { formatINR } from '../utils/format';
import { getEstimatedDeliveryDates } from '../utils/orderTracking';
import { OrderTracker } from '../components/OrderTracker';
import { SeoHead } from '../components/SeoHead';

export function OrderConfirmation() {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const fallbackOrder = (location.state as { fallbackOrder?: CustomerOrder } | null)?.fallbackOrder;
  const { user, session } = useAuthStore();
  const [order, setOrder] = useState<CustomerOrder | null>(fallbackOrder ?? null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(!fallbackOrder);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!orderId || !user) {
        if (active) setLoading(false);
        return;
      }

      if (session?.access_token) {
        try {
          const res = await apiRequest<{
            order: CustomerOrder;
            transactions: PaymentTransaction[];
          }>(`/api/customer/orders/${orderId}`, {}, session.access_token);
          if (active && res.order) {
            setOrder(res.order);
            setTransactions(res.transactions || []);
            setLoading(false);
            return;
          }
        } catch {
          // Fallback to Supabase direct read
        }
      }

      if (supabase) {
        const { data } = await supabase
          .from('orders')
          .select('*')
          .eq('id', orderId)
          .eq('user_id', user.id)
          .maybeSingle();
        if (active && data) {
          setOrder(data as CustomerOrder);
        }
      }
      if (active) setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [orderId, user, session]);

  if (loading) {
    return (
      <section className="section-padding bg-cream min-h-[65vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-beige border-t-walnut rounded-full animate-spin" />
      </section>
    );
  }

  if (!order) {
    return (
      <section className="section-padding bg-cream min-h-[65vh]">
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
  const notesLower = (order.notes || '').toLowerCase();
  const isCod =
    order.payment_method === 'cod' || notesLower.includes('cash / pay on delivery');
  const isUpi =
    order.payment_method === 'upi' || notesLower.includes('payment: upi');
  const isCard = order.payment_method === 'card';
  const delivery = getEstimatedDeliveryDates(order.created_at, order.status);

  return (
    <>
      <SeoHead title={`Order ${order.order_number}`} />

      <section className="section-padding bg-cream min-h-[75vh]">
        <div className="editorial-container">
          <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-beige p-7 sm:p-10 shadow-elevated space-y-7">
            <div className="text-center space-y-3 pb-6 border-b border-beige">
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto ${
                  isPaid || isCod || isCard
                    ? 'bg-[#256D4B]/10 text-[#256D4B]'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {isPaid || isCod || isCard ? (
                  <CheckCircle2 className="w-7 h-7" />
                ) : (
                  <AlertCircle className="w-7 h-7" />
                )}
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
                {isPaid
                  ? 'Order Confirmed'
                  : isUpi
                  ? 'UPI Payment Pending Verification'
                  : isCard
                  ? 'Card Payment Preference Saved'
                  : isCod
                  ? 'Pay on Delivery Confirmed'
                  : `Payment ${order.payment_status || 'Pending'}`}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-chocolate">
                {isPaid || isCod || isCard
                  ? 'Thank You for Your Order!'
                  : isUpi
                  ? 'Order Placed — UPI Verification Pending'
                  : 'Order Saved — Payment Pending'}
              </h1>
              <p className="text-sm text-chocolate/75">
                Order Reference: <strong className="text-chocolate">{order.order_number}</strong>
              </p>
              <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-cream border border-beige px-4 py-1.5 text-xs font-medium text-chocolate">
                <Calendar className="w-3.5 h-3.5 text-[#256D4B]" />
                <span>
                  Estimated Delivery Date:{' '}
                  <strong className="text-[#256D4B]">{delivery.fullDateLabel}</strong> (
                  {delivery.rangeLabel})
                </span>
              </div>
              {order.notes && (
                <p className="text-xs text-chocolate/70 max-w-xl mx-auto bg-cream rounded-lg px-3.5 py-2 border border-beige">
                  {order.notes}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div className="rounded-xl bg-cream border border-beige p-4 space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-chocolate/60 font-semibold">
                  Delivery Address
                </p>
                {order.shipping_address ? (
                  <>
                    <p className="font-semibold text-chocolate">
                      {order.shipping_address.full_name}
                    </p>
                    <p className="text-xs text-chocolate/80">
                      {order.shipping_address.address_line}, {order.shipping_address.city}{' '}
                      {order.shipping_address.state} - {order.shipping_address.pincode}
                    </p>
                    <p className="text-xs text-chocolate/70">
                      Phone: {order.shipping_address.phone}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-chocolate/70">Standard Showroom Pickup / Address</p>
                )}
              </div>

              <div className="rounded-xl bg-cream border border-beige p-4 space-y-1.5">
                <p className="text-[11px] uppercase tracking-wider text-chocolate/60 font-semibold">
                  Payment Details
                </p>
                <p className="text-sm font-semibold text-chocolate">
                  Status: {order.payment_status || 'Pending'} · Order: {order.status}
                </p>
                {(order.payment_transaction_id || order.razorpay_payment_id) && (
                  <p className="text-xs text-chocolate/75 font-mono">
                    Transaction ID: {order.payment_transaction_id || order.razorpay_payment_id}
                  </p>
                )}
                {transactions[0]?.method && (
                  <p className="text-xs text-chocolate/75 capitalize">
                    Method: {transactions[0].method}
                  </p>
                )}
                {!isPaid && isUpi && (
                  <Link
                    to={`/payment/${order.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-walnut underline pt-1"
                  >
                    Return to UPI QR Payment Screen
                  </Link>
                )}
              </div>
            </div>

            <div className="divide-y divide-beige border-y border-beige">
              {order.items?.map((item, idx) => (
                <div key={idx} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-medium text-chocolate">{item.name}</p>
                    <p className="text-xs text-chocolate/65">
                      Qty: {item.quantity}
                      {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                    </p>
                  </div>
                  <span className="font-semibold text-chocolate">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-chocolate/75 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#256D4B]" /> Total Amount
              </span>
              <span className="text-2xl font-bold text-chocolate">
                {formatINR(order.total_amount)}
              </span>
            </div>

            <OrderTracker order={order} compact />

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to={`/orders/${order.id}#tracking`}
                state={{ fallbackOrder: order }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
              >
                <Truck className="w-4 h-4" />
                <span>Track Order</span>
              </Link>
              <Link
                to={`/orders/${order.id}`}
                state={{ fallbackOrder: order }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-walnut/30 hover:bg-cream text-chocolate text-sm font-medium transition-colors"
              >
                <Package className="w-4 h-4" />
                <span>View Order Details</span>
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-beige hover:bg-cream text-chocolate/80 text-sm font-medium transition-colors"
              >
                <span>Continue Shopping</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
