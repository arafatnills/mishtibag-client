"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { canOrderProduct, getEffectiveAvailability } from "@/lib/availability";
import {
  type ClientResolvedTier,
  calculateCartLineOffer,
  resolveClientTierPrice,
} from "@/lib/format";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type {
  AvailabilityStatus,
  FlashSaleSummary,
  Offer,
  Product,
  ProductPriceTier,
  ProductVariant,
  PublicBundle,
  UnitType,
} from "@/types";

export interface CartItem {
  key: string; // `${productId}:${variantId || 'base'}` or `bundle:${bundleId}`
  productId: string;
  bundleId?: string | null;
  slug: string;
  nameBn: string;
  nameEn: string;
  imageUrl: string;
  variantId: string | null;
  variantName: string | null;
  baseUnitPrice?: number;
  unitPrice: number;
  unitLabel: string;
  unitType?: UnitType;
  quantity: number;
  stock: number;
  offers: Offer[];
  priceTiers?: ProductPriceTier[];
  flashSale?: FlashSaleSummary | null;
  availabilityStatus?: AvailabilityStatus;
  expectedDeliveryFrom?: string | null;
  expectedDeliveryTo?: string | null;
}

export interface MixedCartConflict {
  product: Product;
  variant: ProductVariant | null;
  quantity: number;
  targetStatus: "PRE_ORDER" | "AVAILABLE";
  onReplaced?: () => void;
}

export interface AddItemOptions {
  onReplaced?: () => void;
}

export function isPreOrderCartItem(item: Pick<CartItem, "availabilityStatus">) {
  return (item.availabilityStatus ?? "AVAILABLE") === "PRE_ORDER";
}

export function analyzeCartAvailability(items: CartItem[]) {
  const hasPreOrder = items.some((i) => isPreOrderCartItem(i));
  const hasRegular = items.some(
    (i) => (i.availabilityStatus ?? "AVAILABLE") === "AVAILABLE",
  );
  const hasUnavailable = items.some(
    (i) =>
      i.availabilityStatus === "COMING_SOON" ||
      i.availabilityStatus === "OUT_OF_SEASON",
  );
  const isMixed = hasPreOrder && hasRegular;
  const isPreOrderCart = hasPreOrder && !hasRegular && !hasUnavailable;

  let expectedDeliveryFrom: string | null = null;
  let expectedDeliveryTo: string | null = null;
  if (isPreOrderCart) {
    const withWindow = items.find(
      (i) => i.expectedDeliveryFrom || i.expectedDeliveryTo,
    );
    expectedDeliveryFrom = withWindow?.expectedDeliveryFrom ?? null;
    expectedDeliveryTo = withWindow?.expectedDeliveryTo ?? null;
  }

  return {
    hasPreOrder,
    hasRegular,
    hasUnavailable,
    isMixed,
    isPreOrderCart,
    expectedDeliveryFrom,
    expectedDeliveryTo,
  };
}

