import crypto from 'node:crypto';
import { Router, Request } from 'express';
import QRCode from 'qrcode';
import { z } from 'zod';
import { ENV } from '../config/env.js';
import { createUserSupabaseClient, supabaseAdmin } from '../config/supabase.js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';

export const paymentsRouter = Router();

interface UpiUriParams {
  upiId: string;
  businessName: string;
  amount: number;
  orderId: string;
}

/**
 * Construct a spec-compliant UPI intent URI pre-filled with exact order amount and order reference.
 * Uses encodeURIComponent so spaces become %20 as required by UPI apps (GPay, PhonePe, Paytm, BHIM).
 */
export function buildUpiPaymentUri({
  upiId,
  businessName,
  amount,
  orderId,
}: UpiUriParams): string {
  const formattedAmount = Number(amount).toFixed(2);
  return (
    `upi://pay?pa=${encodeURIComponent(upiId.trim())}` +
    `&pn=${encodeURIComponent(businessName.trim())}` +
    `&am=${encodeURIComponent(formattedAmount)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(orderId.trim())}`
  );
}

/**
 * Generate a real PNG Data URL QR code encoding the dynamic UPI payment URI.
 */
export async function generateUpiQrDataUrl(upiUri: string): Promise<string> {
  return QRCode.toDataURL(upiUri, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#302017',
      light: '#FFFFFF',
    },
  });
}

