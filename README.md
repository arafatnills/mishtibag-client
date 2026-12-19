# Mishtibag Client (`mishtibag-Client`)

Frontend web storefront, Admin dashboard, and Super Admin governance console for **Mishtibag** (`মিষ্টিবাগ`) — an online Bangladesh specialty food store for seasonal Mango (আম), Khejur & Akher Gur (খেজুর ও আখের গুড়), Honey (মধু), and Combo Gift Packs.

- **Production Storefront:** `https://mishtibag-client.vercel.app`
- **Backend API:** `https://mishtibag-server.vercel.app`
- **Full Cross-Repo Reference:** [`../docs/all-features.md`](../docs/all-features.md)

---

## Tech Stack

- **Framework:** Next.js `16.4.6` (App Router, `output: "export"` static site, `trailingSlash: true`, `images: { unoptimized: true }`)
- **UI & Styling:** React 19, TypeScript, Tailwind CSS v4, shadcn/ui + Radix UI, Lucide Icons, `tw-animate-css`
- **Data & State:** TanStack Query v5, `ofetch`, Zustand (`localStorage`-persisted cart), React Hook Form + Zod v4, Recharts, Sonner toasts
- **Localization:** Full bilingual **Bangla (default)** and **English** dictionaries (`src/lib/i18n/bn.ts` & `en.ts`) with localized numerals (`toBanglaDigits` / `formatNumber`) and `Asia/Dhaka` formatting
- **Code Quality:** Biome (`@biomejs/biome` lint & format) + React Compiler

---

## Quick Start

### 1. Environment Variables

