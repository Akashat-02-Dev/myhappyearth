# My Happy Earth

**My Happy Earth** (`myhappyearth.com.au`) is an Australian sustainable living e-commerce storefront, editorial hub, and operations portal built with **Next.js 16 (App Router)**, **React 19**, **Supabase**, **Stripe Australia**, and **Tailwind CSS v4**.

The platform helps Australian households and commercial venues replace single-use plastics with low-impact essentials through curated product catalogues, a custom bundle builder, recurring refill subscriptions, an interactive eco-swap quiz, and transparent environmental impact tracking.

---

## Key Features

- **Storefront & Merchandising**
  - Filterable personal and commercial product catalogues (`/products/shop`, `/products/personal`, `/products/commercial`), rich category landing cards, and variant-aware product detail pages (`/productDetails/[id]`).
  - Interactive **Bundle Builder** (`/products/bundle`) and **60-Second Swap Quiz** modal for tailored starter kits.
  - Optimized asset delivery using Next.js 16 `preload`, `fetchPriority`, responsive `sizes`, explicit `loading="lazy"`, and deferred hover-swap image mounting.
- **Cart, Subscriptions & Checkout**
  - Persistent slide-over cart drawer (`CartDrawer`) powered by **Zustand** (`src/store/useCartStore.ts`) with one-time vs. subscription toggles, impulse top-ups, and optional server cart sync (`/api/cart/sync`).
  - **Stripe Australia** checkout integration (`/checkout`, `/api/checkout/session`, `/api/webhooks/stripe`) supporting cards, Apple Pay, Google Pay, Afterpay, and Zip, plus Australia Post shipping rate calculation (`/api/shipping/rates`) and post-purchase order views (`/order/[id]`).
- **Editorial & Impact Tracking**
  - Sustainability guides and stories (`/impact`, `/impact/[slug]`, `/our-impact`), customer reviews (`/api/reviews`), and streamlined general/wholesale enquiry workflows (`/contact`, `/enquiry`).
- **Hardened Admin Operations Portal (`/admin`)**
  - Protected via server-signed HTTP-only HMAC sessions (`/api/admin/auth/login`, `/logout`, `/session`).
  - Manage products and variants (`/api/admin/products`), upload optimized product imagery to the Supabase Storage `product-images` bucket (`/api/admin/upload`), sync seed inventory (`/api/admin/seed`), publish editorial blog posts (`/api/admin/blogs`), manage fulfillment (`/api/admin/fulfillment`), and update store settings (`/api/admin/settings`).
- **Security & Database Hardening**
  - Request proxy (`src/proxy.ts`) enforcing Content-Security-Policy, HSTS (in production), `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, Supabase session refresh, and an early admin API gate.
  - PostgreSQL Row-Level Security (RLS), restricted table `GRANT`s, and server-only secret key isolation (`supabase/migrations/001_initial_schema.sql` & `002_security_hardening.sql`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework** | Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5.9` |
| **Styling & Motion** | Tailwind CSS `v4` (`@tailwindcss/postcss`), Framer Motion `15`, Lucide React |
| **Database, Auth & Storage** | Supabase (`@supabase/supabase-js`, `@supabase/ssr`, `@supabase/server`) |
| **Payments & Fulfillment** | Stripe (`stripe`, `@stripe/stripe-js`, `@stripe/react-stripe-js`), Australia Post PAC API |
| **State Management** | Zustand `5` |
| **Legacy Compatibility** | Firebase `12` (optional fallback / one-time migration source) |

---

## Project Structure

