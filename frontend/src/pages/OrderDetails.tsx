import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CreditCard, MapPin, Package } from 'lucide-react';
import { CustomerAccountLayout } from '../components/CustomerAccountLayout';
import { OrderTracker } from '../components/OrderTracker';
import { SeoHead } from '../components/SeoHead';
import { apiRequest } from '../config/api';
import { supabase } from '../config/supabase';
import { useAuthStore } from '../store/authStore';
import { CustomerOrder, PaymentTransaction } from '../types';
import { formatINR } from '../utils/format';
import { getEstimatedDeliveryDates } from '../utils/orderTracking';

export function OrderDetails() {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const fallbackOrder = (location.state as { fallbackOrder?: CustomerOrder } | null)?.fallbackOrder ?? null;
  const { user, session } = useAuthStore();
  const [order, setOrder] = useState<CustomerOrder | null>(fallbackOrder);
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
          if (active) {
            setOrder(res.order);
            setTransactions(res.transactions || []);
            setLoading(false);
            return;
          }
        } catch {
          // Fallback to Supabase client
        }
      }

      if (supabase) {
        const [{ data: orderData }, { data: txData }] = await Promise.all([
          supabase
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('payment_transactions')
            .select('*')
            .eq('order_id', orderId)
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
        ]);

        if (active) {
          setOrder((orderData as CustomerOrder) || null);
          setTransactions((txData as PaymentTransaction[]) || []);
        }
      }

      if (active) setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [orderId, user, session]);

  useEffect(() => {
    if (!loading && order && location.hash === '#tracking') {
      const target = document.getElementById('tracking');
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [loading, order, location.hash]);

  return (
    <>
      <SeoHead title={order ? `Order ${order.order_number}` : 'Order Details'} />

      <CustomerAccountLayout
        title={order ? `Order ${order.order_number}` : 'Order Details'}
        subtitle="Complete itemized summary, delivery details, and payment verification status."
      >
        <div className="mb-4">
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 text-xs font-medium text-walnut hover:text-chocolate"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Orders</span>
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-beige p-10 text-center shadow-card">
            <div className="w-8 h-8 border-2 border-beige border-t-walnut rounded-full animate-spin mx-auto" />
          </div>
        ) : !order ? (
          <div className="bg-white rounded-2xl border border-beige p-10 text-center shadow-card space-y-3">
            <p className="font-serif text-xl font-semibold text-chocolate">Order Not Found</p>
            <Link to="/orders" className="text-sm text-walnut underline">
              Return to My Orders
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Status Header */}
            <div className="bg-white rounded-2xl border border-beige p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-gold-dark font-semibold">
                  Order Reference
                </p>
                <h2 className="font-serif text-2xl font-semibold text-chocolate">
                  {order.order_number}
                </h2>
                <p className="text-xs text-chocolate/65 inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Placed on {new Date(order.created_at).toLocaleString('en-IN')} ·{' '}
                  <strong className="text-[#256D4B]">
                    Est. Delivery: {getEstimatedDeliveryDates(order.created_at, order.status).shortDateLabel}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="px-3.5 py-1.5 rounded-full bg-cream border border-beige text-xs font-semibold text-walnut">
                  Order: {order.status}
                </span>
                <span
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                    order.payment_status === 'Paid'
                      ? 'bg-[#256D4B]/10 text-[#256D4B] border-[#256D4B]/30'
                      : order.payment_status === 'Failed'
                      ? 'bg-red-50 text-red-800 border-red-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  Payment: {order.payment_status || 'Unpaid'}
                </span>
              </div>
            </div>

            {/* Interactive Order Tracking & Delivery Schedule */}
            <OrderTracker id="tracking" order={order} />

            {/* Address & Payment Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-beige p-6 shadow-card space-y-2">
                <h3 className="font-serif text-lg font-semibold text-chocolate flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-walnut" />
                  <span>Delivery Address</span>
                </h3>
                {order.shipping_address &&
                (order.shipping_address.address_line ||
                  order.shipping_address.house_flat_no ||
                  order.shipping_address.street_area) ? (
                  <div className="text-sm text-chocolate/80 space-y-1">
                    <p className="font-semibold text-chocolate">
                      {order.shipping_address.full_name}
                    </p>
                    <p>
                      {[
                        order.shipping_address.house_flat_no,
                        order.shipping_address.street_area,
                        order.shipping_address.landmark,
                      ]
                        .filter(Boolean)
                        .join(', ') || order.shipping_address.address_line}
                    </p>
                    <p>
                      {order.shipping_address.city}
                      {order.shipping_address.state ? `, ${order.shipping_address.state}` : ''} –{' '}
                      {order.shipping_address.pincode}
                      {order.shipping_address.country ? `, ${order.shipping_address.country}` : ''}
                    </p>
                    <p className="text-xs text-chocolate/65">
                      Phone: {order.shipping_address.phone}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-chocolate/65">
                    Enquiry order — delivery address confirmed with showroom.
                  </p>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-beige p-6 shadow-card space-y-2">
                <h3 className="font-serif text-lg font-semibold text-chocolate flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-walnut" />
                  <span>Payment & Transactions</span>
                </h3>
                <p className="text-xs text-chocolate/80">
                  Method: <strong className="uppercase">{order.payment_method || 'razorpay'}</strong>
                </p>
                {(order.payment_transaction_id || order.razorpay_payment_id) && (
                  <p className="text-xs text-chocolate/75 font-mono">
                    Transaction ID: {order.payment_transaction_id || order.razorpay_payment_id}
                  </p>
                )}
                {order.payment_status !== 'Paid' && order.payment_method === 'upi' && (
                  <div className="pt-2">
                    <Link
                      to={`/payment/${order.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-walnut hover:bg-chocolate text-cream text-xs font-semibold"
                    >
                      Open Dynamic UPI QR Payment
                    </Link>
                  </div>
                )}
                {transactions.length > 0 && (
                  <div className="pt-2 space-y-1.5 border-t border-beige">
                    {transactions.map((tx) => (
                      <div key={tx.id} className="text-xs flex justify-between text-chocolate/75">
                        <span>
                          {tx.gateway} ({tx.status})
                        </span>
                        <span>{formatINR(tx.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Items */}
            <div className="bg-white rounded-2xl border border-beige p-6 shadow-card space-y-4">
              <h3 className="font-serif text-lg font-semibold text-chocolate flex items-center gap-2">
                <Package className="w-4 h-4 text-walnut" />
                <span>Ordered Items</span>
              </h3>
              <div className="divide-y divide-beige">
                {order.items?.map((item, idx) => (
                  <div key={idx} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-12 rounded-md object-cover bg-beige/40 shrink-0"
                        />
                      )}
                      <div>
                        <p className="font-medium text-sm text-chocolate">{item.name}</p>
                        <p className="text-xs text-chocolate/65">
                          Qty: {item.quantity} × {formatINR(item.price)}
                          {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold text-sm text-chocolate">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-beige flex justify-between items-baseline">
                <span className="text-sm font-medium text-chocolate/75">Order Total</span>
                <span className="text-2xl font-bold text-chocolate">
                  {formatINR(order.total_amount)}
                </span>
              </div>
            </div>
          </div>
        )}
      </CustomerAccountLayout>
    </>
  );
}
