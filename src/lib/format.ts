import type { Offer, OrderStatus, PaymentStatus, UnitType } from "@/types";

const BANGLA_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

export function formatBDT(amount: number, bangla = true): string {
  const formatted = new Intl.NumberFormat("en-IN").format(Math.round(amount));
  return `৳${bangla ? toBanglaDigits(formatted) : formatted}`;
}

export function formatUnitLabel(unitType: UnitType, unitValue = 1): string {
  const map: Record<UnitType, string> = {
    KG: "কেজি",
    GRAM: "গ্রাম",
    PIECE: "পিস",
    LITER: "লিটার",
  };
  const label = map[unitType] || unitType;
  if (unitValue === 1) return label;
  return `${toBanglaDigits(unitValue)} ${label}`;
}

export function isOfferActiveNow(offer: Offer): boolean {
  if (!offer.isActive) return false;
  const now = Date.now();
  if (offer.startsAt && new Date(offer.startsAt).getTime() > now) return false;
  if (offer.endsAt && new Date(offer.endsAt).getTime() < now) return false;
  return true;
}

export function calculateCartLineOffer(
  offers: Offer[] | undefined,
  variantId: string | null | undefined,
  quantity: number,
) {
  if (!offers || offers.length === 0) {
    return {
      freeQuantity: 0,
      activeOffer: null as Offer | null,
      matchedOffer: null as Offer | null,
    };
  }

  const active = offers.filter(isOfferActiveNow);
  const matched =
    active.find((o) => variantId && o.variantId === variantId) ??
    active.find((o) => !o.variantId) ??
    null;

  if (!matched || matched.buyQuantity <= 0 || quantity < matched.buyQuantity) {
    return {
      freeQuantity: 0,
      activeOffer: null,
      matchedOffer: matched,
    };
  }

  const bundles = Math.floor(quantity / matched.buyQuantity);
  return {
    freeQuantity: bundles * matched.freeQuantity,
    activeOffer: matched,
    matchedOffer: matched,
  };
}

export const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { bn: string; color: string }
> = {
  PENDING: {
    bn: "অপেক্ষমাণ (Pending)",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  },
  CONFIRMED: {
    bn: "নিশ্চিত (Confirmed)",
    color: "bg-brand-green-tint text-primary border-border",
  },
  PROCESSING: {
    bn: "প্যাকেজিং চলছে (Processing)",
    color: "bg-brand-mint/70 text-primary border-primary/20",
  },
  SHIPPED: {
    bn: "পাঠানো হয়েছে (Shipped)",
    color: "bg-brand-mint text-primary border-primary/30",
  },
  DELIVERED: {
    bn: "ডেলিভারি সম্পন্ন (Delivered)",
    color: "bg-brand-mint-accent/70 text-primary border-primary/25",
  },
  CANCELLED: {
    bn: "বাতিল (Cancelled)",
    color: "bg-brand-red-tint text-destructive border-brand-red-border",
  },
  RETURNED: {
    bn: "রিটার্নড (Returned)",
    color: "bg-white text-muted-foreground border-border",
  },
};

export const PAYMENT_STATUS_LABELS: Record<
  PaymentStatus,
  { bn: string; color: string }
> = {
  UNPAID: {
    bn: "অপরিশোধিত (COD)",
    color: "bg-white text-muted-foreground border-border",
  },
  PENDING_VERIFICATION: {
    bn: "ভেরিফিকেশনের অপেক্ষায়",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  },
  PAID: {
    bn: "পরিশোধিত (Paid)",
    color: "bg-brand-mint-accent/70 text-primary border-primary/25",
  },
  FAILED: {
    bn: "ব্যর্থ (Failed)",
    color: "bg-brand-red-tint text-destructive border-brand-red-border",
  },
  REFUNDED: {
    bn: "রিফান্ডকৃত",
    color: "bg-brand-green-tint text-muted-foreground border-border",
  },
};
