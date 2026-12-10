import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { ENV } from '../config/env.js';
import { createUserSupabaseClient, supabaseAdmin } from '../config/supabase.js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';

export const paymentsRouter = Router();

/**
 * Pure helper to verify a Razorpay HMAC-SHA256 payment signature.
 */
export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  secret: string
): boolean {
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !secret) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(razorpaySignature, 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

// Public non-secret payment capability endpoint
paymentsRouter.get('/config', (_req, res) => {
  res.json({
    gateway: 'razorpay',
    configured: ENV.isRazorpayConfigured,
    keyId: ENV.isRazorpayConfigured ? ENV.razorpayKeyId : null,
    currency: 'INR',
    supportedMethods: ['upi', 'card', 'netbanking'],
    setupMessage: ENV.isRazorpayConfigured
      ? null
      : 'Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured in backend/.env.',
  });
});

paymentsRouter.use(requireAuth);

const createOrderBodySchema = z.object({
  orderId: z.string().uuid(),
});

const verifyBodySchema = z.object({
  orderId: z.string().uuid(),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

const failureBodySchema = z.object({
  orderId: z.string().uuid(),
  razorpay_order_id: z.string().optional().default(''),
  razorpay_payment_id: z.string().optional().default(''),
  status: z.enum(['failed', 'cancelled']).default('failed'),
  reason: z.string().optional().default('Payment was not completed.'),
});

// Create Razorpay order strictly on the backend from authoritative DB order total
paymentsRouter.post('/razorpay/create-order', async (req: AuthenticatedRequest, res) => {
  const parsed = createOrderBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  if (!ENV.isRazorpayConfigured) {
    res.status(503).json({
      code: 'RAZORPAY_NOT_CONFIGURED',
      error:
        'Razorpay payment gateway is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env to enable live online payments.',
    });
    return;
  }

  const reader = createUserSupabaseClient(req.accessToken!);
  if (!reader || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data: order, error: orderErr } = await reader
    .from('orders')
    .select('*')
    .eq('id', parsed.data.orderId)
    .eq('user_id', req.user.id)
    .maybeSingle();

  if (orderErr || !order) {
    res.status(404).json({ error: 'Order not found for this customer account.' });
    return;
  }

  if (order.payment_status === 'Paid') {
    res.status(400).json({ error: 'Order has already been paid.' });
    return;
  }

  const amountPaise = Math.round(Number(order.total_amount) * 100);
  if (amountPaise <= 0) {
    res.status(400).json({ error: 'Order total must be greater than zero.' });
    return;
  }

  const authHeader = Buffer.from(`${ENV.razorpayKeyId}:${ENV.razorpayKeySecret}`).toString('base64');

  const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: order.order_number,
      notes: {
        msp_order_id: order.id,
        user_id: req.user.id,
      },
    }),
  });

  const rzPayload = (await rzRes.json()) as Record<string, any>;
  if (!rzRes.ok || !rzPayload.id) {
    res.status(502).json({
      error: rzPayload?.error?.description || 'Failed to create Razorpay payment order.',
    });
    return;
  }

  const writer = supabaseAdmin ?? reader;
  if (supabaseAdmin) {
    await writer
      .from('orders')
      .update({
        razorpay_order_id: rzPayload.id,
        payment_status: 'Pending',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    await writer.from('payment_transactions').insert({
      order_id: order.id,
      user_id: req.user.id,
      gateway: 'razorpay',
      razorpay_order_id: rzPayload.id,
      amount: Number(order.total_amount),
      amount_paise: amountPaise,
      currency: 'INR',
      status: 'created',
      raw_payload: rzPayload,
    });
  }

  res.status(201).json({
    razorpayOrderId: rzPayload.id,
    amount: amountPaise,
    currency: 'INR',
    keyId: ENV.razorpayKeyId,
    orderNumber: order.order_number,
  });
});

// Verify Razorpay HMAC-SHA256 signature on backend before marking an order Paid
paymentsRouter.post('/razorpay/verify', async (req: AuthenticatedRequest, res) => {
  const parsed = verifyBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  if (!ENV.isRazorpayConfigured) {
    res.status(503).json({ error: 'Razorpay credentials not configured on backend.' });
    return;
  }

  if (!supabaseAdmin) {
    res.status(503).json({
      error:
        'SUPABASE_SERVICE_ROLE_KEY is required on the backend server to persist verified payment status securely.',
    });
    return;
  }

  const reader = createUserSupabaseClient(req.accessToken!);
  if (!reader || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data: order, error: orderErr } = await reader
    .from('orders')
    .select('*')
    .eq('id', parsed.data.orderId)
    .eq('user_id', req.user.id)
    .maybeSingle();

  if (orderErr || !order) {
    res.status(404).json({ error: 'Order not found for this customer account.' });
    return;
  }

  const isValid = verifyRazorpaySignature(
    parsed.data.razorpay_order_id,
    parsed.data.razorpay_payment_id,
    parsed.data.razorpay_signature,
    ENV.razorpayKeySecret
  );

  if (!isValid) {
    // Record failed signature check; NEVER mark order as Paid
    await supabaseAdmin
      .from('orders')
      .update({
        payment_status: 'Failed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    await supabaseAdmin.from('payment_transactions').insert({
      order_id: order.id,
      user_id: req.user.id,
      gateway: 'razorpay',
      razorpay_order_id: parsed.data.razorpay_order_id,
      razorpay_payment_id: parsed.data.razorpay_payment_id,
      razorpay_signature: parsed.data.razorpay_signature,
      amount: Number(order.total_amount),
      amount_paise: Math.round(Number(order.total_amount) * 100),
      currency: 'INR',
      status: 'failed',
      failure_reason: 'Signature verification failed',
    });

    res.status(400).json({
      verified: false,
      error: 'Payment signature verification failed. Order has not been marked as paid.',
    });
    return;
  }

  // Fetch Razorpay payment method details safely if available
  let paymentMethod = 'upi/card/netbanking';
  try {
    const authHeader = Buffer.from(`${ENV.razorpayKeyId}:${ENV.razorpayKeySecret}`).toString(
      'base64'
    );
    const pmtRes = await fetch(
      `https://api.razorpay.com/v1/payments/${parsed.data.razorpay_payment_id}`,
      { headers: { Authorization: `Basic ${authHeader}` } }
    );
    if (pmtRes.ok) {
      const pmt = (await pmtRes.json()) as Record<string, any>;
      if (pmt.method) paymentMethod = String(pmt.method);
    }
  } catch {
    // Non-fatal metadata fetch
  }

  const { data: updatedOrder, error: updateErr } = await supabaseAdmin
    .from('orders')
    .update({
      payment_status: 'Paid',
      status: 'Confirmed',
      razorpay_order_id: parsed.data.razorpay_order_id,
      razorpay_payment_id: parsed.data.razorpay_payment_id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id)
    .select()
    .single();

  if (updateErr) {
    res.status(500).json({ error: updateErr.message });
    return;
  }

  await supabaseAdmin.from('payment_transactions').insert({
    order_id: order.id,
    user_id: req.user.id,
    gateway: 'razorpay',
    razorpay_order_id: parsed.data.razorpay_order_id,
    razorpay_payment_id: parsed.data.razorpay_payment_id,
    razorpay_signature: parsed.data.razorpay_signature,
    amount: Number(order.total_amount),
    amount_paise: Math.round(Number(order.total_amount) * 100),
    currency: 'INR',
    status: 'captured',
    method: paymentMethod,
  });

  // Clear customer's persisted DB cart once payment is confirmed
  await supabaseAdmin.from('cart_items').delete().eq('user_id', req.user.id);

  res.json({ verified: true, order: updatedOrder });
});

// Record failed or cancelled payment attempt without marking Paid
paymentsRouter.post('/razorpay/failure', async (req: AuthenticatedRequest, res) => {
  const parsed = failureBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const reader = createUserSupabaseClient(req.accessToken!);
  if (!reader || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data: order } = await reader
    .from('orders')
    .select('*')
    .eq('id', parsed.data.orderId)
    .eq('user_id', req.user.id)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (order.payment_status === 'Paid') {
    res.status(400).json({ error: 'Order is already paid.' });
    return;
  }

  const nextPaymentStatus = parsed.data.status === 'cancelled' ? 'Cancelled' : 'Failed';

  if (supabaseAdmin) {
    await supabaseAdmin
      .from('orders')
      .update({
        payment_status: nextPaymentStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    await supabaseAdmin.from('payment_transactions').insert({
      order_id: order.id,
      user_id: req.user.id,
      gateway: 'razorpay',
      razorpay_order_id: parsed.data.razorpay_order_id || order.razorpay_order_id || '',
      razorpay_payment_id: parsed.data.razorpay_payment_id || '',
      amount: Number(order.total_amount),
      amount_paise: Math.round(Number(order.total_amount) * 100),
      currency: 'INR',
      status: parsed.data.status,
      failure_reason: parsed.data.reason,
    });
  }

  res.json({ recorded: true, paymentStatus: nextPaymentStatus });
});