Create `.env` (or `.env.local`):

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_META_PIXEL_ID=
```

### 2. Install, Check & Build

```bash
pnpm install
pnpm dev              # Local development server (http://localhost:3000)
npx tsc --noEmit      # TypeScript check
pnpm lint             # Biome check
pnpm format           # Biome format --write
pnpm build            # Static export -> out/
```

---

## Storefront Features & Pages (`(public)`)

### Navigation, Theme Hydration & Global UX
- **Header (`Navbar` & `MobileMenu`)**: Top-level links for Home (`/`), All Products (`/shop`), Categories dropdown, Offers (`/offers`), Contact (`/contact`), and Track Order (`/track-order`), plus debounced bilingual search autocomplete (`SearchAutocomplete`), Bangla/English switcher, and persistent Cart drawer button with badge.
- **Dynamic Brand, Theme & Feature Hydration (`SiteConfigProvider`)**: Pre-paint hydration script prevents theme flash, dynamically applies published CSS variables, radius, button/header styles, checks `siteStatus` (`LIVE` vs `SUSPENDED` overlay via `SiteStatusGate`), refreshes feature flags cleanly on tab focus, and gates all 20 UI features via `useFeatureFlag(...)`.
- **Floating Action Bar (`FloatingActions`)**: Responsive Call, WhatsApp (prefilled product/page link), and Scroll-to-Top actions that dynamically clear sticky mobile purchase bars via `--bottom-bar-height` (`usePublishBottomBarHeight`).
- **Meta Pixel & Cookie Consent (`ConsentBanner`)**: Gated browser pixel events (`PageView`, `ViewContent`, `Search`, `AddToCart`, `InitiateCheckout`, `AddPaymentInfo`, `Purchase`) synced with server CAPI deduplication (`event_id`); automatically disabled on `/admin/*`, Super Admin, and suspended mode.

### Shopping, Catalog & Product Experience
- **Home (`/`)**: Admin-managed responsive Hero Banner Slider (`HeroBannerSlider` supporting desktop/mobile images & configurable autoplay), category chips, **Flash Sales & Combo Bundle Deals (`BundlesFlashShowcase`)** with live countdown & savings badges, featured products, pre-order showcase (when active), offer highlight strip, 3-step ordering guide, FAQ, customer testimonials, and Facebook community CTA.
- **Catalog (`/shop`, `/categories/[slug]`)**: URL-synchronized search, category, price range, stock, offer, seasonal availability, and sort filters with mobile filter `Sheet`, removable filter chips, and numbered URL pagination (`PaginationNav`).
- **Product Detail (`/products/[slug]` & `/products/view?slug=...`)**: Static SSG pages + dynamic client query fallback for newly added items, multi-image gallery & lightbox, variant selector pills, per-variant Flash Sale badges & server-time synced `FlashSaleCountdown`, Wholesale Bulk Pricing tier cards & `"Add N more to save"` nudges, Buy-X-Get-Y `OfferProgressBar` (when `progressBar` is enabled), `"Notify Me"` dialog (`NotifyMeDialog`) on `COMING_SOON` / `OUT_OF_SEASON` / allowed out-of-stock products, `ProductQaSection`, `FrequentlyBoughtTogetherSection`, `RecentlyViewedSection`, and sticky mobile purchase bar.
- **Offers (`/offers`)**: Active Flash Sales, full-width desktop / responsive Combo Bundle cards (`BundlesFlashShowcase`), and Buy-X-Get-Y product offers.
- **Combo Bundle Detail (`/bundles/view?slug=...`)**: Breadcrumb, component thumbnails & quantities, Flash Sale countdown, bundle savings breakdown, quantity stepper, and sticky mobile Add/Order bar.
- **Loyalty & Referral Lookup (`/loyalty`)**: Privacy-safe balance/tier/history lookup requiring both normalized BD phone and matching order number, plus referral code/link sharing tools.

### Cart, Checkout & Tracking
- **Cart Drawer (`CartDrawer`) & Cart Page (`/cart`)**: Mixed `PRE_ORDER` / `AVAILABLE` cart protection, bulk tier price calculation (`useCartTotals`), free-item offer display, offer & free-delivery progress bars (`progressBar` flag enforced), and `"You may also like"` suggestions (`recommendations` flag).
- **Single-Page Checkout (`/checkout`)**:
  - Searchable 64 District -> 495 Thana/Upazila selectors with mobile-safe popovers, live zone delivery fee lookup, and free-delivery threshold progress.
  - **Gift Option (`giftOption`)**: Toggle to send as gift with recipient name/phone/address/district/thana, gift note, hide-prices-on-invoice option, and optional paid gift wrapping.
  - **Preferred Delivery Date & Time Slot (`deliverySlots`)**: Date & capacity-aware slot selector respecting Dhaka cutoff time, lead days, blackout dates, weekdays, and pre-order delivery range.
  - **Discounts & Payment**: Promo coupons, Loyalty points redemption, Referral discount codes, plus **COD** and manual **bKash** (`TrxID` submission). Also captures abandoned checkout progress safely.
- **Order Success (`/order-success`) & Order Tracking (`/track-order`)**: Vertical status timeline, payment verification badge, pre-order delivery window, and public-safe Steadfast courier tracking steps (hiding sensitive gift phone/message).
- **Static & Info Pages**: `/about`, `/contact`, `/delivery-policy`, `/return-policy`, `/terms`, `/privacy`, `/sitemap.xml`, `/robots.txt`.

---

## Admin Dashboard Routes (`/admin/*`)

Protected by Admin JWT authentication (`/admin/login`):
- `/admin` — Overview KPIs, sales charts, recent orders, low-stock & Steadfast summary
- `/admin/orders` — Order filters (`WEBSITE`, `FACEBOOK`, `WHATSAPP`, `PHONE`, `OTHER`, courier status, delivery slot/tomorrow filters), single & bulk invoice print (supports gift hide-price mode), bKash verification, status updates, and Steadfast booking
- `/admin/orders/new` — Manual order creation (Facebook/WhatsApp/phone) with customer lookup, live server preview, offer/tier/gift/slot support, and fee override
- `/admin/products` — Product & variant CRUD, Cloudinary images, stock/thresholds, pre-order/seasonal dates
- `/admin/categories` — Category CRUD with Cloudinary images
- `/admin/offers` — Buy-X-Get-Y Quantity Offers & Promo Coupons
- `/admin/bundles` — Combo Bundles with Cloudinary file upload/preview/cleanup & component stock sync
- `/admin/flash-sales` — Flash Sales scheduler, quantity caps, and discount stacking rules
- `/admin/bulk-pricing` — Wholesale bulk price tiers manager
- `/admin/notify-requests` — Back-in-stock subscriber demand, WhatsApp dispatch & templates, CSV export
- `/admin/product-qa` — Q&A moderation queue, answers, blocked words & auto-approve settings (with sidebar unanswered count badge)
- `/admin/recommendations` — Frequently Bought Together recalculation & pin/exclude overrides
- `/admin/delivery` — Delivery zones, free-delivery threshold, time slots & blackout dates
- `/admin/abandoned-carts` — Abandoned cart follow-up, Call/WhatsApp recovery & purge
- `/admin/courier` — Steadfast balance, configuration status, payouts & webhook logs
- `/admin/customers` — Normalized customer directory & order history modal
- `/admin/loyalty` — Loyalty & referral rules, customer point accounts, ledger, manual audit-logged adjustments & CSV export
- `/admin/reports` — Date-range sales/product/district/courier analytics charts & CSV exports
- `/admin/alerts` — WhatsApp, Telegram, Daily Summary & Encrypted DB Backup heartbeat health
- `/admin/pixel` — Meta Pixel & Server CAPI status, test events & `TrackingLog`
- `/admin/settings` — Shop info, COD/bKash config, gift wrap settings, hero banner slider & Vercel static rebuild trigger
- `/admin/engagement` — Customer testimonials & Contact inbox
- `/admin/account` — Admin profile & password management

---

## Super Admin Governance Console (`/sa-7b9d4f2e1c`)

Hidden, non-indexed governance console backed by isolated Super Admin JWT + TOTP 2FA:
- **Brand & Assets:** Shop names, taglines, validated logo/favicon/OG image uploads, contact & social links
- **Theme & Contrast:** Live color palette editor with deterministic WCAG AA contrast enforcement, radius, button & header styles, plus draft/preview/publish & 20-version rollback history
- **Feature Flags (20 Toggles):** Live control over `preOrder`, `heroBanners`, `coupons`, `offers`, `progressBar`, `abandonedCart`, `courierPanel`, `whatsappAlerts`, `telegramAlerts`, `metaTracking`, `reports`, `manualOrders`, `notifyMe`, `recommendations`, `productQa`, `bulkPricing`, `bundlesFlashSales`, `giftOption`, `deliverySlots`, and `loyaltyReferral`
- **Site Mode Switch (`LIVE` / `SUSPENDED`) & Rebuild Trigger:** Instant customer maintenance gate and static export rebuild hook

---

## Static Export & Deployment (`output: "export"`)

1. All dynamic query-driven pages wrap `useSearchParams()` inside `<Suspense>`, with zero Next.js API routes or SSR runtime dependencies.
2. **Social Crawler OG Routing (`vercel.json`)**: Proxies crawler User-Agents (`WhatsApp`, `facebookexternalhit`, `Twitterbot`, etc.) on `/products/:slug` and `/products/view` to `https://mishtibag-server.vercel.app/og/product/...` so shared links always display live PostgreSQL titles, prices, and Cloudinary thumbnails.
3. **Apache / cPanel Static Hosting**: Because `trailingSlash: true` exports routes as `<route>/index.html`, upload `out/` to `public_html/` with an `.htaccess` rewrite appending trailing slashes and pointing `ErrorDocument 404 /404/index.html`.
