# Supabase, Admin & Razorpay Setup Guide — MSP FURNITURES

MSP FURNITURES uses **Supabase Auth** (`@supabase/supabase-js`), PostgreSQL with **Row Level Security (RLS)**, and **Razorpay** (server-side order creation & HMAC signature verification).

## 1. Environment Variables

- **Frontend** (`frontend/.env`, copied from `frontend/.env.example`):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
VITE_BACKEND_URL=http://localhost:5000
```

- **Backend** (`backend/.env`, copied from `backend/.env.example`):

```env
PORT=5000
CORS_ORIGIN=http://localhost:5173

SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY

RAZORPAY_KEY_ID=rzp_test_XXXXXXXXXXXX
RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_KEY_SECRET
```

> **Security Note:** Never put `SUPABASE_SERVICE_ROLE_KEY` or `RAZORPAY_KEY_SECRET` inside `frontend/.env` or any `VITE_*` frontend variable.

## 2. Database Schema & Catalog Seed

In **Supabase Dashboard → SQL Editor**:
1. Run [`backend/supabase/schema.sql`](./supabase/schema.sql) to create/upgrade `profiles` (with `role`), `addresses`, `categories`, `products`, `cart_items`, `orders`, `order_items`, `payment_transactions`, `custom_enquiries`, and the `product-images` Storage bucket with strict RLS policies.
2. Run [`backend/supabase/seed_catalog.sql`](./supabase/seed_catalog.sql) to populate the initial 10 categories and 33 furniture products.

## 3. Creating an Admin User (Secure Role Assignment)

Customers cannot self-register as admins (`handle_new_user()` and `prevent_role_self_escalation()` strictly enforce `'customer'` on public signups and self-updates).

To grant admin access to your business owner account:
1. Register the account normally through `/register` (or create it in **Supabase Dashboard → Authentication → Users**).
2. Run this SQL in **Supabase SQL Editor**:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'your-admin-email@example.com';
   ```
3. Sign out and sign back in — the **Admin Dashboard** link (`/admin`) will appear in your navigation dropdown.

## 4. Razorpay Payment Integration

1. Create a Razorpay account and generate Test or Live API keys (`Key ID` and `Key Secret`) from **Razorpay Dashboard → Settings → API Keys**.
2. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to `backend/.env`.
3. Add `SUPABASE_SERVICE_ROLE_KEY` to `backend/.env` (required so the backend can update `orders.payment_status = 'Paid'` and record `payment_transactions` only after HMAC-SHA256 verification succeeds).
4. Restart the backend server (`npm run dev:backend`).
