export type UpiAppId = 'phonepe' | 'gpay' | 'paytm' | 'other';

export interface UpiAppOption {
  id: UpiAppId;
  label: string;
  shortLabel: string;
  description: string;
  badgeText: string;
  accentHex: string;
}

export const UPI_PAYMENT_APPS: UpiAppOption[] = [
  {
    id: 'phonepe',
    label: 'PhonePe',
    shortLabel: 'PhonePe',
    description: 'Open PhonePe or scan the dynamic QR',
    badgeText: 'Pe',
    accentHex: '#5F259F',
  },
  {
    id: 'gpay',
    label: 'Google Pay (GPay)',
    shortLabel: 'GPay',
    description: 'Pay directly via Google Pay UPI',
    badgeText: 'GPay',
    accentHex: '#1A73E8',
  },
  {
    id: 'paytm',
    label: 'Paytm',
    shortLabel: 'Paytm',
    description: 'Pay directly via Paytm UPI',
    badgeText: 'Paytm',
    accentHex: '#00BAF2',
  },
  {
    id: 'other',
    label: 'Other UPI Apps',
    shortLabel: 'Other UPI',
    description: 'BHIM, Amazon Pay, WhatsApp or any UPI app',
    badgeText: 'UPI',
    accentHex: '#5B3826',
  },
];

export function getUpiAppOption(appId?: UpiAppId | string | null): UpiAppOption {
  return UPI_PAYMENT_APPS.find((app) => app.id === appId) ?? UPI_PAYMENT_APPS[3];
}

/**
 * Extracts the selected UPI app preference if saved inside order notes.
 */
export function extractUpiAppFromNotes(notes?: string): UpiAppId {
  const lower = (notes || '').toLowerCase();
  if (lower.includes('phonepe')) return 'phonepe';
  if (lower.includes('google pay') || lower.includes('gpay')) return 'gpay';
  if (lower.includes('paytm')) return 'paytm';
  return 'other';
}

/**
 * Builds an app-specific UPI deep-link from the server-issued standard `upi://pay?...` URI.
 * Preserves exact payee, amount, currency, and order reference parameters.
 */
export function buildUpiAppDeepLink(upiUri: string, appId: UpiAppId): string {
  if (!upiUri) return '';
  const queryIdx = upiUri.indexOf('?');
  const rawQuery = queryIdx >= 0 ? upiUri.slice(queryIdx + 1) : '';
  if (!rawQuery) return upiUri;

  switch (appId) {
    case 'phonepe':
      return `phonepe://pay?${rawQuery}`;
    case 'gpay':
      return `tez://upi/pay?${rawQuery}`;
    case 'paytm':
      return `paytmmp://pay?${rawQuery}`;
    case 'other':
    default:
      return upiUri;
  }
}

export interface EstimatedDeliveryInfo {
  targetDate: Date;
  windowStart: Date;
  windowEnd: Date;
  shortDateLabel: string;
  fullDateLabel: string;
  rangeLabel: string;
  statusNote: string;
}

/**
 * Computes consistent handcrafted furniture delivery dates from the order timestamp.
 * Solid wood craftsmanship & dispatch typically completes in 6–9 calendar days.
 */
export function getEstimatedDeliveryDates(
  createdAt?: string | Date,
  orderStatus?: string
): EstimatedDeliveryInfo {
  const parsed = createdAt ? new Date(createdAt) : new Date();
  const baseDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  const addDays = (days: number) => {
    const next = new Date(baseDate);
    next.setDate(next.getDate() + days);
    return next;
  };

  const windowStart = addDays(6);
  const targetDate = addDays(7);
  const windowEnd = addDays(9);

  const fmtShort = (d: Date) =>
    d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const fmtFull = (d: Date) =>
    d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const rangeLabel = `${windowStart.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })} – ${fmtShort(windowEnd)}`;

  const normalizedStatus = (orderStatus || 'Pending').toLowerCase();
  let statusNote = 'Handcrafted dispatch via MSP Furnitures showroom carrier';
  if (normalizedStatus === 'delivered') {
    statusNote = 'Delivered to customer address';
  } else if (normalizedStatus === 'cancelled') {
    statusNote = 'This order has been cancelled';
  } else if (normalizedStatus === 'shipped') {
    statusNote = 'Dispatched from Sarapaka workshop — arriving soon';
  } else if (normalizedStatus === 'processing') {
    statusNote = 'Wood joinery, sanding & polishing in progress';
  }

  return {
    targetDate,
    windowStart,
    windowEnd,
    shortDateLabel: fmtShort(targetDate),
    fullDateLabel: fmtFull(targetDate),
    rangeLabel,
    statusNote,
  };
}

export interface TrackingStepState {
  key: 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered';
  label: string;
  description: string;
  state: 'completed' | 'current' | 'upcoming' | 'cancelled';
}

const ORDER_STAGE_DEFINITIONS: Array<{
  key: 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered';
  label: string;
  description: string;
}> = [
  {
    key: 'Pending',
    label: 'Order Placed',
    description: 'Order recorded and scheduled in showroom queue',
  },
  {
    key: 'Confirmed',
    label: 'Confirmed',
    description: 'Specifications & delivery timeline approved',
  },
  {
    key: 'Processing',
    label: 'Crafting & Polish',
    description: 'Seasoned teak joinery & hand-rubbed finishing',
  },
  {
    key: 'Shipped',
    label: 'Out for Delivery',
    description: 'Carefully wrapped & dispatched to your address',
  },
  {
    key: 'Delivered',
    label: 'Delivered',
    description: 'Received and inspected at your doorstep',
  },
];

export function getOrderTrackingSteps(orderStatus?: string): {
  steps: TrackingStepState[];
  currentIndex: number;
  isCancelled: boolean;
} {
  const normalized = (orderStatus || 'Pending').trim().toLowerCase();
  if (normalized === 'cancelled') {
    return {
      isCancelled: true,
      currentIndex: -1,
      steps: ORDER_STAGE_DEFINITIONS.map((def, idx) => ({
        ...def,
        state: idx === 0 ? 'completed' : 'cancelled',
      })),
    };
  }

  const legacyStageMap: Record<string, number> = {
    pending: 0,
    'enquiry submitted': 0,
    confirmed: 1,
    'quotation shared': 1,
    processing: 2,
    'in crafting': 2,
    shipped: 3,
    delivered: 4,
  };

  let currentIndex =
    legacyStageMap[normalized] ??
    ORDER_STAGE_DEFINITIONS.findIndex((step) => step.key.toLowerCase() === normalized);
  if (currentIndex === -1) currentIndex = 0;

  const steps: TrackingStepState[] = ORDER_STAGE_DEFINITIONS.map((def, idx) => {
    if (normalized === 'delivered' || idx < currentIndex) {
      return { ...def, state: 'completed' };
    }
    if (idx === currentIndex) {
      return { ...def, state: 'current' };
    }
    return { ...def, state: 'upcoming' };
  });

  return { steps, currentIndex, isCancelled: false };
}