function buildCartItem(
  product: Product,
  variant: ProductVariant | null,
  quantity: number,
  effectiveStatus: AvailabilityStatus,
): CartItem {
  const variantId = variant?.id ?? null;
  const key = `${product.id}:${variantId ?? "base"}`;
  const unitPrice = variant
    ? (variant.salePrice ?? variant.price)
    : (product.salePrice ?? product.basePrice);
  const isPreOrder = effectiveStatus === "PRE_ORDER";
  const stock = isPreOrder
    ? 99
    : Math.max(0, variant ? variant.stock : product.stock);

  return {
    key,
    productId: product.id,
    slug: product.slug,
    nameBn: product.nameBn,
    nameEn: product.nameEn,
    imageUrl: product.images[0]?.url || "/logo.png",
    variantId,
    variantName: variant?.nameBn ?? null,
    baseUnitPrice: unitPrice,
    unitPrice,
    unitLabel: variant?.nameBn || product.unitType,
    unitType: product.unitType,
    quantity: isPreOrder
      ? Math.min(99, Math.max(1, quantity))
      : Math.min(stock, Math.max(1, quantity)),
    stock,
    offers: product.offers || [],
    priceTiers: product.priceTiers || [],
    flashSale: variant
      ? (variant.flashSale ?? null)
      : (product.flashSale ?? null),
    availabilityStatus: effectiveStatus,
    expectedDeliveryFrom: product.expectedDeliveryFrom ?? null,
    expectedDeliveryTo: product.expectedDeliveryTo ?? null,
  };
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  couponCode: string;
  mixedCartConflict: MixedCartConflict | null;
  setOpen: (open: boolean) => void;
  setCouponCode: (code: string) => void;
  addItem: (
    product: Product,
    variant: ProductVariant | null,
    quantity?: number,
  ) => void;
  addItemSafely: (
    product: Product,
    variant: ProductVariant | null,
    quantity?: number,
    options?: AddItemOptions,
  ) => "added" | "conflict" | "blocked";
  addBundleSafely: (
    bundle: PublicBundle,
    quantity?: number,
  ) => "added" | "blocked";
  replaceCartWithPending: () => void;
  dismissMixedCartConflict: () => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      couponCode: "",
      mixedCartConflict: null,
      setOpen: (open) => set({ isOpen: open }),
      setCouponCode: (code) => set({ couponCode: code }),
      addItemSafely: (product, variant, quantity = 1, options) => {
        const effectiveStatus = getEffectiveAvailability(product);
        if (!canOrderProduct(product)) {
          return "blocked";
        }
        const currentItems = get().items;
        if (currentItems.length > 0) {
          const hasPreOrder = currentItems.some((i) => isPreOrderCartItem(i));
          const hasRegular = currentItems.some((i) => !isPreOrderCartItem(i));
          if (
            (effectiveStatus === "PRE_ORDER" && hasRegular) ||
            (effectiveStatus === "AVAILABLE" && hasPreOrder)
          ) {
            set({
              mixedCartConflict: {
                product,
                variant,
                quantity,
                targetStatus:
                  effectiveStatus === "PRE_ORDER" ? "PRE_ORDER" : "AVAILABLE",
                onReplaced: options?.onReplaced,
              },
            });
            return "conflict";
          }
        }

        set((state) => {
          const built = buildCartItem(
            product,
            variant,
            quantity,
            effectiveStatus,
          );
          const existing = state.items.find((i) => i.key === built.key);
          if (existing) {
            const nextQty = Math.min(built.stock, existing.quantity + quantity);
            return {
              items: state.items.map((i) =>
                i.key === built.key
                  ? {
                      ...i,
                      quantity: nextQty,
                      stock: built.stock,
                      baseUnitPrice: built.baseUnitPrice,
                      unitPrice: built.unitPrice,
                      priceTiers: built.priceTiers,
                      flashSale: built.flashSale,
                      availabilityStatus: built.availabilityStatus,
                      expectedDeliveryFrom: built.expectedDeliveryFrom,
                      expectedDeliveryTo: built.expectedDeliveryTo,
                    }
                  : i,
              ),
            };
          }
          return { items: [...state.items, built] };
        });

        return "added";
      },
      addItem: (product, variant, quantity = 1) => {
        get().addItemSafely(product, variant, quantity);
      },
      addBundleSafely: (bundle, quantity = 1) => {
        if (!bundle.isOrderable || bundle.availableStock <= 0) {
          return "blocked";
        }
        const effectiveStatus: AvailabilityStatus = bundle.hasPreOrder
          ? "PRE_ORDER"
          : "AVAILABLE";
        const currentItems = get().items;
        if (currentItems.length > 0) {
          const hasPreOrder = currentItems.some((i) => isPreOrderCartItem(i));
          const hasRegular = currentItems.some((i) => !isPreOrderCartItem(i));
          if (
            (effectiveStatus === "PRE_ORDER" && hasRegular) ||
            (effectiveStatus === "AVAILABLE" && hasPreOrder)
          ) {
            return "blocked";
          }
        }
        const key = `bundle:${bundle.id}`;
        const stock = Math.max(1, bundle.availableStock);
        const basePrice = bundle.bundlePrice;
        set((state) => {
          const existing = state.items.find((i) => i.key === key);
          if (existing) {
            const nextQty = Math.min(stock, existing.quantity + quantity);
            return {
              items: state.items.map((i) =>
                i.key === key
                  ? {
                      ...i,
                      quantity: nextQty,
                      stock,
                      baseUnitPrice: basePrice,
                      unitPrice: basePrice,
                      flashSale: bundle.flashSale ?? null,
                    }
                  : i,
              ),
            };
          }
          const built: CartItem = {
            key,
            productId: bundle.id,
            bundleId: bundle.id,
            slug: bundle.slug,
            nameBn: bundle.nameBn,
            nameEn: bundle.nameEn,
            imageUrl:
              bundle.imageUrl ||
              bundle.items?.[0]?.product?.images?.[0]?.url ||
              "/logo.png",
            variantId: null,
            variantName: null,
            baseUnitPrice: basePrice,
            unitPrice: basePrice,
            unitLabel: "কম্বো বান্ডেল",
            quantity: Math.min(stock, Math.max(1, quantity)),
            stock,
            offers: [],
            priceTiers: [],
            flashSale: bundle.flashSale ?? null,
            availabilityStatus: effectiveStatus,
          };
          return { items: [...state.items, built] };
        });
        return "added";
      },
      replaceCartWithPending: () => {
        const conflict = get().mixedCartConflict;
        if (!conflict) return;
        const effectiveStatus = getEffectiveAvailability(conflict.product);
        if (!canOrderProduct(conflict.product)) {
          set({ mixedCartConflict: null });
          return;
        }
        const built = buildCartItem(
          conflict.product,
          conflict.variant,
          conflict.quantity,
          effectiveStatus,
        );
        const onReplaced = conflict.onReplaced;
        set({
          items: [built],
          couponCode: "",
          mixedCartConflict: null,
        });
        onReplaced?.();
      },
      dismissMixedCartConflict: () => set({ mixedCartConflict: null }),
      updateQuantity: (key, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.key !== key)
              : state.items.map((i) =>
                  i.key === key
                    ? {
                        ...i,
                        quantity: Math.min(
                          isPreOrderCartItem(i) ? 99 : i.stock,
                          quantity,
                        ),
                      }
                    : i,
                ),
        })),
      removeItem: (key) =>
        set((state) => ({
          items: state.items.filter((i) => i.key !== key),
        })),
      clearCart: () =>
        set({ items: [], couponCode: "", mixedCartConflict: null }),
    }),
    {
      name: "mishtibag-cart",
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
      }),
    },
  ),
);

