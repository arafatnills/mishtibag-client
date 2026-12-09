import type { TranslationKey } from "@/lib/i18n/bn";

export interface NavLinkItem {
  labelKey: TranslationKey;
  href: string;
}

export const primaryNavLinks: NavLinkItem[] = [
  { labelKey: "nav.home", href: "/" },
  { labelKey: "nav.offers", href: "/offers" },
  { labelKey: "nav.trackOrder", href: "/track-order" },
];

export const fallbackCategoryLinks: NavLinkItem[] = [
  { labelKey: "nav.mango", href: "/categories/mango" },
  { labelKey: "nav.gur", href: "/categories/khejur-gur" },
  { labelKey: "nav.honey", href: "/categories/modhu" },
];

export const moreNavLinks: NavLinkItem[] = [
  { labelKey: "nav.about", href: "/about" },
  { labelKey: "nav.contact", href: "/contact" },
  { labelKey: "nav.deliveryPolicy", href: "/delivery-policy" },
  { labelKey: "nav.returnPolicy", href: "/return-policy" },
  { labelKey: "nav.terms", href: "/terms" },
  { labelKey: "nav.privacy", href: "/privacy" },
];

export const navLinks = [...primaryNavLinks, ...moreNavLinks];
