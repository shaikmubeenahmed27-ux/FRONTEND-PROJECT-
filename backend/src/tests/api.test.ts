import crypto from 'node:crypto';
import http from 'node:http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockGetUser, mockProfilesSelect } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockProfilesSelect: vi.fn(),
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
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: [], error: null }),
      };
    }),
  })),
}));

import { createApp } from '../app.js';
import { verifyRazorpaySignature } from '../routes/payments.js';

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
});
