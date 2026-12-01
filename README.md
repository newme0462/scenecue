# Prompt Library (by DicksonGrafiks)

Production-ready digital marketplace for tested **Seedance 2.5** video prompts. Built with Next.js 16 (Turbopack), React 19, Tailwind CSS 4, Supabase (with Row Level Security), and Paystack.

---

## Features Implemented

1. **Secure Admin Authentication**:
   - Supabase Auth login (`/admin/login`) with session management via `@supabase/ssr`.
   - Next.js route middleware protecting `/admin` and administrative APIs.
   - Admin sign out support.

2. **Full Admin Dashboard (`/admin`)**:
   - Live KPI overview: Total Prompts, Published, Drafts, Sales count, and Total Revenue in Naira.
   - Comprehensive prompt management: Add, Edit, Delete, and Toggle Published / Draft status.
   - Cloudinary video preview playback directly within the admin form.
   - Promotional access codes management: create promo codes, set max redemptions, and monitor usage.
   - Customer purchases and orders ledger.

3. **Database Architecture & Content Separation**:
   - Public catalog metadata stored in `prompts`.
   - Full sensitive prompt texts stored separately in `prompt_contents`.
   - **Row Level Security (RLS)**: Anonymous visitors can only read metadata for published prompts and content for free prompts. Premium prompt contents are strictly protected and only released via server-side verified download tokens.

4. **Cloudinary Video Playback**:
   - Hover preview on catalog cards.
   - Full responsive player on prompt detail pages.
   - Real-time video preview in admin prompt creation.

5. **Direct Free Downloads**:
   - One-click `.txt` download for free prompts (`/api/download/free?slug=...`) with clean formatting and licensing metadata.

6. **Paystack Payment Gateway**:
   - Premium prompt checkout with Paystack test mode.
   - Guest purchases: no account or password required; only email collected for delivery.
   - Server-side transaction initialization (`/api/paystack/initialize`) using trusted Supabase prices.
   - Verification endpoint (`/api/paystack/verify`) validating amount and currency.
   - Webhook (`/api/webhooks/paystack`) verifying HMAC-SHA512 `x-paystack-signature`.
   - Purchases recorded in `purchases` table upon verified payment.

7. **Secure Expiring Download Links**:
   - 48-hour cryptographically signed download tokens for purchased prompts (`/api/download/paid?token=...`).

8. **Email Delivery & Purchase Recovery**:
   - Transactional email delivery with receipt and download link via Resend or SMTP.
   - Self-service recovery page at `/recovery`: customers enter their email to retrieve fresh download links for all past purchases.

9. **Promotional Access Codes**:
   - Admin-managed discount/access codes allowing 100% free unlocks of premium prompts without a credit card.
   - Instant token generation and email delivery upon code redemption.

10. **Security & Dependency Upgrades**:
    - Upgraded to **Next.js 16.4.3**, **React 19.3.1**, and **Tailwind CSS 4.3.3**.
    - **0 vulnerabilities** reported by `npm audit`.

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Fill in the required credentials:
- `NEXT_PUBLIC_SUPABASE_URL`: `https://upzaqxumyecuxcnbxzxu.supabase.co`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon public key.
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role secret key (server-only).
- `ADMIN_EMAILS`: Your approved administrator email(s), e.g. `admin@dicksongrafiks.com`.
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`: Paystack test public key (`pk_test_...`).
- `PAYSTACK_SECRET_KEY`: Paystack test secret key (`sk_test_...`).
- `DOWNLOAD_TOKEN_SECRET`: Random 32-character string for signing download tokens.
- `RESEND_API_KEY`: (Optional) Resend API key for transactional email delivery.

### 3. Run Supabase Database Migration
In your [Supabase Dashboard](https://app.supabase.com):
1. Navigate to **SQL Editor**.
2. Run the script in `supabase/schema.sql` to create all tables, indexes, and RLS policies.
3. Run the script in `supabase/seed.sql` to populate initial demo prompts and the promo code `LAUNCHFREE`.

### 4. Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Paystack Webhook Configuration

In your Paystack Dashboard -> **Settings** -> **API Keys & Webhooks**:
- Set **Webhook URL** to:
  `https://your-domain.vercel.app/api/webhooks/paystack`
- Paystack will automatically send `charge.success` events signed with your `PAYSTACK_SECRET_KEY`.

---

## Deployment to Vercel

1. Push your repository to GitHub.
2. In [Vercel](https://vercel.com), click **Add New** -> **Project** and import this repository.
3. In **Environment Variables**, add all keys listed in `.env.example`.
4. Deploy! Next.js will build with Turbopack and optimize static and dynamic routes.
