import { Router } from 'express';
import { z } from 'zod';
import { createUserSupabaseClient, supabaseAdmin } from '../config/supabase.js';
import { resolveTrustedUnitPrice } from '../data/catalogPrices.js';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';

export const customerRouter = Router();

customerRouter.use(requireAuth);

const phoneRegex = /^[+]?[\d\s-]{10,15}$/;
const pincodeRegex = /^\d{6}$/;

function composeAddressLine(parts: {
  house_flat_no?: string;
  street_area?: string;
  landmark?: string;
  address_line?: string;
}): string {
  const composed = [parts.house_flat_no, parts.street_area, parts.landmark]
    .map((v) => (v || '').trim())
    .filter(Boolean)
    .join(', ');
  return composed || (parts.address_line || '').trim();
}

const profileSchema = z.object({
  full_name: z.string().trim().min(2),
  phone: z.string().trim().optional().default(''),
  house_flat_no: z.string().trim().optional().default(''),
  street_area: z.string().trim().optional().default(''),
  landmark: z.string().trim().optional().default(''),
  address: z.string().trim().optional().default(''),
  city: z.string().trim().optional().default(''),
  state: z.string().trim().optional().default(''),
  pincode: z.string().trim().optional().default(''),
  country: z.string().trim().optional().default('India'),
});

const addressSchema = z
  .object({
    label: z.string().trim().min(1).default('Home'),
    full_name: z.string().trim().min(2, 'Recipient full name is required'),
    phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit mobile number'),
    house_flat_no: z.string().trim().optional().default(''),
    street_area: z.string().trim().optional().default(''),
    landmark: z.string().trim().optional().default(''),
    address_line: z.string().trim().optional().default(''),
    city: z.string().trim().min(2, 'City is required'),
    state: z.string().trim().min(2, 'State is required').or(z.literal('')).default(''),
    pincode: z.string().trim().regex(pincodeRegex, 'Enter a valid 6-digit PIN code'),
    country: z.string().trim().min(2).default('India'),
    is_default: z.boolean().optional().default(false),
  })
  .refine(
    (data) =>
      composeAddressLine(data).length >= 5 ||
      (data.house_flat_no.trim().length >= 1 && data.street_area.trim().length >= 2),
    {
      message: 'Please provide House/Flat Number and Street/Area details.',
      path: ['street_area'],
    }
  );

const cartItemInputSchema = z.object({
  cartKey: z.string().min(1),
  product: z.object({
    id: z.string().min(1),
    slug: z.string().min(1),
    name: z.string().min(1),
    category: z.string().min(1),
    categorySlug: z.string().min(1),
    price: z.number().nonnegative(),
    images: z.array(z.string()).default([]),
    shortDescription: z.string().optional().default(''),
    fullDescription: z.string().optional().default(''),
    material: z.string().optional().default(''),
    dimensions: z.string().optional().default(''),
    colors: z.array(z.object({ name: z.string(), hex: z.string() })).default([]),
    featured: z.boolean().optional().default(false),
    bestseller: z.boolean().optional().default(false),
    customizable: z.boolean().optional().default(true),
    createdAt: z.string().optional().default(''),
  }),
  quantity: z.number().int().positive(),
  selectedColor: z.string().optional().default(''),
  customization: z
    .object({
      preferredDimensions: z.string().optional(),
      woodType: z.string().optional(),
      finishColor: z.string().optional(),
      customNotes: z.string().optional(),
    })
    .optional(),
});

const checkoutOrderSchema = z.object({
  items: z.array(cartItemInputSchema).min(1),
  shipping_address: z
    .object({
      full_name: z.string().trim().min(2, 'Recipient name is required'),
      phone: z.string().trim().regex(phoneRegex, 'Valid 10-digit mobile number is required'),
      house_flat_no: z.string().trim().optional().default(''),
      street_area: z.string().trim().optional().default(''),
      landmark: z.string().trim().optional().default(''),
      address_line: z.string().trim().optional().default(''),
      city: z.string().trim().min(2, 'City is required'),
      state: z.string().trim().min(2, 'State is required').or(z.literal('')).default(''),
      pincode: z.string().trim().regex(pincodeRegex, 'Enter a valid 6-digit PIN code'),
      country: z.string().trim().min(2).default('India'),
    })
    .refine((addr) => composeAddressLine(addr).length >= 5, {
      message: 'Please provide complete delivery street/flat address details.',
    }),
  notes: z.string().optional().default(''),
  payment_method: z.enum(['upi', 'card', 'cod', 'razorpay']).optional().default('upi'),
  upi_app: z.string().trim().max(60).optional().default(''),
  upi_reference: z.string().trim().max(120).optional().default(''),
  card_option: z.string().trim().max(80).optional().default(''),
  idempotency_key: z.string().trim().max(120).optional().default(''),
  save_address: z.boolean().optional().default(false),
  update_default_address: z.boolean().optional().default(false),
});

const orderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        name: z.string().min(1),
        category: z.string().min(1),
        price: z.number().nonnegative(),
        quantity: z.number().int().positive(),
        selectedColor: z.string().optional(),
      })
    )
    .min(1),
  total_amount: z.number().nonnegative(),
  notes: z.string().optional().default(''),
});

const customEnquirySchema = z.object({
  customer_name: z.string().trim().min(2),
  phone_number: z.string().trim().min(10),
  email: z.string().trim().email().optional().or(z.literal('')),
  furniture_type: z.string().min(1),
  wood_type: z.string().min(1),
  dimensions: z.string().trim().min(2),
  color_finish: z.string().trim().min(2),
  budget: z.string().min(1),
  description: z.string().trim().min(10),
});

// ================= PROFILE =================
customerRouter.get('/profile', async (req: AuthenticatedRequest, res) => {
  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', req.user.id)
    .maybeSingle();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ profile: data });
});

customerRouter.put('/profile', async (req: AuthenticatedRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data, error } = await client
    .from('profiles')
    .upsert(
      {
        id: req.user.id,
        email: req.user.email || '',
        ...parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ profile: data });
});

// ================= ADDRESSES =================
customerRouter.get('/addresses', async (req: AuthenticatedRequest, res) => {
  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data, error } = await client
    .from('addresses')
    .select('*')
    .eq('user_id', req.user.id)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ addresses: data ?? [] });
});

customerRouter.post('/addresses', async (req: AuthenticatedRequest, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  if (parsed.data.is_default) {
    await client.from('addresses').update({ is_default: false }).eq('user_id', req.user.id);
  }

  const composedLine = composeAddressLine(parsed.data);
  let { data, error } = await client
    .from('addresses')
    .insert({
      user_id: req.user.id,
      ...parsed.data,
      address_line: composedLine,
    })
    .select()
    .single();

  if (
    error &&
    (error.message.toLowerCase().includes('schema cache') ||
      error.message.toLowerCase().includes('column'))
  ) {
    const legacyRes = await client
      .from('addresses')
      .insert({
        user_id: req.user.id,
        label: parsed.data.label,
        full_name: parsed.data.full_name,
        phone: parsed.data.phone,
        address_line: composedLine,
        city: parsed.data.city,
        state: parsed.data.state,
        pincode: parsed.data.pincode,
        is_default: parsed.data.is_default,
      })
      .select()
      .single();
    data = legacyRes.data;
    error = legacyRes.error;
  }

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.status(201).json({ address: data });
});

customerRouter.put('/addresses/:id', async (req: AuthenticatedRequest, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  if (parsed.data.is_default) {
    await client.from('addresses').update({ is_default: false }).eq('user_id', req.user.id);
  }

  const composedLine = composeAddressLine(parsed.data);
  let { data, error } = await client
    .from('addresses')
    .update({
      ...parsed.data,
      address_line: composedLine,
      updated_at: new Date().toISOString(),
    })
    .eq('id', req.params.id)
    .eq('user_id', req.user.id)
    .select()
    .single();

  if (
    error &&
    (error.message.toLowerCase().includes('schema cache') ||
      error.message.toLowerCase().includes('column'))
  ) {
    const legacyRes = await client
      .from('addresses')
      .update({
        label: parsed.data.label,
        full_name: parsed.data.full_name,
        phone: parsed.data.phone,
        address_line: composedLine,
        city: parsed.data.city,
        state: parsed.data.state,
        pincode: parsed.data.pincode,
        is_default: parsed.data.is_default,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single();
    data = legacyRes.data;
    error = legacyRes.error;
  }

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ address: data });
});

