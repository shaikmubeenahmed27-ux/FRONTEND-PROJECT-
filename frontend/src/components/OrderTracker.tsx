import { Calendar, Check, Clock, MapPin, PackageCheck, Truck, XCircle } from 'lucide-react';
import { CustomerOrder } from '../types';
import { getEstimatedDeliveryDates, getOrderTrackingSteps } from '../utils/orderTracking';

interface OrderTrackerProps {
  order: CustomerOrder;
  compact?: boolean;
  id?: string;
}

export function OrderTracker({ order, compact = false, id }: OrderTrackerProps) {
  const delivery = getEstimatedDeliveryDates(order.created_at, order.status);
  const { steps, isCancelled } = getOrderTrackingSteps(order.status);
  const isCod = order.payment_method === 'cod';
  const isDelivered = order.status?.toLowerCase() === 'delivered';

  return (
    <div
      id={id}
      className="rounded-2xl border border-beige bg-cream/60 p-5 sm:p-6 space-y-5"
    >
      {/* Top Delivery Date & Tracking Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-beige">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-walnut flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5" />
            <span>Order Tracking &amp; Delivery Schedule</span>
          </p>
          <p className="font-serif text-lg sm:text-xl font-semibold text-chocolate">
            {isCancelled
              ? 'Order Cancelled'
              : isDelivered
              ? 'Delivered to Customer'
              : `Estimated Delivery: ${delivery.fullDateLabel}`}
          </p>
          <p className="text-xs text-chocolate/75 flex flex-wrap items-center gap-2">
            {!isCancelled && !isDelivered && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-walnut" />
                <span>Window: {delivery.rangeLabel}</span>
              </span>
            )}
            <span>· {delivery.statusNote}</span>
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
              isCancelled
                ? 'bg-red-50 text-red-800 border-red-200'
                : isDelivered
                ? 'bg-[#256D4B]/10 text-[#256D4B] border-[#256D4B]/30'
                : 'bg-white text-walnut border-beige'
            }`}
          >
            {isCancelled ? (
              <XCircle className="w-3.5 h-3.5" />
            ) : isDelivered ? (
              <PackageCheck className="w-3.5 h-3.5" />
            ) : (
              <Clock className="w-3.5 h-3.5" />
            )}
            <span>Current Stage: {order.status || 'Pending'}</span>
          </span>
          {isCod && order.payment_status !== 'Paid' && !isCancelled && (
            <span className="text-[11px] font-medium text-chocolate/75">
              Pay {order.total_amount ? `on Delivery` : 'on Delivery'} when your order arrives
            </span>
          )}
        </div>
      </div>

      {/* Multi-step Visual Progress Pipeline */}
      <ol
        aria-label="Order tracking timeline"
        className="grid grid-cols-1 md:grid-cols-5 gap-3 sm:gap-4"
      >
        {steps.map((step, index) => {
          const isCompleted = step.state === 'completed';
          const isCurrent = step.state === 'current';
          const isCancelledStep = step.state === 'cancelled';

          return (
            <li
              key={step.key}
              className={`relative rounded-xl border p-3.5 transition-colors ${
                isCurrent
                  ? 'border-walnut bg-white shadow-sm'
                  : isCompleted
                  ? 'border-[#256D4B]/30 bg-[#256D4B]/5'
                  : isCancelledStep
                  ? 'border-red-200/70 bg-red-50/40 opacity-75'
                  : 'border-beige bg-white/60 opacity-75'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                    isCompleted
                      ? 'bg-[#256D4B] text-white'
                      : isCurrent
                      ? 'bg-walnut text-cream ring-4 ring-gold/25'
                      : isCancelledStep
                      ? 'bg-red-100 text-red-700'
                      : 'bg-beige text-chocolate/70'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : isCancelledStep ? (
                    '×'
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    isCompleted
                      ? 'text-[#256D4B]'
                      : isCurrent
                      ? 'text-chocolate'
                      : 'text-chocolate/70'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {!compact && (
                <p className="text-[11px] text-chocolate/70 mt-2 leading-relaxed">
                  {step.description}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {order.shipping_address?.city && (
        <div className="flex items-center gap-2 text-xs text-chocolate/75 pt-1">
          <MapPin className="w-3.5 h-3.5 text-walnut shrink-0" />
          <span>
            Dispatch Destination: {order.shipping_address.city}
            {order.shipping_address.state ? `, ${order.shipping_address.state}` : ''}
            {order.shipping_address.pincode ? ` - ${order.shipping_address.pincode}` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
