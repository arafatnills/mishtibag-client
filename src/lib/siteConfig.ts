export type BrandRadius = "sm" | "md" | "lg" | "xl";
export type BrandButtonStyle = "solid" | "outline" | "soft";
export type BrandHeaderStyle = "white" | "tinted";

export interface SiteThemeInput {
  primary: string;
  primaryHover?: string;
  accent: string;
  background: string;
  surface: string;
  border: string;
  textColor: string;
  mutedText: string;
  danger: string;
  success: string;
}

export interface SiteDerivedTheme {
  primaryHover: string;
  primaryMid: string;
  secondary: string;
  mintAccent: string;
  headerTint: string;
  accentTint: string;
  dangerTint: string;
  dangerBorder: string;
  textDisabled: string;
  ring: string;
}

export interface SiteFeatures {
  preOrder: boolean;
  heroBanners: boolean;
  coupons: boolean;
  offers: boolean;
  progressBar: boolean;
  abandonedCart: boolean;
  courierPanel: boolean;
  whatsappAlerts: boolean;
  telegramAlerts: boolean;
  metaTracking: boolean;
  reports: boolean;
  manualOrders: boolean;
  notifyMe: boolean;
  recommendations: boolean;
  productQa: boolean;
  bulkPricing: boolean;
  bundlesFlashSales: boolean;
  giftOption: boolean;
  deliverySlots: boolean;
  loyaltyReferral: boolean;
}

export type FeatureFlagKey = keyof SiteFeatures;

export interface SiteConfig {
  version: number;
  siteEnabled: boolean;
  suspendedTitle?: string;
  suspendedTitleEn?: string;
  suspendedMessage?: string;
  suspendedMessageEn?: string;
  suspendedUpdatedAt?: string | null;
  shopName: string;
  shopNameEn: string;
  tagline: string;
  taglineEn: string;
  logoUrl: string;
  logoAlt: string;
  logoAltEn: string;
  faviconUrl: string;
  ogImageUrl: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  addressEn: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  theme: SiteThemeInput;
  derivedTheme: SiteDerivedTheme;
  radius: BrandRadius;
  buttonStyle: BrandButtonStyle;
  headerStyle: BrandHeaderStyle;
  features: SiteFeatures;
  publishedAt?: string;
}

export interface SiteStatus {
  mode: "LIVE" | "SUSPENDED";
  suspended: boolean;
  title: string;
  titleEn: string;
  message: string;
  messageEn: string;
  contactPhone: string;
  contactWhatsapp: string;
  shopName: string;
  shopNameEn: string;
  updatedAt?: string;
}

export const SITE_CONFIG_STORAGE_KEY = "mishtibag_site_config_v1";
export const SITE_STATUS_STORAGE_KEY = "mishtibag_site_status_v1";
export const SITE_STATUS_TTL_MS = 5 * 60 * 1000;
export const BRAND_PREVIEW_SESSION_KEY = "mishtibag_brand_preview_v1";

export const DEFAULT_SITE_STATUS: SiteStatus = {
  mode: "LIVE",
  suspended: false,
  title: "সাইটটি সাময়িকভাবে বন্ধ আছে",
  titleEn: "Store Temporarily Unavailable",
  message:
    "রক্ষণাবেক্ষণের কাজের জন্য আমাদের স্টোরফ্রন্ট সাময়িকভাবে বন্ধ রাখা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
  messageEn:
    "Our storefront is temporarily offline for maintenance. Please check back shortly.",
  contactPhone: "01700000000",
  contactWhatsapp: "8801700000000",
  shopName: "মিষ্টিবাগ",
  shopNameEn: "Mishtibag",
};