customerRouter.delete('/addresses/:id', async (req: AuthenticatedRequest, res) => {
  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { error } = await client
    .from('addresses')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id);

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ deleted: true });
});

// ================= CART & GUEST MERGE =================
customerRouter.get('/cart', async (req: AuthenticatedRequest, res) => {
  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data, error } = await client
    .from('cart_items')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: true });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  const items = (data ?? []).map((row: any) => ({
    cartKey: row.cart_key,
    product: row.product_snapshot,
    quantity: row.quantity,
    selectedColor: row.selected_color,
    customization: row.customization || undefined,
  }));

  res.json({ items });
});

customerRouter.post('/cart/merge', async (req: AuthenticatedRequest, res) => {
  const parsed = z.object({ guestItems: z.array(cartItemInputSchema) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data: existingRows, error: fetchErr } = await client
    .from('cart_items')
    .select('*')
    .eq('user_id', req.user.id);

  if (fetchErr) {
    res.status(400).json({ error: fetchErr.message });
    return;
  }

  const existingByKey = new Map<string, any>();
  (existingRows ?? []).forEach((row: any) => existingByKey.set(row.cart_key, row));

  // Merge guest items cleanly by cartKey without duplicating identical items
  for (const guestItem of parsed.data.guestItems) {
    const existing = existingByKey.get(guestItem.cartKey);
    const mergedQuantity = existing
      ? Math.max(existing.quantity, guestItem.quantity)
      : guestItem.quantity;

    await client.from('cart_items').upsert(
      {
        user_id: req.user.id,
        cart_key: guestItem.cartKey,
        product_id: guestItem.product.id,
        product_snapshot: guestItem.product,
        quantity: mergedQuantity,
        selected_color: guestItem.selectedColor || '',
        customization: guestItem.customization || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,cart_key' }
    );
  }

  const { data: finalRows, error: finalErr } = await client
    .from('cart_items')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: true });

  if (finalErr) {
    res.status(400).json({ error: finalErr.message });
    return;
  }

  const items = (finalRows ?? []).map((row: any) => ({
    cartKey: row.cart_key,
    product: row.product_snapshot,
    quantity: row.quantity,
    selectedColor: row.selected_color,
    customization: row.customization || undefined,
  }));

  res.json({ items });
});

customerRouter.put('/cart/item', async (req: AuthenticatedRequest, res) => {
  const parsed = cartItemInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const item = parsed.data;
  const { error } = await client.from('cart_items').upsert(
    {
      user_id: req.user.id,
      cart_key: item.cartKey,
      product_id: item.product.id,
      product_snapshot: item.product,
      quantity: item.quantity,
      selected_color: item.selectedColor || '',
      customization: item.customization || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,cart_key' }
  );

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ saved: true });
});

customerRouter.delete('/cart/item', async (req: AuthenticatedRequest, res) => {
  const cartKey = String(req.query.cartKey || '');
  if (!cartKey) {
    res.status(400).json({ error: 'cartKey query parameter required' });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { error } = await client
    .from('cart_items')
    .delete()
    .eq('user_id', req.user.id)
    .eq('cart_key', cartKey);

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ removed: true });
});

customerRouter.delete('/cart', async (req: AuthenticatedRequest, res) => {
  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { error } = await client.from('cart_items').delete().eq('user_id', req.user.id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ cleared: true });
});

