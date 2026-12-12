import type { FeatureFlagKey } from "@/lib/siteConfig";

export const FEATURE_META: Array<{
  key: FeatureFlagKey;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  warn?: boolean;
}> = [
  {
    key: "preOrder",
    titleBn: "প্রি-অর্ডার পণ্য",
    titleEn: "Pre-Order Products",
    descBn: "হোম ও শপে প্রি-অর্ডার ব্যাজ, ফিল্টার এবং প্রি-অর্ডার চেকআউট নিয়ন্ত্রণ করে।",
    descEn:
      "Controls pre-order badges, shop filters, and pre-order checkout validation.",
  },
  {
    key: "heroBanners",
    titleBn: "হিরো ব্যানার স্লাইডার",
    titleEn: "Hero Banner Slider",
    descBn: "বন্ধ করলে হোম স্লাইডার ও অ্যাডমিন ব্যানার ট্যাব লুকানো হবে।",
    descEn: "Hides the home hero banner slider and the admin Banners tab.",
  },
  {
    key: "offers",
    titleBn: "কিনুন-পান অফার (Buy X Get Y)",
    titleEn: "Buy X Get Y Offers",
    descBn: "বন্ধ করলে অফার পেজ, হোম অফার ব্যানার ও কার্ট ফ্রি আইটেম হিসাব বন্ধ হবে।",
    descEn:
      "Disables /offers views, home offer strip, and automatic free item promos.",
  },
  {
    key: "coupons",
    titleBn: "ডিসকাউন্ট কুপন",
    titleEn: "Discount Coupons",
    descBn: "বন্ধ করলে কার্ট/চেকআউটে কুপন বক্স লুকাবে ও সার্ভারে কুপন যাচাই ব্লক করবে।",
    descEn:
      "Hides coupon inputs on cart/checkout and rejects coupon codes on server.",
  },
  {
    key: "progressBar",
    titleBn: "অফার ও ফ্রি ডেলিভারি প্রোগ্রেস বার",
    titleEn: "Offer & Free Delivery Progress Bar",
    descBn: "বন্ধ করলে প্রোডাক্ট, কার্ট ও চেকআউট থেকে প্রোগ্রেস বার লুকাবে।",
    descEn: "Hides progress bars on product detail, cart, and checkout.",
  },
  {
    key: "abandonedCart",
    titleBn: "অসম্পূর্ণ কার্ট সংগ্রহ",
    titleEn: "Abandoned Cart Capture",
    descBn: "বন্ধ করলে চেকআউট থেকে লিড সংগ্রহ ও অ্যাডমিন অসম্পূর্ণ কার্ট পেজ বন্ধ হবে।",
    descEn:
      "Disables lead capture on checkout and hides Admin Abandoned Carts.",
  },
  {
    key: "courierPanel",
    titleBn: "Steadfast কুরিয়ার ইন্টিগ্রেশন",
    titleEn: "Steadfast Courier Panel",
    descBn: "বন্ধ করলে কুরিয়ার বুকিং, ব্যালেন্স ও রিস্ক চেক লুকাবে ও ব্লক হবে।",
    descEn:
      "Disables courier booking, customer risk check, and admin Courier page.",
    warn: true,
  },
  {
    key: "manualOrders",
    titleBn: "ম্যানুয়াল অর্ডার তৈরি",
    titleEn: "Admin Manual Order Creation",
    descBn: "বন্ধ করলে অ্যাডমিন প্যানেল থেকে সরাসরি ম্যানুয়াল অর্ডার তৈরি বন্ধ থাকবে।",
    descEn: "Disables the New Order button and /admin/orders/manual API.",
  },
  {
    key: "reports",
    titleBn: "রিপোর্ট ও CSV এক্সপোর্ট",
    titleEn: "Reports & CSV Exports",
    descBn: "বন্ধ করলে অ্যাডমিন রিপোর্ট পেজ ও CSV ডাউনলোড বন্ধ হবে।",
    descEn: "Hides Admin Reports page and blocks CSV export endpoints.",
  },
  {
    key: "whatsappAlerts",
    titleBn: "WhatsApp অর্ডার অ্যালার্ট",
    titleEn: "WhatsApp Order Alerts",
    descBn: "বন্ধ করলে নতুন অর্ডারে WhatsApp বার্তা পাঠানো ও কার্ড বন্ধ থাকবে।",
    descEn: "Disables WhatsApp order alerts and hides the WhatsApp card.",
  },
  {
    key: "telegramAlerts",
    titleBn: "Telegram অ্যালার্ট ও দৈনিক সারাংশ",
    titleEn: "Telegram Alerts & Daily Summary",
    descBn: "বন্ধ করলে Telegram অর্ডার, কম স্টক ও দৈনিক সারসংক্ষেপ পাঠানো বন্ধ হবে।",
    descEn: "Disables Telegram alerts, low-stock notices, and daily summaries.",
  },
  {
    key: "metaTracking",
    titleBn: "Meta Pixel ও Conversions API",
    titleEn: "Meta Pixel & Conversions API",
    descBn: "বন্ধ করলে ব্রাউজার Pixel ও সার্ভার CAPI ট্র্যাকিং এবং Pixel পেজ বন্ধ হবে।",
    descEn: "Stops browser Pixel loading and server CAPI mirroring.",
  },
  {
    key: "notifyMe",
    titleBn: "স্টক রিমাইন্ডার (Notify Me)",
    titleEn: "Back-in-Stock Notify Me",
    descBn:
      "বন্ধ করলে কামিং সুন / মৌসুম শেষ পণ্যে 'আমাকে জানান' ফর্ম ও অ্যাডমিন অনুরোধ তালিকা লুকাবে ও API ব্লক থাকবে।",
    descEn:
      "Hides Notify Me forms on unavailable products and disables notify-request endpoints.",
  },
  {
    key: "recommendations",
    titleBn: "স্মার্ট সার্চ, সম্প্রতি দেখা ও একসাথে কেনা পণ্য",
    titleEn: "Search Suggestions, Recently Viewed & FBT",
    descBn:
      "বন্ধ করলে সার্চ অটোকমপ্লিট, সম্প্রতি দেখা পণ্য ও 'একসাথে বেশি কেনা হয়' সাজেশন লুকাবে এবং API ব্লক থাকবে।",
    descEn:
      "Hides search autocomplete, recently viewed, and frequently bought together recommendations.",
  },
  {
    key: "productQa",
    titleBn: "পণ্য প্রশ্ন ও উত্তর (Q&A)",
    titleEn: "Product Q&A",
    descBn:
      "বন্ধ করলে পণ্যের পাতায় প্রশ্ন করার ও উত্তর দেখার অংশ এবং অ্যাডমিন Q&A পেজ লুকাবে ও API ব্লক থাকবে।",
    descEn:
      "Hides the customer Q&A section on product pages and blocks Q&A APIs.",
  },
  {
    key: "bulkPricing",
    titleBn: "পাইকারি / বাল্ক মূল্য স্তর (Wholesale Tiers)",
    titleEn: "Wholesale / Bulk Price Tiers",
    descBn:
      "বন্ধ করলে পরিমাণ অনুযায়ী পাইকারি মূল্য স্তর, 'আরও যোগ করুন' সাজেশন এবং অ্যাডমিন বাল্ক মূল্য পেজ লুকাবে।",
    descEn:
      "Hides quantity-based wholesale price tiers, cart nudges, and blocks bulk pricing APIs.",
  },
  {
    key: "bundlesFlashSales",
    titleBn: "কম্বো বান্ডেল ও ফ্ল্যাশ সেল",
    titleEn: "Combo Bundles & Flash Sales",
    descBn:
      "বন্ধ করলে কম্বো বান্ডেল, লাইভ ফ্ল্যাশ সেল কাউন্টডাউন এবং অ্যাডমিন বান্ডেল/ফ্ল্যাশ সেল পেজ লুকাবে।",
    descEn:
      "Hides combo bundles, live flash sale countdowns, and blocks bundle/flash-sale APIs.",
  },
  {
    key: "giftOption",
    titleBn: "গিফট অর্ডার ও গিফট র‍্যাপিং",
    titleEn: "Gift Orders & Gift Wrapping",
    descBn:
      "বন্ধ করলে চেকআউট ও ম্যানুয়াল অর্ডারে গিফট হিসেবে পাঠানো, গিফট বার্তা, প্রাপকের ঠিকানা এবং মূল্য লুকানোর অপশন লুকাবে।",
    descEn:
      "Hides gift recipient details, gift messages, price-hidden invoices, and gift wrap fee options.",
  },
  {
    key: "deliverySlots",
    titleBn: "পছন্দের ডেলিভারি তারিখ ও টাইম স্লট",
    titleEn: "Preferred Delivery Date & Time Slots",
    descBn:
      "বন্ধ করলে চেকআউটে তারিখ ও টাইম স্লট বাছাই, অ্যাডমিন স্লট ব্যবস্থাপনা ও 'আগামীকালের ডেলিভারি' ফিল্টার লুকাবে।",
    descEn:
      "Hides checkout date/slot selection, slot capacity limits, blackout dates, and tomorrow filters.",
  },
  {
    key: "loyaltyReferral",
    titleBn: "লয়্যালটি পয়েন্ট ও রেফারেল প্রোগ্রাম",
    titleEn: "Loyalty Points & Referral Program",
    descBn:
      "বন্ধ করলে /loyalty পেজ, চেকআউটে পয়েন্ট রিডিম ও রেফারেল কোড এবং অ্যাডমিন লয়্যালটি ব্যবস্থাপনা লুকাবে।",
    descEn:
      "Hides customer loyalty portal, checkout point redemption & referral codes, and admin loyalty endpoints.",
  },
];