export const RADIUS_CSS_MAP: Record<BrandRadius, string> = {
  sm: "0.5rem",
  md: "0.625rem",
  lg: "0.75rem",
  xl: "1rem",
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  version: 1,
  siteEnabled: true,
  shopName: "মিষ্টিবাগ",
  shopNameEn: "Mishtibag",
  tagline: "প্রকৃতির আসল স্বাদ, সরাসরি আপনার ঘরে",
  taglineEn: "Pure Goodness, Naturally Yours",
  logoUrl: "/logo.png",
  logoAlt: "মিষ্টিবাগ লোগো",
  logoAltEn: "Mishtibag Logo",
  faviconUrl: "/logo.png",
  ogImageUrl: "/logo.png",
  phone: "01700000000",
  whatsappNumber: "8801700000000",
  email: "hello@mishtibag.com",
  address: "রাজশাহী ও ঢাকা, বাংলাদেশ",
  addressEn: "Rajshahi & Dhaka, Bangladesh",
  facebookUrl: "https://www.facebook.com/mishtibag",
  instagramUrl: "",
  youtubeUrl: "",
  tiktokUrl: "",
  theme: {
    primary: "#0A7D35",
    primaryHover: "#076A2C",
    accent: "#F2A516",
    background: "#FFFFFF",
    surface: "#F7FDF6",
    border: "#E4ECE3",
    textColor: "#1B2B1F",
    mutedText: "#5F6B62",
    danger: "#BB020E",
    success: "#0A7D35",
  },
  derivedTheme: {
    primaryHover: "#076A2C",
    primaryMid: "#2B9044",
    secondary: "#E9F7E6",
    mintAccent: "#CBF9CC",
    headerTint: "#D8EFD1",
    accentTint: "#FEF7E6",
    dangerTint: "#FDECEE",
    dangerBorder: "#F6C9CD",
    textDisabled: "#98A39A",
    ring: "#0A7D35",
  },
  radius: "lg",
  buttonStyle: "solid",
  headerStyle: "white",
  features: {
    preOrder: true,
    heroBanners: true,
    coupons: true,
    offers: true,
    progressBar: true,
    abandonedCart: true,
    courierPanel: true,
    whatsappAlerts: true,
    telegramAlerts: true,
    metaTracking: true,
    reports: true,
    manualOrders: true,
    notifyMe: false,
    recommendations: false,
    productQa: false,
    bulkPricing: false,
    bundlesFlashSales: false,
    giftOption: false,
    deliverySlots: false,
    loyaltyReferral: false,
  },
};

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex.trim());
}

function normalizeHex(hex: string): string {
  return hex.trim().toUpperCase();
}

