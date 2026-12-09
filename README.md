# THE 3D LAB

> *Where Imagination Takes Shape.*

A single-seller online storefront for precision 3D printed products and custom STL/OBJ/3MF printing in India, built with Next.js (App Router, TypeScript strict), Tailwind CSS, shadcn/ui, Zustand, React Hook Form + Zod, Supabase (Postgres, Auth, Storage, RLS), Razorpay Standard Checkout, Shiprocket, and Resend.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env*`):
   ```bash
   cp .env.example .env.local
   ```
3. Apply Supabase SQL migrations and sample seed data in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_storage_and_helpers.sql`
   - `supabase/migrations/0003_wishlist_newsletter_and_indexes.sql`
   - `supabase/migrations/0004_product_specs.sql`
   - `supabase/migrations/0005_order_guest_token_and_events.sql`
   - `supabase/migrations/0006_quotes_guest_token.sql`
   - `supabase/seed.sql` (Flexi, Figure & Play collections, 12 products with variants, coupon `WELCOME10`)
4. Promote your owner user account to admin in Supabase SQL Editor:
   ```sql
   update public.users set role = 'admin' where email = 'your-owner-email@example.com';
   ```
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — start Next.js development server
- `npm run typecheck` — run `next typegen && tsc --noEmit`
- `npm run lint` — run ESLint
- `npm run build` — build production bundle
