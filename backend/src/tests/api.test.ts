import crypto from 'node:crypto';
import http from 'node:http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockGetUser, mockProfilesSelect, mockOrdersInsert } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockProfilesSelect: vi.fn(),
  mockOrdersInsert: vi.fn(),
}));

vi.mock('../config/supabase.js', () => ({
  supabasePublic: {
    auth: {
      getUser: mockGetUser,
    },
  },
  supabaseAdmin: null,
  createUserSupabaseClient: vi.fn(() => ({
    from: vi.fn((table: string) => {
      if (table === 'profiles') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: mockProfilesSelect,
        };
      }
      if (table === 'products') {
        return {
          select: vi.fn().mockReturnThis(),
          in: vi.fn().mockResolvedValue({ data: [], error: null }),
        };
      }
      if (table === 'orders') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
          insert: vi.fn((payload: Record<string, unknown>) => ({
            select: vi.fn(() => ({
              single: vi.fn(() => mockOrdersInsert(payload)),
            })),
          })),
        };
      }
      if (table === 'order_items') {
        return {
          insert: vi.fn().mockResolvedValue({ data: null, error: null }),
        };
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: [], error: null }),
      };
    }),
  })),
}));

import { createApp } from '../app.js';
import { resolveTrustedUnitPrice } from '../data/catalogPrices.js';
import {
  buildUpiPaymentUri,
  generateUpiQrDataUrl,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from '../routes/payments.js';

async function requestApp(
  method: string,
  path: string,
  headers: Record<string, string> = {},
  body?: Record<string, unknown>
): Promise<{ status: number; body: Record<string, unknown> }> {
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  try {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json()) as Record<string, unknown>;
    return { status: res.status, body: json };
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe('MSP FURNITURES Backend API, RBAC & Payment Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await requestApp('GET', '/api/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('msp-furnitures-backend');
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/payments/config never leaks secret keys', async () => {
    const res = await requestApp('GET', '/api/payments/config');
    expect(res.status).toBe(200);
    expect(res.body.gateway).toBe('razorpay');
    expect(res.body).not.toHaveProperty('keySecret');
    expect(res.body).not.toHaveProperty('razorpayKeySecret');
  });

  it('Protected customer endpoints reject unauthenticated requests with 401', async () => {
    const profileRes = await requestApp('GET', '/api/customer/profile');
    expect(profileRes.status).toBe(401);

    const ordersRes = await requestApp('GET', '/api/customer/orders');
    expect(ordersRes.status).toBe(401);

    const enquiriesRes = await requestApp('GET', '/api/customer/enquiries');
    expect(enquiriesRes.status).toBe(401);
  });

  it('Admin endpoints reject non-admin customers with 403 Forbidden', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'cust-1', email: 'customer@example.com' } },
      error: null,
    });
    mockProfilesSelect.mockResolvedValue({
      data: { role: 'customer' },
      error: null,
    });

    const res = await requestApp('GET', '/api/admin/orders', {
      Authorization: 'Bearer valid-customer-jwt',
    });
    expect(res.status).toBe(403);
    expect(String(res.body.error)).toMatch(/administrator privileges required/i);
  });

  it('Admin endpoints allow verified admin users', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'admin-1', email: 'admin@mspfurnitures.example' } },
      error: null,
    });
    mockProfilesSelect.mockResolvedValue({
      data: { role: 'admin' },
      error: null,
    });

    const res = await requestApp('GET', '/api/admin/orders', {
      Authorization: 'Bearer valid-admin-jwt',
    });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.orders)).toBe(true);
  });

  it('verifyRazorpaySignature accepts valid HMAC-SHA256 signatures and rejects invalid ones', () => {
    const secret = 'test_razorpay_secret_123';
    const orderId = 'order_Test123';
    const paymentId = 'pay_Test456';
    const validSig = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(verifyRazorpaySignature(orderId, paymentId, validSig, secret)).toBe(true);
    expect(verifyRazorpaySignature(orderId, paymentId, 'tampered_signature_000', secret)).toBe(
      false
    );
    expect(verifyRazorpaySignature(orderId, paymentId, validSig, 'wrong_secret')).toBe(false);
  });

  it('Unknown endpoints return 404 JSON', async () => {
    const res = await requestApp('GET', '/api/unknown');
    expect(res.status).toBe(404);
  });

  it('buildUpiPaymentUri and generateUpiQrDataUrl produce valid dynamic UPI payment URI and PNG QR image', async () => {
    const uri = buildUpiPaymentUri({
      upiId: 'mspfurnitures@okicici',
      businessName: 'MSP FURNITURES',
      amount: 58500,
      orderId: 'MSP-100200',
    });

    expect(uri).toBe(
      'upi://pay?pa=mspfurnitures%40okicici&pn=MSP%20FURNITURES&am=58500.00&cu=INR&tn=MSP-100200'
    );

    const qrDataUrl = await generateUpiQrDataUrl(uri);
    expect(qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('verifyRazorpayWebhookSignature validates raw payload HMAC-SHA256 strictly', () => {
    const webhookSecret = 'whsec_test_999';
    const rawPayload = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_99' } } } });
    const sig = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawPayload)
      .digest('hex');

    expect(verifyRazorpayWebhookSignature(rawPayload, sig, webhookSecret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(`${rawPayload} `, sig, webhookSecret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawPayload, 'bad_sig', webhookSecret)).toBe(false);
  });

  it('resolveTrustedUnitPrice uses authoritative catalog/DB pricing and rejects unknown manipulated IDs', () => {
    const emptyDbMap = new Map<string, number>();
    expect(resolveTrustedUnitPrice('msp-sofa-01', emptyDbMap)).toBe(58500);
    expect(resolveTrustedUnitPrice('fake-tampered-id', emptyDbMap)).toBeNull();

    const dbOverrideMap = new Map<string, number>([['msp-sofa-01', 61000]]);
    expect(resolveTrustedUnitPrice('msp-sofa-01', dbOverrideMap)).toBe(61000);
  });

  it('POST /api/customer/checkout/create-order automatically retries legacy status if orders_status_check rejects Pending', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'cust-1', email: 'customer@example.com' } },
      error: null,
    });
    mockProfilesSelect.mockResolvedValue({
      data: { role: 'customer' },
      error: null,
    });
    mockOrdersInsert.mockImplementation(async (payload: Record<string, unknown>) => {
      if (payload.status === 'Pending') {
        return {
          data: null,
          error: {
            message: 'new row for relation "orders" violates check constraint "orders_status_check"',
          },
        };
      }
      return {
        data: {
          id: 'ord-fallback-1',
          ...payload,
          created_at: new Date().toISOString(),
        },
        error: null,
      };
    });

    const res = await requestApp(
      'POST',
      '/api/customer/checkout/create-order',
      { Authorization: 'Bearer valid-customer-jwt' },
      {
        items: [
          {
            cartKey: 'msp-sofa-01::Natural Teak',
            product: {
              id: 'msp-sofa-01',
              slug: 'nilambur-royal-3-seater-teakwood-sofa',
              name: 'Nilambur Royal 3-Seater Teakwood Sofa',
              category: 'Teakwood Sofas',
              categorySlug: 'teakwood-sofas',
              price: 58500,
              images: ['/images/products/sofa-1.jpg'],
            },
            quantity: 1,
            selectedColor: 'Natural Teak',
          },
        ],
        shipping_address: {
          full_name: 'Meera Krishnan',
          phone: '9811122233',
          house_flat_no: 'Plot 14, Villa 2',
          street_area: 'Jubilee Hills Road',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500033',
          country: 'India',
        },
        payment_method: 'cod',
      }
    );

    expect(res.status).toBe(201);
    const createdOrder = res.body.order as Record<string, unknown>;
    expect(createdOrder.status).toBe('Enquiry Submitted');
    expect(createdOrder.payment_method).toBe('cod');
  });
});