export const SA_COPY = {
  title: {
    bn: "সিস্টেম কন্ট্রোল — ব্র্যান্ড, থিম ও সাইট মোড",
    en: "System Control — Brand, Theme & Site Mode",
  },
  subtitle: {
    bn: "দোকানের পরিচয়, রঙ, ফিচার ফ্ল্যাগ, সাইট অন/অফ এবং নিরাপত্তা পরিচালনা করুন",
    en: "Manage brand identity, theme tokens, feature toggles, site mode, and security",
  },
  tabs: {
    brand: { bn: "ব্র্যান্ড ও যোগাযোগ", en: "Brand & Contact" },
    theme: { bn: "থিম ও প্রিভিউ", en: "Theme & Preview" },
    features: { bn: "ফিচার ও সাইট মোড", en: "Features & Site Mode" },
    pixel: { bn: "Facebook Pixel", en: "Facebook Pixel" },
    versions: {
      bn: "ভার্সন, রিবিল্ড ও নিরাপত্তা",
      en: "Versions, Rebuild & Security",
    },
  },
  saveDraft: { bn: "ড্রাফট সংরক্ষণ", en: "Save Draft" },
  previewDevice: { bn: "আমার ডিভাইসে প্রিভিউ", en: "Preview on My Device" },
  publish: { bn: "পাবলিশ করুন", en: "Publish" },
  resetDefaults: { bn: "ডিফল্টে রিসেট করুন", en: "Reset to Defaults" },
  rebuildSite: { bn: "স্ট্যাটিক সাইট রিবিল্ড করুন", en: "Rebuild Site Now" },
  contrastTitle: {
    bn: "WCAG AA কনট্রাস্ট পরীক্ষক (সর্বনিম্ন ৪.৫:১)",
    en: "WCAG AA Contrast Checker (Min 4.5:1)",
  },
  contrastFailed: {
    bn: "এক বা একাধিক রঙের কনট্রাস্ট ৪.৫:১-এর কম। পাবলিশ করতে রঙ সামঞ্জস্য করুন।",
    en: "One or more color pairs fail the 4.5:1 AA contrast requirement. Adjust colors before publishing.",
  },
  livePreviewTitle: {
    bn: "লাইভ ড্রাফট প্রিভিউ (বিচ্ছিন্ন)",
    en: "Live Isolated Draft Preview",
  },
  siteStatusTitle: {
    bn: "সাইট মোড (LIVE / SUSPENDED)",
    en: "Site Mode Switch (LIVE / SUSPENDED)",
  },
  siteStatusDesc: {
    bn: "SUSPENDED করলে গ্রাহক-মুখী সব পেজ ও API বন্ধ থাকবে; শপ অ্যাডমিন প্যানেল, অর্ডার পরিচালনা ও লগইন চালু থাকবে।",
    en: "SUSPENDED closes storefront pages and public APIs while keeping the shop admin panel, login, and health endpoints working.",
  },
  rebuildNote: {
    bn: "রঙ, লোগো, যোগাযোগ তথ্য এবং ফিচার টগল তাৎক্ষণিক/ক্যাশ শেষে কার্যকর হয়। স্ট্যাটিক পেজ টাইটেল ও OG প্রিভিউ আপডেট করতে রিবিল্ড চালান।",
    en: "Colors, logos, contacts, and feature flags apply at runtime. Trigger a rebuild to refresh static <title> and Open Graph metadata.",
  },
} as const;
