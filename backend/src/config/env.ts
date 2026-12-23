import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const ENV = {
  port: Number(process.env.PORT || 5000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
  supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
  razorpayWebhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim(),
  merchantUpiId: (process.env.MERCHANT_UPI_ID || '').trim(),
  merchantBusinessName: (process.env.MERCHANT_BUSINESS_NAME || 'MSP FURNITURES').trim(),
  get isSupabaseConfigured(): boolean {
    return Boolean(this.supabaseUrl && this.supabaseAnonKey);
  },
  get isRazorpayConfigured(): boolean {
    return Boolean(this.razorpayKeyId && this.razorpayKeySecret);
  },
  get isWebhookConfigured(): boolean {
    return Boolean(this.razorpayWebhookSecret);
  },
  get isUpiQrConfigured(): boolean {
    return Boolean(this.merchantUpiId);
  },
};
