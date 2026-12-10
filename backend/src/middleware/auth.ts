import { NextFunction, Request, Response } from 'express';
import { User } from '@supabase/supabase-js';
import {
  createUserSupabaseClient,
  supabaseAdmin,
  supabasePublic,
} from '../config/supabase.js';

export interface AuthenticatedRequest extends Request {
  user?: User;
  accessToken?: string;
  userRole?: 'customer' | 'admin';
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!supabasePublic) {
    res.status(503).json({
      error: 'Supabase is not configured on the backend server.',
    });
    return;
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Missing Bearer authentication token.' });
    return;
  }

  try {
    const { data, error } = await supabasePublic.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Invalid or expired authentication session.' });
      return;
    }

    req.user = data.user;
    req.accessToken = token;
    next();
  } catch {
    res.status(401).json({ error: 'Failed to verify authentication token.' });
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user || !req.accessToken) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const reader = supabaseAdmin ?? createUserSupabaseClient(req.accessToken);
  if (!reader) {
    res.status(503).json({ error: 'Supabase is not configured on the backend server.' });
    return;
  }

  try {
    const { data: profile, error } = await reader
      .from('profiles')
      .select('role')
      .eq('id', req.user.id)
      .maybeSingle();

    if (error || !profile || profile.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Administrator privileges required.' });
      return;
    }

    req.userRole = 'admin';
    next();
  } catch {
    res.status(403).json({ error: 'Unable to verify administrator role.' });
  }
}
