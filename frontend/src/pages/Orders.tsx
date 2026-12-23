import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, CreditCard, MapPin, Package, Truck } from 'lucide-react';
import { CustomerAccountLayout } from '../components/CustomerAccountLayout';
import { SeoHead } from '../components/SeoHead';
import { apiRequest } from '../config/api';
import { supabase } from '../config/supabase';
import { useAuthStore } from '../store/authStore';
import { CustomerOrder } from '../types';
import { formatINR } from '../utils/format';
import { getEstimatedDeliveryDates } from '../utils/orderTracking';

function getPaymentBadgeClasses(status?: string) {
  switch (status) {
    case 'Paid':
      return 'bg-[#256D4B]/10 border-[#256D4B]/30 text-[#256D4B]';
    case 'Failed':
      return 'bg-red-50 border-red-200 text-red-700';
    case 'Cancelled':
      return 'bg-amber-50 border-amber-200 text-amber-800';
    default:
      return 'bg-cream border-beige text-walnut';
  }
}

export function Orders() {
  const user = useAuthStore((s) => s.user);
  const session = useAuthStore((s) => s.session);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      if (!user) {
        if (active) setLoading(false);
        return;
      }

      if (session?.access_token) {
        try {
          const data = await apiRequest<{ orders: CustomerOrder[] }>(
            '/api/customer/orders',
            {},
            session.access_token
          );
          if (active) {
            setOrders(data.orders || []);
            setLoading(false);
            return;
          }
        } catch {
          // Fall back to direct Supabase query below
        }
      }

      if (!supabase) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (!active) return;

        if (error) {
          if (error.message.toLowerCase().includes('orders')) {
            setSchemaMissing(true);
          }
          setOrders([]);
        } else {
          setOrders((data as CustomerOrder[]) || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, [user, session]);

  return (
    <>
      <SeoHead
        title="My Orders"
        description="Track your MSP FURNITURES showroom orders and quotation enquiries."
      />

      <CustomerAccountLayout
        title="My Orders & Quotations"
        subtitle="Review your submitted furniture enquiries, active crafting orders, and order history."
      >
        {loading ? (
          <div className="bg-white rounded-2xl border border-beige p-10 text-center shadow-card space-y-3">
            <div className="w-8 h-8 border-2 border-beige border-t-walnut rounded-full animate-spin mx-auto" />
            <p className="text-sm text-chocolate/70">Loading your orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-beige p-10 sm:p-14 text-center shadow-card space-y-5">
            <div className="w-14 h-14 rounded-full bg-cream border border-beige flex items-center justify-center mx-auto text-walnut">
              <Package className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-2">
              <h2 className="font-serif text-2xl font-semibold text-chocolate">
                No Orders Placed Yet
              </h2>
              <p className="text-sm text-chocolate/70 leading-relaxed">
                When you save a cart enquiry or confirm a furniture order with MSP FURNITURES, it
                will appear here with its status and item breakdown.
              </p>
              {schemaMissing && (
                <p className="text-xs text-walnut bg-cream border border-beige rounded-lg p-3 mt-3">
                  Note: Run <code className="font-mono">backend/supabase/schema.sql</code> in your Supabase
                  SQL Editor to enable persistent customer order history.
                </p>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-walnut hover:bg-chocolate text-cream text-sm font-medium transition-colors"
              >
                <span>Browse Furniture</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/cart"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-walnut/30 hover:bg-cream text-chocolate text-sm font-medium transition-colors"
              >
                <span>View Cart</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <article
                key={order.id}
                className="bg-white rounded-2xl border border-beige p-6 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-beige">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-gold-dark font-semibold">
                      Order Reference
                    </p>
                    <h2 className="font-serif text-xl font-semibold text-chocolate">
                      {order.order_number}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs text-chocolate/65">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(order.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-cream border border-beige text-xs font-semibold text-walnut">
                      {order.status}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-xs font-semibold ${getPaymentBadgeClasses(
                        order.payment_status
                      )}`}
                    >
                      <CreditCard className="w-3 h-3" />
                      Payment: {order.payment_status || 'Unpaid'}
                    </span>
                  </div>
                </div>

                {order.shipping_address?.city && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-chocolate/70 bg-cream/60 rounded-lg px-3.5 py-2 border border-beige/70">
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-walnut shrink-0" />
                      <span>
                        Delivering to {order.shipping_address.full_name},{' '}
                        {order.shipping_address.city}
                        {order.shipping_address.pincode ? ` - ${order.shipping_address.pincode}` : ''}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#256D4B]">
                      <Truck className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {order.status?.toLowerCase() === 'delivered'
                          ? 'Delivered'
                          : order.status?.toLowerCase() === 'cancelled'
                          ? 'Order Cancelled'
                          : `Est. Delivery: ${
                              getEstimatedDeliveryDates(order.created_at, order.status)
                                .shortDateLabel
                            }`}
                      </span>
                    </span>
                  </div>
                )}

                {!order.shipping_address?.city && (
                  <div className="flex items-center gap-2 text-xs text-[#256D4B] font-semibold bg-cream/60 rounded-lg px-3.5 py-2 border border-beige/70">
                    <Truck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {order.status?.toLowerCase() === 'delivered'
                        ? 'Delivered'
                        : order.status?.toLowerCase() === 'cancelled'
                        ? 'Order Cancelled'
                        : `Est. Delivery: ${
                            getEstimatedDeliveryDates(order.created_at, order.status)
                              .shortDateLabel
                          }`}
                    </span>
                  </div>
                )}

                <div className="divide-y divide-beige/70">
                  {order.items?.map((item, idx) => (
                    <div
                      key={`${order.id}-${idx}`}
                      className="py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-medium text-chocolate">{item.name}</p>
                        <p className="text-xs text-chocolate/65">
                          Qty: {item.quantity}
                          {item.selectedColor ? ` · Finish: ${item.selectedColor}` : ''}
                        </p>
                      </div>
                      <span className="font-semibold text-chocolate shrink-0">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-beige flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-chocolate/70 block">Order Total</span>
                    <span className="text-lg font-bold text-chocolate">
                      {formatINR(order.total_amount)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {order.payment_status !== 'Paid' && order.payment_method === 'upi' && (
                      <Link
                        to={`/payment/${order.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-walnut hover:bg-chocolate text-cream text-xs font-semibold transition-colors"
                      >
                        <span>Open UPI QR Payment</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                    <Link
                      to={`/orders/${order.id}#tracking`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-cream border border-walnut/30 hover:bg-walnut hover:text-cream text-walnut text-xs font-semibold transition-colors"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Track Order</span>
                    </Link>
                    <Link
                      to={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-walnut/30 hover:bg-cream text-chocolate text-xs font-semibold transition-colors"
                    >
                      <span>View Order Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </CustomerAccountLayout>
    </>
  );
}