/**
 * Verify a Razorpay Checkout HMAC-SHA256 payment signature.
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

/**
 * Verify a Razorpay Webhook X-Razorpay-Signature header against the raw request payload.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string | Buffer,
  webhookSignature: string,
  webhookSecret: string
): boolean {
  if (!rawBody || !webhookSignature || !webhookSecret) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(webhookSignature, 'utf8');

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
    upiConfigured: ENV.isUpiQrConfigured,
    webhookConfigured: ENV.isWebhookConfigured,
    merchantName: ENV.merchantBusinessName,
    keyId: ENV.isRazorpayConfigured ? ENV.razorpayKeyId : null,
    currency: 'INR',
    supportedMethods: ['upi', 'card', 'netbanking'],
    setupMessage: ENV.isUpiQrConfigured
      ? null
      : 'Configure MERCHANT_UPI_ID in backend/.env for dynamic UPI QR payments.',
  });
});

// ================= WEBHOOK VERIFICATION (NO USER JWT) =================
paymentsRouter.post('/razorpay/webhook', async (req: Request, res) => {
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? JSON.stringify(req.body);

  if (!ENV.isWebhookConfigured) {
    res.status(503).json({
      error: 'RAZORPAY_WEBHOOK_SECRET is not configured in backend/.env.',
    });
    return;
  }

  if (!verifyRazorpayWebhookSignature(rawBody, signature, ENV.razorpayWebhookSecret)) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }

  if (!supabaseAdmin) {
    res.status(503).json({
      error: 'SUPABASE_SERVICE_ROLE_KEY is required to apply verified webhook updates.',
    });
    return;
  }

  const event = String(req.body?.event || '');
  const paymentEntity = req.body?.payload?.payment?.entity;
  const qrEntity = req.body?.payload?.qr_code?.entity;

  const targetOrderId =
    paymentEntity?.notes?.msp_order_id || qrEntity?.notes?.msp_order_id || null;
  const rzOrderId = paymentEntity?.order_id || null;
  const rzPaymentId = paymentEntity?.id || '';

  let order: Record<string, any> | null = null;
  if (targetOrderId) {
    const { data } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', targetOrderId)
      .maybeSingle();
    order = data;
  } else if (rzOrderId) {
    const { data } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('razorpay_order_id', rzOrderId)
      .maybeSingle();
    order = data;
  }

  if (!order) {
    res.status(200).json({ received: true, ignored: true });
    return;
  }

  // Idempotent guard against duplicate webhook deliveries
  if (order.payment_status === 'Paid') {
    res.status(200).json({ received: true, duplicate: true });
    return;
  }

  if (event === 'payment.captured' || event === 'qr_code.credited') {
    await supabaseAdmin
      .from('orders')
      .update({
        payment_status: 'Paid',
        status: 'Confirmed',
        razorpay_payment_id: rzPaymentId || order.razorpay_payment_id,
        payment_transaction_id: rzPaymentId || qrEntity?.id || order.payment_transaction_id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    if (rzPaymentId) {
      await supabaseAdmin.from('payment_transactions').upsert(
        {
          order_id: order.id,
          user_id: order.user_id,
          gateway: 'razorpay',
          razorpay_order_id: rzOrderId || order.razorpay_order_id || '',
          razorpay_payment_id: rzPaymentId,
          amount: Number(order.total_amount),
          amount_paise: Math.round(Number(order.total_amount) * 100),
          currency: 'INR',
          status: 'captured',
          method: String(paymentEntity?.method || 'upi'),
          raw_payload: req.body,
        },
        { onConflict: 'razorpay_payment_id' }
      );
    }

    await supabaseAdmin.from('cart_items').delete().eq('user_id', order.user_id);
  } else if (event === 'payment.failed') {
    await supabaseAdmin
      .from('orders')
      .update({
        payment_status: 'Failed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    await supabaseAdmin.from('payment_transactions').insert({
      order_id: order.id,
      user_id: order.user_id,
      gateway: 'razorpay',
      razorpay_order_id: rzOrderId || '',
      razorpay_payment_id: rzPaymentId || '',
      amount: Number(order.total_amount),
      amount_paise: Math.round(Number(order.total_amount) * 100),
      currency: 'INR',
      status: 'failed',
      failure_reason: String(paymentEntity?.error_description || 'Webhook reported failure'),
      raw_payload: req.body,
    });
  }

  res.status(200).json({ received: true });
});

// ================= AUTHENTICATED CUSTOMER PAYMENT ROUTES =================
paymentsRouter.use(requireAuth);

const createOrderBodySchema = z.object({
  orderId: z.string().uuid(),
});

const generateQrBodySchema = z.object({
  orderId: z.string().uuid(),
  mode: z.enum(['auto', 'merchant_upi', 'razorpay_qr']).optional().default('auto'),
});

const submitUtrBodySchema = z.object({
  orderId: z.string().uuid(),
  utrReference: z
    .string()
    .trim()
    .min(8, 'Enter a valid UPI UTR / Transaction Reference ID (at least 8 characters)')
    .max(64)
    .regex(/^[A-Za-z0-9-]+$/, 'UTR / Reference may only contain letters, numbers, and hyphens'),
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

// Generate a REAL dynamic UPI QR code using authoritative DB order amount & order number
paymentsRouter.post('/upi/generate-qr', async (req: AuthenticatedRequest, res) => {
  const parsed = generateQrBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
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
    res.status(400).json({ error: 'Order has already been paid and confirmed.' });
    return;
  }

  const authoritativeAmount = Number(order.total_amount);
  if (Number.isNaN(authoritativeAmount) || authoritativeAmount <= 0) {
    res.status(400).json({ error: 'Order total must be greater than zero.' });
    return;
  }

  // Option A: Live Razorpay Dynamic UPI QR Code (when Razorpay keys configured & selected)
  const shouldUseRazorpayQr =
    parsed.data.mode === 'razorpay_qr' ||
    (parsed.data.mode === 'auto' && ENV.isRazorpayConfigured && !ENV.isUpiQrConfigured);

  if (shouldUseRazorpayQr) {
    if (!ENV.isRazorpayConfigured) {
      res.status(503).json({
        code: 'RAZORPAY_NOT_CONFIGURED',
        error: 'Razorpay credentials are not configured in backend/.env.',
      });
      return;
    }

    const amountPaise = Math.round(authoritativeAmount * 100);
    const authHeader = Buffer.from(
      `${ENV.razorpayKeyId}:${ENV.razorpayKeySecret}`
    ).toString('base64');

    const qrRes = await fetch('https://api.razorpay.com/v1/payments/qr_codes', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'upi_qr',
        name: ENV.merchantBusinessName,
        usage: 'single_use',
        fixed_amount: true,
        payment_amount: amountPaise,
        description: `Order ${order.order_number}`,
        notes: {
          msp_order_id: order.id,
          order_number: order.order_number,
          user_id: req.user.id,
        },
      }),
    });

    const qrPayload = (await qrRes.json()) as Record<string, any>;
    if (!qrRes.ok || !qrPayload.image_url) {
      res.status(502).json({
        error:
          qrPayload?.error?.description ||
          'Failed to create dynamic UPI QR code from Razorpay.',
      });
      return;
    }

    if (supabaseAdmin) {
      await supabaseAdmin
        .from('orders')
        .update({
          payment_transaction_id: String(qrPayload.id || ''),
          payment_status: 'Pending',
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id);
    }

    res.status(201).json({
      orderId: order.id,
      orderNumber: order.order_number,
      amount: authoritativeAmount,
      currency: 'INR',
      merchantName: ENV.merchantBusinessName,
      upiUri: String(qrPayload.image_content || ''),
      qrDataUrl: String(qrPayload.image_url),
      qrSource: 'razorpay-dynamic-qr',
      paymentStatus: 'Pending',
      verificationRequired: true,
      gatewayVerificationAvailable: true,
    });
    return;
  }

  // Option B: Real Merchant UPI Payment URI + Server-Generated QR Data URL
  if (!ENV.isUpiQrConfigured) {
    res.status(503).json({
      code: 'UPI_NOT_CONFIGURED',
      error:
        'Dynamic UPI QR requires MERCHANT_UPI_ID (or Razorpay API keys) in backend/.env. Never use a dummy QR image.',
    });
    return;
  }

  const upiUri = buildUpiPaymentUri({
    upiId: ENV.merchantUpiId,
    businessName: ENV.merchantBusinessName,
    amount: authoritativeAmount,
    orderId: order.order_number,
  });

  const qrDataUrl = await generateUpiQrDataUrl(upiUri);

  if (supabaseAdmin) {
    await supabaseAdmin
      .from('orders')
      .update({
        upi_uri: upiUri,
        payment_status:
          order.payment_status === 'Pending Verification' ? 'Pending Verification' : 'Pending',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);
  }

  res.status(201).json({
    orderId: order.id,
    orderNumber: order.order_number,
    amount: authoritativeAmount,
    currency: 'INR',
    merchantName: ENV.merchantBusinessName,
    upiId: ENV.merchantUpiId,
    upiUri,
    qrDataUrl,
    qrSource: 'merchant-upi-uri',
    paymentStatus: order.payment_status || 'Pending',
    verificationRequired: true,
    gatewayVerificationAvailable: ENV.isRazorpayConfigured,
  });
});

// Submit UPI UTR / Transaction Reference after customer pays in UPI app (does NOT mark order Paid)
paymentsRouter.post('/upi/submit-reference', async (req: AuthenticatedRequest, res) => {
  const parsed = submitUtrBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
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
    res.status(400).json({ error: 'Order payment is already verified and Paid.' });
    return;
  }

  if (!supabaseAdmin) {
    res.status(202).json({
      recorded: false,
      paymentStatus: order.payment_status || 'Pending',
      message:
        'UTR reference received. Add SUPABASE_SERVICE_ROLE_KEY in backend/.env so customer UTR submissions update order verification status cleanly.',
      utrReference: parsed.data.utrReference,
    });
    return;
  }

  const { data: updatedOrder, error: updErr } = await supabaseAdmin
    .from('orders')
    .update({
      payment_status: 'Pending Verification',
      payment_transaction_id: parsed.data.utrReference,
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id)
    .select()
    .single();

  if (updErr) {
    res.status(400).json({ error: updErr.message });
    return;
  }

  await supabaseAdmin.from('payment_transactions').insert({
    order_id: order.id,
    user_id: req.user.id,
    gateway: 'upi_qr',
    amount: Number(order.total_amount),
    amount_paise: Math.round(Number(order.total_amount) * 100),
    currency: 'INR',
    status: 'pending_verification',
    utr_reference: parsed.data.utrReference,
    method: 'upi',
  });

  // Never marks Paid here; awaits gateway webhook or admin verification
  res.json({
    recorded: true,
    paymentStatus: 'Pending Verification',
    order: updatedOrder,
  });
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

  // Idempotent guard against duplicate payment verification requests
  if (order.payment_status === 'Paid') {
    res.json({ verified: true, order, duplicatePrevented: true });
    return;
  }

  const isValid = verifyRazorpaySignature(
    parsed.data.razorpay_order_id,
    parsed.data.razorpay_payment_id,
    parsed.data.razorpay_signature,
    ENV.razorpayKeySecret
  );

  if (!isValid) {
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
      payment_transaction_id: parsed.data.razorpay_payment_id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id)
    .select()
    .single();

  if (updateErr) {
    res.status(500).json({ error: updateErr.message });
    return;
  }

  await supabaseAdmin.from('payment_transactions').upsert(
    {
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
    },
    { onConflict: 'razorpay_payment_id' }
  );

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
