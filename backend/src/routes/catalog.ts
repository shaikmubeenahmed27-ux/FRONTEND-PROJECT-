import { Router } from 'express';
import { supabasePublic } from '../config/supabase.js';

export const catalogRouter = Router();

catalogRouter.get('/categories', async (_req, res) => {
  if (!supabasePublic) {
    res.status(503).json({ error: 'Supabase not configured' });
    return;
  }

  const { data, error } = await supabasePublic
    .from('categories')
    .select('*')
    .order('display_order', { ascending: true });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ categories: data ?? [] });
});

catalogRouter.get('/products', async (_req, res) => {
  if (!supabasePublic) {
    res.status(503).json({ error: 'Supabase not configured' });
    return;
  }

  const { data, error } = await supabasePublic
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ products: data ?? [] });
});

catalogRouter.get('/products/:slug', async (req, res) => {
  if (!supabasePublic) {
    res.status(503).json({ error: 'Supabase not configured' });
    return;
  }

  const { data, error } = await supabasePublic
    .from('products')
    .select('*')
    .or(`slug.eq.${req.params.slug},id.eq.${req.params.slug}`)
    .maybeSingle();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  res.json({ product: data });
});
