import { Router } from 'express';
import { ENV } from '../config/env.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    service: 'msp-furnitures-backend',
    status: 'ok',
    supabaseConfigured: ENV.isSupabaseConfigured,
    timestamp: new Date().toISOString(),
  });
});
