import { isOfferActiveNow } from "@/lib/format";
import type { Offer, UnitType } from "@/types";

export interface OfferProgressResult {
  offer: Offer;
  buyQuantity: number;
  freeQuantity: number;
  paidQuantity: number;
  freeEarned: number;
  nextFreeAmount: number;
  remainingToNext: number;
  progressFraction: number;
  justEarned: boolean;
  canAddMore: boolean;
  insufficientStock: boolean;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function getOfferUnitLabel(
  unitType: UnitType | undefined,
  variantName: string | null | undefined,
  lang: "bn" | "en",
): string {
  if (variantName) {
    return lang === "en" ? "pcs" : "টি";
  }
  const mapBn: Record<UnitType, string> = {
    KG: "কেজি",
    GRAM: "গ্রাম",
    PIECE: "টি",
    LITER: "লিটার",
  };
  const mapEn: Record<UnitType, string> = {
    KG: "kg",
    GRAM: "g",
    PIECE: "pcs",
    LITER: "L",
  };
  if (!unitType) return lang === "en" ? "kg" : "কেজি";
  return (lang === "en" ? mapEn[unitType] : mapBn[unitType]) || unitType;
}

/**
 * Pure offer progress helper matching the server's `calculateLineOffer` rules.
 * Evaluates variant-specific active offers first, then product-wide offers.
 */
export function calculateOfferProgress(params: {
  offers: Offer[] | undefined;
  variantId?: string | null;
  paidQuantity: number;
  stock?: number;
  nowMs?: number;
}): OfferProgressResult | null {
  const { offers, variantId, paidQuantity, stock, nowMs = Date.now() } = params;
  if (!offers || offers.length === 0) return null;

  const isActive = (offer: Offer) => {
    if (!offer.isActive) return false;
    if (offer.startsAt && new Date(offer.startsAt).getTime() > nowMs) {
      return false;
    }
    if (offer.endsAt && new Date(offer.endsAt).getTime() < nowMs) {
      return false;
    }
    return true;
  };

  const active =
    nowMs === undefined
      ? offers.filter(isOfferActiveNow)
      : offers.filter(isActive);

  const matched =
    active.find((o) => variantId && o.variantId === variantId) ??
    active.find((o) => !o.variantId) ??
    null;

  if (!matched || matched.buyQuantity <= 0 || matched.freeQuantity <= 0) {
    return null;
  }

  const buyQuantity = matched.buyQuantity;
  const freeQuantity = matched.freeQuantity;
  const safeQty = Math.max(0, Number.isFinite(paidQuantity) ? paidQuantity : 0);

  const bundles = Math.floor((safeQty + 1e-9) / buyQuantity);
  const freeEarned = bundles * freeQuantity;

  const rawRemainder = round2(safeQty - bundles * buyQuantity);
  const remainder = rawRemainder <= 0.001 ? 0 : rawRemainder;

  const remainingToNext =
    safeQty > 0 && remainder === 0
      ? buyQuantity
      : Math.max(0.01, round2(buyQuantity - remainder));

  const justEarned = freeEarned > 0;
  const progressFraction =
    justEarned && remainder === 0
      ? 1
      : Math.min(1, Math.max(0, remainder / buyQuantity));

  const targetPaidQty = round2(safeQty + remainingToNext);
  const targetBundles = Math.floor((targetPaidQty + 1e-9) / buyQuantity);
  const targetFreeQty = targetBundles * freeQuantity;
  const totalUnitsNeededAtTarget = targetPaidQty + targetFreeQty;

  const hasFiniteStock = typeof stock === "number" && Number.isFinite(stock);
  const outOfStock = hasFiniteStock && stock <= 0;
  const insufficientStock =
    hasFiniteStock && (outOfStock || stock < totalUnitsNeededAtTarget);

  return {
    offer: matched,
    buyQuantity,
    freeQuantity,
    paidQuantity: safeQty,
    freeEarned,
    nextFreeAmount: freeQuantity,
    remainingToNext,
    progressFraction,
    justEarned,
    canAddMore: !insufficientStock,
    insufficientStock,
  };
}
