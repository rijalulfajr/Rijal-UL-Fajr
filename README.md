# RIJAL UL FAJR — Secure-store starter (India-first)

This package contains the storefront, authenticated Supabase admin dashboard, SQL schema with Row Level Security, product image assets, and Supabase Edge Function starters for Razorpay order creation, payment verification and webhook handling.

## Important: not live yet
No cloud project, credentials, merchant approval, hosting account, domain, real product price, stock, legal identity or shipping contract has been supplied. Therefore this package is a deployable starter, **not an activated store**. Do not accept real orders or payments until the checklist below is completed and tested.

## Files
- `index.html`, `styles.css`, `store.js`: customer storefront and cart.
- `admin.html`, `admin.css`, `admin.js`: Supabase Auth admin sign-in and product/order/settings dashboard.
- `policies.html`: policy drafts; replace every business placeholder before launch.
- Root-level `.webp` files: product and brand photos. Keep them beside `index.html` (this matches the current GitHub repository layout).
- `supabase/schema.sql`: database tables and RLS. Private bank/UPI fields are separated into an admin-only table; public settings do not expose settlement details.
- `supabase/functions/*`: server-side payment/order functions. Secrets belong in Supabase Edge Function secrets only.

## Setup (best done on a computer; Android is possible but CLI deployment is difficult)
1. Create a Supabase project at https://supabase.com/dashboard. Select an India region if offered and appropriate.
2. In Supabase SQL Editor, run the complete `supabase/schema.sql`.
3. In Authentication, create your admin user with a strong unique password. Copy its Auth user UUID. Run: `insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');`
4. Deploy the three Edge Functions using Supabase CLI from this folder. Link your project, then set secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `SITE_URL`. Do not place secret keys in HTML, JS, GitHub, or ChatGPT.
5. In `store.js`, replace `SUPABASE_URL` and `SUPABASE_ANON_KEY` with the project URL and public anon/publishable key. In `admin.html`, enter the same URL and public key at first admin login. The public key is designed for browser use; never use the service-role key.
6. Deploy the entire folder to a static host that supports HTTPS and serves the root files (Netlify or Cloudflare Pages are suitable). GitHub Pages can serve the storefront, but it does not deploy Supabase Edge Functions.
7. Open `/admin.html`, connect the project, sign in, and add your Auth UUID to `admin_users` as above. Configure actual product price, photos, descriptions, verified garment specs, size chart and stock. Publish only when ready.

## Razorpay
Apply at https://razorpay.com/ using your actual legal/business structure. Complete KYC and wait for approval. Test with Razorpay test credentials first. Configure webhook URL: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/razorpay-webhook`; subscribe to payment captured/failed events and use the webhook secret in Supabase. Switch to live credentials only after successful end-to-end tests and merchant activation. International card processing needs eligibility/activation.

## Security and known limitations
- RLS restricts admin tables to the Auth user explicitly listed in `admin_users`. The public browser receives only the Supabase anon/publishable key.
- Bank account and UPI settlement details are kept in `private_store_settings`, which has admin-only RLS. The order Edge Function returns manual-transfer details only for a bank-transfer checkout.
- Payment secrets must never be exposed to browser code. Verify payment signatures server-side and validate webhook signatures.
- This starter is not yet hardened for high-volume concurrent checkouts: stock checking/decrement must be moved into an atomic Postgres transaction/RPC with reservation expiry before launch. Also add rate limiting/bot protection, order confirmation email/SMS, courier API integration, tracking, refund workflow, GST invoice handling, backups and monitoring as appropriate.
- Do not treat COD as paid revenue. Verify payment captured status before dispatching prepaid orders.
- Use HTTPS, strong admin password and MFA where available. Never share passwords, OTPs, UPI PINs, service-role keys or Razorpay secrets.

## Before launch
Confirm actual seller/legal name, business address, support phone, grievance contact, tax/invoice treatment, final terms/privacy/shipping/returns/cancellation policies, actual material/care/country-of-origin claims, measured size chart, INR prices, per-size inventory, shipping and COD serviceability. International orders remain enquiry-only until courier coverage, rates, customs and duties are agreed. Obtain appropriate Indian legal/tax review.