export function useCartTotals() {
  const items = useCartStore((s) => s.items);
  const bulkEnabled = useFeatureFlag("bulkPricing");
  const flashEnabled = useFeatureFlag("bundlesFlashSales");
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const freeItemCount = items.reduce(
    (sum, i) =>
      sum +
      calculateCartLineOffer(i.offers, i.variantId, i.quantity).freeQuantity,
    0,
  );
  const resolvedByKey: Record<string, ClientResolvedTier> = {};
  let subtotal = 0;
  let bulkSavings = 0;
  const nowMs = Date.now();
  for (const i of items) {
    const base = i.baseUnitPrice ?? i.unitPrice;
    const flashValid =
      flashEnabled &&
      Boolean(i.flashSale?.applied) &&
      (!i.flashSale?.endsAt || Date.parse(i.flashSale.endsAt) > nowMs) &&
      (i.flashSale?.remainingQuantity === null ||
        i.flashSale?.remainingQuantity === undefined ||
        i.quantity <= i.flashSale.remainingQuantity);
    if (flashValid && i.flashSale) {
      const flashPrice = i.flashSale.salePrice;
      resolvedByKey[i.key] = {
        baseUnitPrice: base,
        unitPrice: flashPrice,
        appliedTierMinQty: null,
        appliedTierLabel:
          i.flashSale.badgeTextBn || i.flashSale.flashSaleTitle || "ফ্ল্যাশ সেল",
        nextTier: null,
      };
      subtotal += flashPrice * i.quantity;
      if (flashPrice < base) {
        bulkSavings += (base - flashPrice) * i.quantity;
      }
      continue;
    }
    const resolved = resolveClientTierPrice({
      baseUnitPrice: base,
      variantId: i.variantId,
      quantity: i.quantity,
      priceTiers: i.priceTiers,
      enabled: bulkEnabled,
    });
    resolvedByKey[i.key] = resolved;
    subtotal += resolved.unitPrice * i.quantity;
    if (resolved.unitPrice < base) {
      bulkSavings += (base - resolved.unitPrice) * i.quantity;
    }
  }
  const availability = analyzeCartAvailability(items);
  return {
    items,
    itemCount,
    freeItemCount,
    subtotal,
    bulkSavings,
    resolvedByKey,
    ...availability,
  };
}
