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
    color: "bg-amber-100 text-amber-800 border-amber-200",
  },
  CONFIRMED: {
    bn: "নিশ্চিত (Confirmed)",
    color: "bg-blue-100 text-blue-800 border-blue-200",
  },
  PROCESSING: {
    bn: "প্যাকেজিং চলছে (Processing)",
    color: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  SHIPPED: {
    bn: "পাঠানো হয়েছে (Shipped)",
    color: "bg-purple-100 text-purple-800 border-purple-200",
  },
  DELIVERED: {
    bn: "ডেলিভারি সম্পন্ন (Delivered)",
    color: "bg-[#EAF4E4] text-[#2D620B] border-[#2D620B]/20",
  },
  CANCELLED: {
    bn: "বাতিল (Cancelled)",
    color: "bg-[#FDECEE] text-[#BB020E] border-[#BB020E]/20",
  },
  RETURNED: {
    bn: "রিটার্নড (Returned)",
    color: "bg-stone-100 text-stone-800 border-stone-200",
  },
};

export const PAYMENT_STATUS_LABELS: Record<
  PaymentStatus,
  { bn: string; color: string }
> = {
  UNPAID: {
    bn: "অপরিশোধিত (COD)",
    color: "bg-stone-100 text-stone-700 border-stone-200",
  },
  PENDING_VERIFICATION: {
    bn: "ভেরিফিকেশনের অপেক্ষায়",
    color: "bg-amber-100 text-amber-800 border-amber-200",
  },
  PAID: {
    bn: "পরিশোধিত (Paid)",
    color: "bg-[#EAF4E4] text-[#2D620B] border-[#2D620B]/20",
  },
  FAILED: {
    bn: "ব্যর্থ (Failed)",
    color: "bg-[#FDECEE] text-[#BB020E] border-[#BB020E]/20",
  },
  REFUNDED: {
    bn: "রিফান্ডকৃত",
    color: "bg-blue-100 text-blue-800 border-blue-200",
  },
};