function hexToRgb(hex: string) {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, "0").toUpperCase())
    .join("")}`;
}

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: (h / 6) * 360, s: s * 100, l: l * 100 };
}

function hslToHex(h: number, s: number, l: number): string {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return rgbToHex(v, v, v);
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return rgbToHex(
    hue2rgb(p, q, hn + 1 / 3) * 255,
    hue2rgb(p, q, hn) * 255,
    hue2rgb(p, q, hn - 1 / 3) * 255,
  );
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratioB));
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t,
  );
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const lin = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  if (!isValidHexColor(fgHex) || !isValidHexColor(bgHex)) return 1;
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const raw = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return Math.round(raw * 100) / 100;
}

export function deriveThemeClient(theme: SiteThemeInput): SiteDerivedTheme {
  const primary = isValidHexColor(theme.primary)
    ? normalizeHex(theme.primary)
    : DEFAULT_SITE_CONFIG.theme.primary;
  const accent = isValidHexColor(theme.accent)
    ? normalizeHex(theme.accent)
    : DEFAULT_SITE_CONFIG.theme.accent;
  const danger = isValidHexColor(theme.danger)
    ? normalizeHex(theme.danger)
    : DEFAULT_SITE_CONFIG.theme.danger;
  const background = isValidHexColor(theme.background)
    ? normalizeHex(theme.background)
    : DEFAULT_SITE_CONFIG.theme.background;
  const mutedText = isValidHexColor(theme.mutedText)
    ? normalizeHex(theme.mutedText)
    : DEFAULT_SITE_CONFIG.theme.mutedText;

  const { r, g, b } = hexToRgb(primary);
  const hsl = rgbToHsl(r, g, b);
  const isDefaultPrimary = primary === DEFAULT_SITE_CONFIG.theme.primary;
  const isDefaultAccent = accent === DEFAULT_SITE_CONFIG.theme.accent;
  const isDefaultDanger = danger === DEFAULT_SITE_CONFIG.theme.danger;

  const primaryHover =
    theme.primaryHover && isValidHexColor(theme.primaryHover)
      ? normalizeHex(theme.primaryHover)
      : isDefaultPrimary
        ? "#076A2C"
        : hslToHex(hsl.h, Math.min(95, hsl.s + 3), Math.max(10, hsl.l - 5.5));

  return {
    primaryHover,
    primaryMid: isDefaultPrimary
      ? "#2B9044"
      : hslToHex(hsl.h, Math.max(30, hsl.s - 10), Math.min(55, hsl.l + 11)),
    secondary: isDefaultPrimary ? "#E9F7E6" : mixHex(background, primary, 0.09),
    mintAccent: isDefaultPrimary
      ? "#CBF9CC"
      : mixHex(background, primary, 0.22),
    headerTint: isDefaultPrimary
      ? "#D8EFD1"
      : mixHex(background, primary, 0.14),
    accentTint: isDefaultAccent ? "#FEF7E6" : mixHex(background, accent, 0.11),
    dangerTint: isDefaultDanger ? "#FDECEE" : mixHex(background, danger, 0.08),
    dangerBorder: isDefaultDanger
      ? "#F6C9CD"
      : mixHex(background, danger, 0.25),
    textDisabled:
      mutedText === DEFAULT_SITE_CONFIG.theme.mutedText
        ? "#98A39A"
        : mixHex(mutedText, background, 0.45),
    ring: primary,
  };
}

export function buildCssVarsMap(config: SiteConfig): Record<string, string> {
  const t = config.theme;
  const d = config.derivedTheme || deriveThemeClient(t);
  return {
    "--background": t.background,
    "--foreground": t.textColor,
    "--card": t.background,
    "--card-foreground": t.textColor,
    "--popover": t.background,
    "--popover-foreground": t.textColor,
    "--primary": t.primary,
    "--primary-foreground": "#FFFFFF",
    "--secondary": d.secondary,
    "--secondary-foreground": t.textColor,
    "--muted": t.surface,
    "--muted-foreground": t.mutedText,
    "--accent": d.secondary,
    "--accent-foreground": t.primary,
    "--destructive": t.danger,
    "--destructive-foreground": "#FFFFFF",
    "--border": t.border,
    "--input": t.border,
    "--ring": d.ring || t.primary,
    "--chart-1": t.primary,
    "--chart-2": d.primaryMid,
    "--chart-3": t.accent,
    "--chart-4": d.mintAccent,
    "--chart-5": t.mutedText,
    "--sidebar": t.surface,
    "--sidebar-foreground": t.textColor,
    "--sidebar-primary": t.primary,
    "--sidebar-primary-foreground": "#FFFFFF",
    "--sidebar-accent": d.secondary,
    "--sidebar-accent-foreground": t.primary,
    "--sidebar-border": t.border,
    "--sidebar-ring": d.ring || t.primary,
    "--radius": RADIUS_CSS_MAP[config.radius] || "0.75rem",
    "--brand-green": t.primary,
    "--brand-green-dark": d.primaryHover,
    "--brand-green-mid": d.primaryMid,
    "--brand-green-tint": t.surface,
    "--brand-mint": d.secondary,
    "--brand-mint-accent": d.mintAccent,
    "--brand-header-tint": d.headerTint,
    "--brand-red": t.danger,
    "--brand-red-dark": d.primaryHover,
    "--brand-red-tint": d.dangerTint,
    "--brand-red-border": d.dangerBorder,
    "--brand-honey": t.accent,
    "--brand-honey-tint": d.accentTint,
    "--text-disabled": d.textDisabled,
  };
}

export function applyThemeToDocument(config: SiteConfig) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const vars = buildCssVarsMap(config);
  for (const [k, v] of Object.entries(vars)) {
    if (isValidHexColor(v) || k === "--radius") {
      root.style.setProperty(k, v);
    }
  }
  root.dataset.buttonStyle = config.buttonStyle || "solid";
  root.dataset.headerStyle = config.headerStyle || "white";

  if (config.faviconUrl) {
    const links = document.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"], link[rel="apple-touch-icon"]',
    );
    for (const link of links) {
      if (link.getAttribute("href") !== config.faviconUrl) {
        link.setAttribute("href", config.faviconUrl);
      }
    }
  }
}

export const PREPAINT_THEME_SCRIPT = `(function(){try{var p=sessionStorage.getItem("${BRAND_PREVIEW_SESSION_KEY}");var raw=p||localStorage.getItem("${SITE_CONFIG_STORAGE_KEY}");if(raw){var c=JSON.parse(raw);if(c&&c.theme){var t=c.theme,d=c.derivedTheme||{};var hex=/^#[0-9A-Fa-f]{6}$/;var r=document.documentElement;var map={"--background":t.background,"--foreground":t.textColor,"--card":t.background,"--card-foreground":t.textColor,"--popover":t.background,"--popover-foreground":t.textColor,"--primary":t.primary,"--secondary":d.secondary,"--secondary-foreground":t.textColor,"--muted":t.surface,"--muted-foreground":t.mutedText,"--accent":d.secondary,"--accent-foreground":t.primary,"--destructive":t.danger,"--border":t.border,"--input":t.border,"--ring":d.ring||t.primary,"--chart-1":t.primary,"--chart-2":d.primaryMid,"--chart-3":t.accent,"--chart-4":d.mintAccent,"--chart-5":t.mutedText,"--sidebar":t.surface,"--sidebar-foreground":t.textColor,"--sidebar-primary":t.primary,"--sidebar-accent":d.secondary,"--sidebar-accent-foreground":t.primary,"--sidebar-border":t.border,"--sidebar-ring":d.ring||t.primary,"--brand-green":t.primary,"--brand-green-dark":d.primaryHover,"--brand-green-mid":d.primaryMid,"--brand-green-tint":t.surface,"--brand-mint":d.secondary,"--brand-mint-accent":d.mintAccent,"--brand-header-tint":d.headerTint,"--brand-red":t.danger,"--brand-red-tint":d.dangerTint,"--brand-red-border":d.dangerBorder,"--brand-honey":t.accent,"--brand-honey-tint":d.accentTint,"--text-disabled":d.textDisabled};for(var k in map){if(map[k]&&hex.test(map[k]))r.style.setProperty(k,map[k]);}var rm={sm:"0.5rem",md:"0.625rem",lg:"0.75rem",xl:"1rem"};if(c.radius&&rm[c.radius])r.style.setProperty("--radius",rm[c.radius]);if(c.buttonStyle)r.dataset.buttonStyle=c.buttonStyle;if(c.headerStyle)r.dataset.headerStyle=c.headerStyle;}}var sRaw=localStorage.getItem("${SITE_STATUS_STORAGE_KEY}");if(sRaw){var st=JSON.parse(sRaw);if(st&&typeof st.cachedAt==="number"&&(Date.now()-st.cachedAt)<${SITE_STATUS_TTL_MS}){document.documentElement.dataset.siteStatus=st.suspended?"suspended":"live";}else{localStorage.removeItem("${SITE_STATUS_STORAGE_KEY}");document.documentElement.dataset.siteStatus="live";}}}catch(e){}})();`;
