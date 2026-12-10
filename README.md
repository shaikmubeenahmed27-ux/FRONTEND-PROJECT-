# MSP FURNITURES — Full-Stack Workspace

Organized into separate `frontend/` and `backend/` directories.

## Directory Structure

```text
.
├── frontend/                   # React 18 + TypeScript + Vite + Tailwind storefront & customer portal
│   ├── public/images/          # Brand logo, favicon, and furniture photography
│   ├── src/                    # Components, pages, Zustand stores, catalog data, and tests
│   ├── .env                    # Frontend public environment variables (VITE_SUPABASE_*)
│   └── package.json
├── backend/                    # Express + TypeScript API & Supabase SQL schema
│   ├── src/                    # Auth middleware, health, and RLS-scoped customer API routes
│   ├── supabase/schema.sql     # Postgres tables, signup trigger, and RLS policies
│   ├── SUPABASE_SETUP.md       # Supabase configuration guide
│   ├── .env                    # Backend server environment variables
│   └── package.json
└── package.json                # Root workspace convenience scripts
```

## Running Locally

- **Frontend** (http://localhost:5173):
  ```bash
  npm run dev:frontend
  ```
- **Backend API** (http://localhost:5000):
  ```bash
  npm run dev:backend
  ```

## Building & Testing

- **Frontend Build & Tests**:
  ```bash
  npm run build:frontend
  npm run test:frontend
  ```
- **Backend Build & Tests**:
  ```bash
  npm run build:backend
  npm run test:backend
  ```
