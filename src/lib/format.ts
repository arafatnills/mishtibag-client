import type {
  Offer,
  OrderSource,
  OrderStatus,
  PaymentStatus,
  UnitType,
} from "@/types";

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

export const ORDER_SOURCE_LABELS: Record<
  OrderSource,
  { bn: string; en: string; color: string }
> = {
  WEBSITE: {
    bn: "ওয়েবসাইট",
    en: "Website",
    color: "bg-white text-muted-foreground border-border",
  },
  FACEBOOK: {
    bn: "Facebook",
    en: "Facebook",
    color: "bg-brand-green-tint text-primary border-primary/25",
  },
  WHATSAPP: {
    bn: "WhatsApp",
    en: "WhatsApp",
    color: "bg-brand-mint text-primary border-primary/25",
  },
  PHONE: {
    bn: "ফোন কল",
    en: "Phone Call",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  },
  OTHER: {
    bn: "অন্যান্য",
    en: "Other",
    color: "bg-muted text-foreground border-border",
  },
};

export const COURIER_STATUS_META: Record<
  string,
  { bn: string; en: string; color: string; attention?: boolean }
> = {
  pending: {
    bn: "বুক করা হয়েছে — Steadfast অনুমোদন/পিকআপের অপেক্ষায়",
    en: "Booked, waiting for Steadfast approval/pickup",
    color: "bg-brand-green-tint text-primary border-border",
  },
  in_review: {
    bn: "বুক করা হয়েছে — Steadfast অনুমোদন/পিকআপের অপেক্ষায়",
    en: "Booked, waiting for Steadfast approval/pickup",
    color: "bg-brand-green-tint text-primary border-border",
  },
  hold: {
    bn: "হোল্ড অবস্থায়",
    en: "On hold",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
    attention: true,
  },
  delivered_approval_pending: {
    bn: "অপেক্ষমাণ নিশ্চিতকরণ",
    en: "Awaiting confirmation",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  },
  partial_delivered_approval_pending: {
    bn: "অপেক্ষমাণ নিশ্চিতকরণ",
    en: "Awaiting confirmation",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  },
  cancelled_approval_pending: {
    bn: "অপেক্ষমাণ নিশ্চিতকরণ",
    en: "Awaiting confirmation",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  },
  unknown_approval_pending: {
    bn: "অপেক্ষমাণ নিশ্চিতকরণ",
    en: "Awaiting confirmation",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  },
  delivered: {
    bn: "ডেলিভারি সম্পন্ন",
    en: "Delivered",
    color: "bg-brand-mint-accent/70 text-primary border-primary/25",
  },
  partial_delivered: {
    bn: "আংশিক ডেলিভারি",
    en: "Partial delivery",
    color: "bg-brand-honey-tint text-foreground border-brand-honey/50",
    attention: true,
  },
  cancelled: {
    bn: "রিটার্ন / বাতিল",
    en: "Cancelled / Return",
    color: "bg-brand-red-tint text-destructive border-brand-red-border",
  },
  exceptional: {
    bn: "সমস্যা (Exceptional)",
    en: "Exceptional",
    color: "bg-brand-red-tint text-destructive border-brand-red-border",
    attention: true,
  },
  unknown: {
    bn: "অজানা স্ট্যাটাস",
    en: "Unknown status",
    color: "bg-muted text-muted-foreground border-border",
  },
};

export function isKnownCourierStatusKey(status?: string | null): boolean {
  const key = (status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (!key || key === "unknown") return false;
  return (
    Boolean(COURIER_STATUS_META[key]) ||
    key.startsWith("partial_delivered_return_") ||
    key.startsWith("cancelled_return_")
  );
}

export function getCourierStatusInfo(status?: string | null) {
  const key = (status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (COURIER_STATUS_META[key]) {
    return COURIER_STATUS_META[key];
  }
  if (key.startsWith("partial_delivered_return_")) {
    return {
      bn: "আংশিক রিটার্ন প্রক্রিয়াধীন",
      en: "Partial return in progress",
      color: "bg-brand-honey-tint text-foreground border-brand-honey/40",
      attention: true,
    };
  }
  if (key.startsWith("cancelled_return_")) {
    return {
      bn:
        key === "cancelled_return_received"
          ? "রিটার্ন রিসিভ হয়েছে"
          : "রিটার্ন প্রক্রিয়াধীন",
      en:
        key === "cancelled_return_received"
          ? "Return received"
          : "Return in progress",
      color: "bg-brand-red-tint text-destructive border-brand-red-border",
    };
  }
  return {
    bn: key || "অজানা স্ট্যাটাস",
    en: key || "Unknown status",
    color: "bg-muted text-muted-foreground border-border",
  };
}

export interface ClientTierInput {
  variantId?: string | null;
  minQty: number;
  unitPrice: number;
  labelBn?: string | null;
  labelEn?: string | null;
  isActive: boolean;
}

export interface ClientResolvedTier {
  baseUnitPrice: number;
  unitPrice: number;
  appliedTierMinQty: number | null;
  appliedTierLabel: string | null;
  nextTier: {
    minQty: number;
    unitPrice: number;
    qtyNeeded: number;
    labelBn: string | null;
    labelEn: string | null;
  } | null;
}

export function resolveClientTierPrice(params: {
  baseUnitPrice: number;
  variantId?: string | null;
  quantity: number;
  priceTiers?: ClientTierInput[] | null;
  enabled: boolean;
}): ClientResolvedTier {
  const { baseUnitPrice, variantId, quantity, priceTiers, enabled } = params;
  if (!enabled || !priceTiers || priceTiers.length === 0 || quantity < 1) {
    return {
      baseUnitPrice,
      unitPrice: baseUnitPrice,
      appliedTierMinQty: null,
      appliedTierLabel: null,
      nextTier: null,
    };
  }

  const normalizedVariantId = variantId ?? null;
  const matching = priceTiers
    .filter(
      (t) =>
        t.isActive &&
        (normalizedVariantId
          ? t.variantId === normalizedVariantId
          : !t.variantId),
    )
    .sort((a, b) => a.minQty - b.minQty);

  let best: ClientTierInput | null = null;
  for (const tier of matching) {
    if (tier.minQty <= quantity) {
      best = tier;
    }
  }

  let effectiveUnitPrice = baseUnitPrice;
  let appliedTierMinQty: number | null = null;
  let appliedTierLabel: string | null = null;

  if (best && best.unitPrice < baseUnitPrice) {
    effectiveUnitPrice = best.unitPrice;
    appliedTierMinQty = best.minQty;
    appliedTierLabel =
      best.labelBn?.trim() || best.labelEn?.trim() || `${best.minQty}+ পাইকারি`;
  }

  let nextTier: ClientResolvedTier["nextTier"] = null;
  for (const tier of matching) {
    if (tier.minQty > quantity && tier.unitPrice < effectiveUnitPrice) {
      nextTier = {
        minQty: tier.minQty,
        unitPrice: tier.unitPrice,
        qtyNeeded: tier.minQty - quantity,
        labelBn: tier.labelBn ?? null,
        labelEn: tier.labelEn ?? null,
      };
      break;
    }
  }

  return {
    baseUnitPrice,
    unitPrice: effectiveUnitPrice,
    appliedTierMinQty,
    appliedTierLabel,
    nextTier,
  };
}