```text
myhappyearth-v2/
├── public/                        # Static images, logos, and hero backgrounds
├── scripts/
│   └── seed-supabase.ts           # CLI catalog seeding script (db:seed / db:seed:dry)
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql # Core tables, indexes, and initial schema
│       └── 002_security_hardening.sql # RLS policies, privilege revocations, and hardening
├── src/
│   ├── app/
│   │   ├── account/               # Customer account portal
│   │   ├── admin/                 # Protected admin operations dashboard
│   │   ├── api/                   # Route handlers (admin/*, checkout, webhooks, shipping, catalog, health)
│   │   ├── checkout/              # Checkout flow
│   │   ├── contact/               # Contact & FAQ view
│   │   ├── enquiry/               # Commercial / wholesale enquiry page
│   │   ├── impact/                # Editorial guides listing & article detail ([slug])
│   │   ├── legal/                 # Legal policies & disclosures
│   │   ├── order/[id]/            # Order confirmation & post-purchase upsell view
│   │   ├── our-impact/            # Environmental impact overview
│   │   ├── productDetails/[id]/   # Product detail & variant selector
│   │   └── products/              # Shop, Personal, Commercial, and Bundle routes
│   ├── components/                # UI modules (admin, blog, bundle, cart, contact, home, impact, productDetails, products, quiz, shop)
│   ├── data/                      # Catalog seeds, category metadata, and editorial fallback data
│   ├── lib/                       # Supabase clients/repositories, Stripe helpers, security, checkout, email, env validation
│   ├── store/                     # Zustand client stores (useCartStore.ts)
│   ├── types/                     # Shared TypeScript domain contracts (commerce.ts)
│   └── proxy.ts                   # Next.js 16 request proxy (CSP/security headers, session refresh, admin gate)
├── .env.example                   # Environment variable template
├── eslint.config.mjs              # ESLint 9 + eslint-config-next configuration
├── next.config.mjs                # Next.js config (remote image patterns, Turbopack workerThreads strategy)
├── postcss.config.mjs             # PostCSS / Tailwind v4 configuration
└── tsconfig.json                  # TypeScript configuration
```

---

## Getting Started

### Prerequisites

- **Node.js `22.x`** LTS (recommended to match production) and **npm**
- A **Supabase** project (PostgreSQL database + `product-images` storage bucket)
- A **Stripe** account configured for AUD payments

### 1. Clone & Install

```bash
git clone https://github.com/Akashat-02-Dev/myhappyearth.git
cd myhappyearth
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and populate the required values:

```bash
cp .env.example .env.local
```

| Group | Variables | Notes |
| :--- | :--- | :--- |
| **App** | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_COMPANY_ABN` | Public site URL & Australian Business Number |
| **Admin Auth** | `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` | Server-only; use a strong 64-char hex secret for `ADMIN_SESSION_SECRET` |
| **Supabase (Public)** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Safe for browser SSR client |
| **Supabase (Server-Only)** | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`, `SUPABASE_SERVICE_ROLE_KEY` | **Never** prefix with `NEXT_PUBLIC_` |
| **Stripe** | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Required for checkout and `/api/webhooks/stripe` |
| **Shipping & Email** | `AUSPOST_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional / Phase 4 integrations |
| **Legacy Firebase** | `NEXT_PUBLIC_FIREBASE_*` | Optional migration/fallback credentials |

### 3. Apply Database Migrations & Seed Inventory

Run the SQL migrations in your Supabase SQL Editor in order:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_security_hardening.sql`

Then preview or run the catalog seed script (or sync directly from `/admin`):

```bash
npm run db:seed:dry
npm run db:seed
```

### 4. Run Locally

```bash
npm run dev
```

Open your configured `NEXT_PUBLIC_APP_URL` (default [http://localhost:3000](http://localhost:3000)).

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Next.js development server with Turbopack (`next dev --turbo`) |
| `npm run build` | Creates an optimized production build (`next build`) |
| `npm run start` | Serves the production build (`next start`) |
| `npm run lint` | Runs ESLint across the repository |
| `npm run db:seed` | Seeds catalog data into Supabase via `tsx scripts/seed-supabase.ts` |
| `npm run db:seed:dry` | Dry-runs the Supabase seed script without mutating data |

---

## Deployment Notes (Hostinger / Self-Hosted Node.js 22.x)

- **Turbopack PostCSS Sandbox Compatibility:** `next.config.mjs` enables `experimental: { turbopackPluginRuntimeStrategy: 'workerThreads' }` so PostCSS runs in worker threads when child-process loopback sockets are restricted in container build environments.
- **Environment Variables:** Ensure all server-only secrets (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_*`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) are configured in your hosting provider's environment settings before building/starting.
- **Webhooks:** Point Stripe webhook delivery to `https://<your-domain>/api/webhooks/stripe`.

---

## Verification Checklist

Before committing changes to `main`:

```bash
npx tsc --noEmit
npm run lint
npm run build
npm audit
```

---

## License

This project is licensed under the MIT License.
