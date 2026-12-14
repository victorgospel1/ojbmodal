# OJB Logistics — Accessories Store

Fashion & jewellery accessories e-commerce site for Nigeria / West Africa.
**Next.js (App Router) + Tailwind v4 + Convex (DB, functions, file storage, realtime, Convex Auth) + Paystack.**

- Guest checkout, prices in ₦, delivery fee by state, coupons, order tracking, wishlist, WhatsApp buttons
- Owner-only admin at `/admin` (products, categories, orders, customers, delivery, banners, coupons, settings)
- Every price/fee/discount is recomputed on the server. Payments are verified with Paystack (API + signed webhook) before an order becomes **Paid**, and stock only drops after that.

## 1. Run it locally

```bash
npm install
npx convex dev            # first run: log in, create a project. Keep this terminal open.
```

`convex dev` writes `NEXT_PUBLIC_CONVEX_URL` into `.env.local` and regenerates `convex/_generated/*`.
Then copy the rest from `.env.example`:

```bash
cp .env.example .env.local     # then edit: Convex URL, Paystack PUBLIC key, site URL
npm run dev                    # http://localhost:3000
```

### Convex environment variables (set once per deployment)

```bash
npx @convex-dev/auth                                   # generates JWT keys + sets SITE_URL
npx convex env set ADMIN_EMAIL you@example.com         # the ONLY email allowed to be admin
npx convex env set PAYSTACK_SECRET_KEY sk_test_xxx     # SECRET key: Convex only, never in Next/Vercel
npx convex env set SITE_URL http://localhost:3000      # your real https URL in production
```

### Sample data (optional, safe to run once)

```bash
npm run seed        # = npx convex run seed:run  → 9 categories, 24 products, banners, delivery rates, coupon WELCOME10
```

Already seeded with the first design? Run `npx convex run seed:refreshBanners` once to put in the new homepage banners (banners that have photos are kept).

Seeded products have no photos on purpose — upload real ones in **/admin → Products**.

### Create the admin account

Open `/admin` → **"First time? Create the owner account"** → use the exact `ADMIN_EMAIL` and choose a password.
Any other email is rejected by the server, and every admin query/mutation re-checks the owner on the server.

## 2. Paystack

1. Dashboard → **Settings → API Keys**: copy the **public** key into `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` (Next/Vercel) and the **secret** key into Convex (`npx convex env set PAYSTACK_SECRET_KEY …`). Start with `pk_test_` / `sk_test_`.
2. Dashboard → **Settings → API Keys & Webhooks → Webhook URL**:
   `https://<your-deployment>.convex.site/paystack-webhook`
   (find `<your-deployment>.convex.site` in Convex dashboard → Settings → URL & Deploy Key → HTTP Actions URL).
3. Test with Paystack's test cards. Switch to live keys (both places) when you go live.

How payment is confirmed (both paths call the same idempotent function):
- **Browser path:** after the popup closes, the order page asks the server to verify with Paystack's API.
- **Webhook path:** Paystack calls `/paystack-webhook`; the request must carry a valid HMAC-SHA512 signature. This covers customers who close the tab before returning.
- The charged **amount and currency must equal what our database says is owed**, otherwise the order is not marked paid.

## 3. Deploy

1. **Convex production:** `npx convex deploy`, then set `ADMIN_EMAIL`, `PAYSTACK_SECRET_KEY`, `SITE_URL` (= your https domain) and run `npx @convex-dev/auth` against production (`--prod`). Optionally `npx convex run --prod seed:run`.
2. **Vercel:** import the repo; add `NEXT_PUBLIC_CONVEX_URL` (production URL), `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, `NEXT_PUBLIC_SITE_URL`. Build command: `npx convex deploy --cmd "npm run build"` (deploys Convex and builds Next together; add `CONVEX_DEPLOY_KEY` from Convex dashboard).
3. Update the Paystack webhook URL to the **production** `.convex.site` address.
4. In **/admin → Store settings** set your real WhatsApp number, phone, email, address and logo.

## 4. Folder structure

```
app/
  (shop)/            storefront: home, shop, product/[slug], cart, checkout, order/[no], track, wishlist, static pages
  admin/             owner dashboard (login gate + sidebar + pages)
  layout.tsx · sitemap.ts · robots.ts · globals.css (design tokens)
components/          Header, Footer, CartDrawer, ui (cards, banners), Providers, StaticContent
convex/              schema, auth, http (Paystack webhook), orders, payments, products, categories,
                     banners, coupons, delivery, settings, customers, admin, home, seed, lib
lib/                 store (cart/wishlist/state), format, paystack loader, upload, icons, themes
tests/               vitest + convex-test (money logic, webhook signature, admin protection)
```

## 5. Tests

```bash
npm test      # 10 tests: server-side pricing, idempotent payment, wrong amount refused,
              # forged webhook refused, order privacy, admin protection, cancel → restock
npm run lint  # TypeScript check
```

## 6. Design

The reference (marketplace layout) drives the look: white surfaces, grey-blue tints, deep-blue actions, rounded cards, circular category tiles, 5-up product rows, banner grids.
Tokens live in `app/globals.css` (`--color-brand` etc.). Colours are estimated from a compressed screenshot — send the original style guide to lock exact hex values.

## 7. Things to review before launch

- **Shipping/returns, Terms and Privacy** pages contain sensible starter text (7-day returns, delivery estimates, NDPA-style privacy). Edit `components/StaticContent.tsx` to match your real policies; have a lawyer review Terms/Privacy.
- Delivery fees: defaults ₦3,500 with sample per-state rates (Abia ₦1,500 …) and free delivery above ₦50,000 — change in **/admin → Delivery**.
- Refunds are issued from the Paystack dashboard; cancelling a paid order in the admin returns the stock.
- No rate limiting on order creation yet (Convex has no built-in); consider adding one if you see abuse.
- Customer reviews/star ratings are intentionally not shown (the design has them; there is no real review system, so no fake numbers).