// ================= CHECKOUT & ORDERS =================
customerRouter.post('/checkout/create-order', async (req: AuthenticatedRequest, res) => {
  const parsed = checkoutOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  // Prevent duplicate order creation when idempotency_key matches an existing pending order
  if (parsed.data.idempotency_key) {
    const { data: existingOrder } = await client
      .from('orders')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('idempotency_key', parsed.data.idempotency_key)
      .maybeSingle();

    if (existingOrder) {
      res.status(200).json({ order: existingOrder, duplicatePrevented: true });
      return;
    }
  }

  // Look up authoritative product prices strictly from database or trusted backend catalog
  const productIds = parsed.data.items.map((i) => i.product.id);
  const { data: dbProducts } = await client
    .from('products')
    .select('id, price, name, in_stock')
    .in('id', productIds);

  const dbPriceMap = new Map<string, number>();
  (dbProducts ?? []).forEach((p: any) => dbPriceMap.set(p.id, Number(p.price)));

  const normalizedItems: Array<{
    productId: string;
    name: string;
    category: string;
    price: number;
    quantity: number;
    selectedColor: string;
    customization?: Record<string, unknown>;
    image: string;
  }> = [];
  for (const item of parsed.data.items) {
    const trustedUnitPrice = resolveTrustedUnitPrice(item.product.id, dbPriceMap);
    if (trustedUnitPrice === null) {
      res.status(400).json({
        error: `Product "${item.product.name}" (${item.product.id}) is not verified in the store catalog.`,
      });
      return;
    }
    normalizedItems.push({
      productId: item.product.id,
      name: item.product.name,
      category: item.product.category,
      price: trustedUnitPrice,
      quantity: item.quantity,
      selectedColor: item.selectedColor,
      customization: item.customization,
      image: item.product.images[0] || '',
    });
  }

  const normalizedAddress = {
    ...parsed.data.shipping_address,
    address_line: composeAddressLine(parsed.data.shipping_address),
  };

  // Only save / overwrite default address if customer explicitly requested it
  if (parsed.data.save_address || parsed.data.update_default_address) {
    const writer = supabaseAdmin ?? client;
    if (parsed.data.update_default_address) {
      await writer.from('addresses').update({ is_default: false }).eq('user_id', req.user.id);
    }
    await writer.from('addresses').insert({
      user_id: req.user.id,
      label: 'Delivery Address',
      full_name: normalizedAddress.full_name,
      phone: normalizedAddress.phone,
      house_flat_no: normalizedAddress.house_flat_no || '',
      street_area: normalizedAddress.street_area || '',
      landmark: normalizedAddress.landmark || '',
      address_line: normalizedAddress.address_line,
      city: normalizedAddress.city,
      state: normalizedAddress.state || '',
      pincode: normalizedAddress.pincode,
      country: normalizedAddress.country || 'India',
      is_default: Boolean(parsed.data.update_default_address),
    });
  }

  const subtotal = normalizedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shipping = 0;
  const total = subtotal + shipping;
  const orderNumber = `MSP-${Date.now().toString().slice(-6)}`;

  const methodNote =
    parsed.data.payment_method === 'upi'
      ? `Payment: ${parsed.data.upi_app ? `UPI (${parsed.data.upi_app})` : 'UPI Dynamic QR'}${
          parsed.data.upi_reference ? ` (UTR/Ref: ${parsed.data.upi_reference})` : ''
        }`
      : parsed.data.payment_method === 'card'
      ? `Payment: Credit / Debit Card (${parsed.data.card_option || 'Card on Delivery / Link'})`
      : parsed.data.payment_method === 'cod'
      ? 'Payment: Cash / Pay on Delivery'
      : 'Payment: Online Gateway';
  const combinedNotes = [parsed.data.notes.trim(), methodNote].filter(Boolean).join(' | ');
  const initialPaymentStatus =
    parsed.data.payment_method === 'cod' || parsed.data.payment_method === 'card'
      ? 'Unpaid'
      : 'Pending';

  const legacyNotes = [
    combinedNotes,
    `Delivery: ${normalizedAddress.full_name}, ${normalizedAddress.phone}, ${normalizedAddress.address_line}, ${normalizedAddress.city}${normalizedAddress.state ? `, ${normalizedAddress.state}` : ''} - ${normalizedAddress.pincode}, ${normalizedAddress.country}`,
  ]
    .filter(Boolean)
    .join(' | ');

  const attemptOrderInsert = async (useLegacyColumns: boolean, statusValue: string) => {
    if (useLegacyColumns) {
      return client
        .from('orders')
        .insert({
          user_id: req.user!.id,
          order_number: orderNumber,
          status: statusValue,
          items: normalizedItems,
          total_amount: total,
          notes: legacyNotes,
        })
        .select()
        .single();
    }

    return client
      .from('orders')
      .insert({
        user_id: req.user!.id,
        order_number: orderNumber,
        status: statusValue,
        payment_status: initialPaymentStatus,
        payment_method: parsed.data.payment_method,
        subtotal_amount: subtotal,
        shipping_amount: shipping,
        total_amount: total,
        shipping_address: normalizedAddress,
        items: normalizedItems,
        notes: combinedNotes,
        idempotency_key: parsed.data.idempotency_key || null,
      })
      .select()
      .single();
  };

  let order: any = null;
  let orderErr: any = null;
  let useLegacyColumns = false;

  for (const statusCandidate of ['Pending', 'Enquiry Submitted', 'pending', 'Confirmed']) {
    let result = await attemptOrderInsert(useLegacyColumns, statusCandidate);

    // Compatibility fallback if orders table has not been migrated to extended columns yet
    if (
      result.error &&
      !useLegacyColumns &&
      (result.error.message.toLowerCase().includes('schema cache') ||
        result.error.message.toLowerCase().includes('column'))
    ) {
      useLegacyColumns = true;
      result = await attemptOrderInsert(true, statusCandidate);
    }

    order = result.data;
    orderErr = result.error;

    if (!orderErr && order) {
      if (useLegacyColumns) {
        order = {
          ...order,
          payment_status: order.payment_status ?? initialPaymentStatus,
          payment_method: order.payment_method ?? parsed.data.payment_method,
          subtotal_amount: order.subtotal_amount ?? subtotal,
          shipping_amount: order.shipping_amount ?? shipping,
          shipping_address: order.shipping_address ?? normalizedAddress,
        };
      }
      break;
    }

    const errMsg = (orderErr?.message || '').toLowerCase();
    if (!errMsg.includes('orders_status_check') && !errMsg.includes('check constraint')) {
      break;
    }
  }

  if (orderErr || !order) {
    res.status(400).json({ error: orderErr?.message || 'Unable to create order' });
    return;
  }

  // Insert normalized order_items rows (ignore non-fatally if order_items table not created yet)
  const orderItemsRows = normalizedItems.map((i) => ({
    order_id: order.id,
    user_id: req.user!.id,
    product_id: i.productId,
    product_name: i.name,
    category: i.category,
    unit_price: i.price,
    quantity: i.quantity,
    selected_color: i.selectedColor || '',
    customization: i.customization || null,
    image_url: i.image || '',
    line_total: i.price * i.quantity,
  }));

  await client.from('order_items').insert(orderItemsRows);

  res.status(201).json({ order });
});

