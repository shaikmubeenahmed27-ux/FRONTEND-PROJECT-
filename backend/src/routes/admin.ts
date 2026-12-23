import { Router } from 'express';
import { z } from 'zod';
import { createUserSupabaseClient, supabaseAdmin } from '../config/supabase.js';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/auth.js';

export const adminRouter = Router();

// Strictly enforce both authentication AND admin role on every admin route
adminRouter.use(requireAuth, requireAdmin);

const productSchema = z.object({
  id: z.string().trim().min(2).optional(),
  slug: z.string().trim().min(2),
  name: z.string().trim().min(2),
  category: z.string().trim().min(2),
  category_slug: z.string().trim().min(2),
  price: z.number().nonnegative(),
  short_description: z.string().trim().min(5),
  full_description: z.string().trim().min(5),
  images: z.array(z.string().min(1)).min(1),
  material: z.string().trim().min(2),
  dimensions: z.string().trim().min(2),
  colors: z
    .array(z.object({ name: z.string().min(1), hex: z.string().min(4) }))
    .default([{ name: 'Natural Teak', hex: '#A6754B' }]),
  featured: z.boolean().default(false),
  bestseller: z.boolean().default(false),
  customizable: z.boolean().default(true),
  stock_quantity: z.number().int().nonnegative().default(10),
  in_stock: z.boolean().default(true),
});

const categorySchema = z.object({
  id: z.string().trim().min(2).optional(),
  name: z.string().trim().min(2),
  slug: z.string().trim().min(2),
  tagline: z.string().trim().default(''),
  description: z.string().trim().default(''),
  image: z.string().trim().min(1),
  display_order: z.number().int().nonnegative().default(0),
});

const orderStatusSchema = z.object({
  status: z.enum([
    'Pending',
    'Confirmed',
    'Processing',
    'Shipped',
    'Delivered',
    'Cancelled',
  ]),
});

const orderPaymentStatusSchema = z.object({
  payment_status: z.enum([
    'Unpaid',
    'Pending',
    'Pending Verification',
    'Paid',
    'Failed',
    'Cancelled',
    'Refunded',
  ]),
  payment_transaction_id: z.string().trim().max(120).optional(),
});

const enquiryStatusSchema = z.object({
  status: z.enum(['Submitted', 'Under Review', 'Quoted', 'In Progress', 'Completed']),
});

function getAdminDbClient(req: AuthenticatedRequest) {
  return supabaseAdmin ?? createUserSupabaseClient(req.accessToken!);
}

// ================= PRODUCTS CRUD =================
adminRouter.get('/products', async (req: AuthenticatedRequest, res) => {
  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }
  const { data, error } = await client
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ products: data ?? [] });
});

adminRouter.post('/products', async (req: AuthenticatedRequest, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const id = parsed.data.id || `msp-${Date.now()}`;
  const { data, error } = await client
    .from('products')
    .insert({ ...parsed.data, id })
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.status(201).json({ product: data });
});

adminRouter.put('/products/:id', async (req: AuthenticatedRequest, res) => {
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { data, error } = await client
    .from('products')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ product: data });
});

adminRouter.delete('/products/:id', async (req: AuthenticatedRequest, res) => {
  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { error } = await client.from('products').delete().eq('id', req.params.id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ deleted: true });
});

// ================= CATEGORIES CRUD =================
adminRouter.get('/categories', async (req: AuthenticatedRequest, res) => {
  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { data, error } = await client
    .from('categories')
    .select('*')
    .order('display_order', { ascending: true });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ categories: data ?? [] });
});

adminRouter.post('/categories', async (req: AuthenticatedRequest, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const id = parsed.data.id || `cat-${Date.now()}`;
  const { data, error } = await client
    .from('categories')
    .insert({ ...parsed.data, id })
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.status(201).json({ category: data });
});

adminRouter.put('/categories/:id', async (req: AuthenticatedRequest, res) => {
  const parsed = categorySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { data, error } = await client
    .from('categories')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ category: data });
});

adminRouter.delete('/categories/:id', async (req: AuthenticatedRequest, res) => {
  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { error } = await client.from('categories').delete().eq('id', req.params.id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ deleted: true });
});

// ================= PRODUCT IMAGE UPLOAD (Supabase Storage) =================
adminRouter.post('/upload-image', async (req: AuthenticatedRequest, res) => {
  const parsed = z
    .object({
      fileName: z.string().min(1),
      contentType: z.string().startsWith('image/'),
      base64Data: z.string().min(10),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Storage client unavailable' });
    return;
  }

  const cleanBase64 = parsed.data.base64Data.replace(/^data:image\/\w+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  const safeName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, '-');
  const storagePath = `products/${Date.now()}-${safeName}`;

  const { error: uploadErr } = await client.storage
    .from('product-images')
    .upload(storagePath, buffer, {
      contentType: parsed.data.contentType,
      upsert: false,
    });

  if (uploadErr) {
    res.status(400).json({ error: uploadErr.message });
    return;
  }

  const { data: urlData } = client.storage.from('product-images').getPublicUrl(storagePath);
  res.status(201).json({ url: urlData.publicUrl, path: storagePath });
});

// ================= ORDERS, CUSTOMERS & ENQUIRIES =================
adminRouter.get('/orders', async (req: AuthenticatedRequest, res) => {
  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { data: orders, error } = await client
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  const { data: profiles } = await client
    .from('profiles')
    .select('id, full_name, email, phone');

  const profileMap = new Map<string, any>();
  (profiles ?? []).forEach((p: any) => profileMap.set(p.id, p));

  const enriched = (orders ?? []).map((o: any) => ({
    ...o,
    customer: profileMap.get(o.user_id) || null,
  }));

  res.json({ orders: enriched });
});

adminRouter.patch('/orders/:id/status', async (req: AuthenticatedRequest, res) => {
  const parsed = orderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { data, error } = await client
    .from('orders')
    .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ order: data });
});

adminRouter.patch('/orders/:id/payment-status', async (req: AuthenticatedRequest, res) => {
  const parsed = orderPaymentStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const updates: Record<string, unknown> = {
    payment_status: parsed.data.payment_status,
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.payment_transaction_id) {
    updates.payment_transaction_id = parsed.data.payment_transaction_id;
  }
  if (parsed.data.payment_status === 'Paid') {
    updates.status = 'Confirmed';
  }

  const { data, error } = await client
    .from('orders')
    .update(updates)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ order: data });
});

adminRouter.get('/customers', async (req: AuthenticatedRequest, res) => {
  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, email, phone, address, city, pincode, role, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ customers: data ?? [] });
});

adminRouter.get('/enquiries', async (req: AuthenticatedRequest, res) => {
  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { data, error } = await client
    .from('custom_enquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ enquiries: data ?? [] });
});

adminRouter.patch('/enquiries/:id/status', async (req: AuthenticatedRequest, res) => {
  const parsed = enquiryStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const client = getAdminDbClient(req);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable' });
    return;
  }

  const { data, error } = await client
    .from('custom_enquiries')
    .update({ status: parsed.data.status })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ enquiry: data });
});
