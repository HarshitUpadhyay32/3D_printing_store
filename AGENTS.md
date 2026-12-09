# AGENTS.md: 3D Printing Store

Guidance for AI coding agents (Antigravity) working in this repo. Read this fully before making changes.

## Project

A single-seller online store for 3D printed products, built for customers in India. One owner sells his own prints. There are no seller accounts and no marketplace logic.

Core flow: browse products, add to cart, checkout, pay with Razorpay, admin fulfils the order, customer gets tracking.

Also supported: a custom print service where a customer uploads an STL file and requests a quote.

## Tech stack

- Next.js (App Router) with TypeScript, one codebase for frontend and backend
- Tailwind CSS and shadcn/ui
- Zustand for cart state, persisted in localStorage
- React Hook Form and Zod for forms and validation
- Supabase (Postgres, Auth, Storage) with Row Level Security on
- Razorpay Standard Checkout for payments (UPI, cards, netbanking, wallets)
- Shiprocket for shipping rates, labels and tracking
- Resend for transactional email
- Vercel for hosting, Cloudflare for DNS, Sentry for errors

Do not add a new dependency or swap any of the above without asking.

## File structure

```text
app/
  (shop)/            # public pages: home, products, products/[slug], cart, checkout, order/[id], custom-print, account
  admin/             # dashboard, products, orders, quotes (protected)
  api/
    orders/create/route.ts
    orders/verify/route.ts
    webhooks/razorpay/route.ts
    shipping/rates/route.ts
    quotes/route.ts
    upload/route.ts
components/
  ui/                # shadcn components
  home/Hero.tsx      # animated top product hero (see below)
  ProductCard.tsx, CartDrawer.tsx, CheckoutForm.tsx, ModelViewer.tsx
lib/                 # db.ts, razorpay.ts, shipping.ts, email.ts, validators.ts, auth.ts
store/cart.ts
middleware.ts        # protects /admin
```

Keep to this layout. Put new server logic in `lib/`, new routes under `app/api/`, and shared UI in `components/`.

## Database tables

`products`, `categories`, `variants`, `users`, `addresses`, `orders`, `order_items`, `quotes`, `coupons`, `reviews`.

- `orders.status`: `pending`, `paid`, `printing`, `shipped`, `delivered`, `cancelled`, `refunded`
- `orders` stores `razorpay_order_id`, `razorpay_payment_id`, an address snapshot and `tracking_number`
- `order_items` stores `price_at_purchase`, so later price changes never alter old orders

Schema changes go through migrations. Never edit the live database by hand.

## Payment flow (critical)

- The client sends only product ids and quantities to `POST /api/orders/create`.
- The server recalculates every price from the database, creates the Razorpay order (amount in paise) and saves a pending order.
- The client opens Razorpay Checkout using the returned order id and the public Key ID.
- `POST /api/orders/verify` computes HMAC SHA256 of `order_id|payment_id` with the Key Secret and compares it to the signature.
- `POST /api/webhooks/razorpay` verifies the webhook signature, then handles payment captured and failed events. It is the source of truth.
- Mark an order paid exactly once. Use the payment id as an idempotency key so duplicate webhooks do nothing.
- After paying: reduce stock, send the confirmation email, notify the owner.

Never trust a price, total or payment status that comes from the browser.

## Security rules

- Secrets only in environment variables. The Razorpay Key Secret and webhook secret never reach the client bundle.
- Validate all input with Zod on the server, not only in the form.
- Use the ORM or parameterized queries only. No string-built SQL.
- Protect `/admin` pages and admin APIs with middleware plus a server-side role check.
- Rate limit login, OTP, coupon, order and quote endpoints.
- CAPTCHA (Cloudflare Turnstile) on signup, contact and quote forms.
- Uploads accept only `.stl`, `.obj` and `.3mf`, max about 50 MB, checked server-side, stored in a private bucket and served with signed URLs.
- Set security headers: CSP, `X-Frame-Options`, `HSTS`.
- Never store or log card data, keys or full payment payloads.

## Home page hero animation

The home page shows the top product in an animated hero. Reference: `hero-animation.html` in the project root. Port it to `components/home/Hero.tsx` as a client component.

Behaviour to keep:

- A brush-stroke swipe wipes across the section (rough edges via an SVG turbulence and displacement filter).
- A huge brush-style product name (Permanent Marker font) pops in letter by letter behind the product.
- The product drops in with a bounce, then floats and tilts toward the mouse. The name shifts the opposite way for depth.
- Paint splatter dots pop in and small outline and filled shapes float around.
- Two googly eyes on the product follow the cursor, and blink on a timer.
- A replay control restarts the intro for testing.

Implementation rules:

- Drive theming from CSS variables (`--c` accent, `--bg`, `--c2`). Each product supplies its own colors.
- Product, name, price and description come from props or the database, never hard-coded.
- Use a transparent PNG or WebP for the product image, loaded with `next/image`.
- Respect `prefers-reduced-motion`. Provide a static layout for it.
- Must work on mobile. Hide the description and stack the price and button there.
- Prefer CSS animations. Use JS only for mouse tracking.

## Conventions

- TypeScript strict mode. No `any` unless commented why.
- Server components by default. Add `"use client"` only where state or events need it.
- Money is stored as integer paise in the database and formatted as INR in the UI.
- Keep components small. One component per file, PascalCase names.
- Images in WebP, lazy loaded, with explicit width and height.
- Write accessible markup: alt text, button labels, focus states, keyboard support.
- Error handling on every API route, returning clear JSON errors and correct status codes.

## Workflow for agents

- Read the relevant files first. Do not guess at existing code.
- For a non-trivial task, write a short plan and wait for approval before editing.
- Make small, focused changes. Do not refactor unrelated code.
- Run lint and type check after changes. Fix what you broke.
- Test payments in Razorpay test mode only. Never use live keys in development.
- Never commit `.env*` files or secrets.
- Summarise what changed and what still needs doing.

## Environment variables

```env
NEXT_PUBLIC_RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SHIPROCKET_EMAIL=
SHIPROCKET_PASSWORD=
RESEND_API_KEY=
NEXT_PUBLIC_SITE_URL=
```

## Build order

1. Setup: Next.js, Tailwind, Supabase, auth
2. Catalog and product page, with the hero on the home page
3. Cart and checkout form
4. Razorpay order create, verify and webhook (test mode)
5. Emails, admin dashboard, shipping
6. Custom print quote feature, policy pages, SEO, security hardening
7. Razorpay KYC, switch to live keys, launch

## Policy pages (required for Razorpay KYC)

Shipping policy, returns and refunds, privacy policy, terms and conditions, contact page. Show full pricing including shipping at checkout.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