customerRouter.get('/orders', async (req: AuthenticatedRequest, res) => {
  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data, error } = await client
    .from('orders')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ orders: data ?? [] });
});

customerRouter.get('/orders/:id', async (req: AuthenticatedRequest, res) => {
  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data: order, error } = await client
    .from('orders')
    .select('*')
    .eq('id', req.params.id)
    .eq('user_id', req.user.id)
    .maybeSingle();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const [{ data: orderItems }, { data: transactions }] = await Promise.all([
    client.from('order_items').select('*').eq('order_id', order.id).eq('user_id', req.user.id),
    client
      .from('payment_transactions')
      .select('id, gateway, razorpay_order_id, razorpay_payment_id, amount, currency, status, method, failure_reason, created_at')
      .eq('order_id', order.id)
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false }),
  ]);

  res.json({
    order,
    orderItems: orderItems ?? [],
    transactions: transactions ?? [],
  });
});

customerRouter.post('/orders', async (req: AuthenticatedRequest, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const orderNumber = `MSP-${Date.now().toString().slice(-6)}`;
  const { data, error } = await client
    .from('orders')
    .insert({
      user_id: req.user.id,
      order_number: orderNumber,
      status: 'Enquiry Submitted',
      payment_status: 'Unpaid',
      payment_method: 'enquiry',
      subtotal_amount: parsed.data.total_amount,
      ...parsed.data,
    })
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.status(201).json({ order: data });
});

// ================= CUSTOM ENQUIRIES =================
customerRouter.get('/enquiries', async (req: AuthenticatedRequest, res) => {
  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data, error } = await client
    .from('custom_enquiries')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ enquiries: data ?? [] });
});

customerRouter.post('/enquiries', async (req: AuthenticatedRequest, res) => {
  const parsed = customEnquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = createUserSupabaseClient(req.accessToken!);
  if (!client || !req.user) {
    res.status(503).json({ error: 'Supabase client unavailable' });
    return;
  }

  const { data, error } = await client
    .from('custom_enquiries')
    .insert({
      user_id: req.user.id,
      ...parsed.data,
      email: parsed.data.email || req.user.email || '',
      status: 'Submitted',
    })
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.status(201).json({ enquiry: data });
});
