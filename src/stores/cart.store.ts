"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { calculateCartLineOffer } from "@/lib/format";
import type { Offer, Product, ProductVariant, UnitType } from "@/types";

export interface CartItem {
  key: string; // `${productId}:${variantId || 'base'}`
  productId: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  imageUrl: string;
  variantId: string | null;
  variantName: string | null;
  unitPrice: number;
  unitLabel: string;
  unitType?: UnitType;
  quantity: number;
  stock: number;
  offers: Offer[];
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  couponCode: string;
  setOpen: (open: boolean) => void;
  setCouponCode: (code: string) => void;
  addItem: (
    product: Product,
    variant: ProductVariant | null,
    quantity?: number,
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      couponCode: "",
      setOpen: (open) => set({ isOpen: open }),
      setCouponCode: (code) => set({ couponCode: code }),
      addItem: (product, variant, quantity = 1) =>
        set((state) => {
          const variantId = variant?.id ?? null;
          const key = `${product.id}:${variantId ?? "base"}`;
          const unitPrice = variant
            ? (variant.salePrice ?? variant.price)
            : (product.salePrice ?? product.basePrice);
          const stock = variant ? variant.stock : product.stock;
          const existing = state.items.find((i) => i.key === key);

          if (existing) {
            const nextQty = Math.min(stock, existing.quantity + quantity);
            return {
              items: state.items.map((i) =>
                i.key === key
                  ? { ...i, quantity: nextQty, stock, unitPrice }
                  : i,
              ),
            };
          }

          const newItem: CartItem = {
            key,
            productId: product.id,
            slug: product.slug,
            nameBn: product.nameBn,
            nameEn: product.nameEn,
            imageUrl: product.images[0]?.url || "/logo.png",
            variantId,
            variantName: variant?.nameBn ?? null,
            unitPrice,
            unitLabel: variant?.nameBn || product.unitType,
            unitType: product.unitType,
            quantity: Math.min(stock, Math.max(1, quantity)),
            stock,
            offers: product.offers || [],
          };

          return { items: [...state.items, newItem] };
        }),
      updateQuantity: (key, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.key !== key)
              : state.items.map((i) =>
                  i.key === key
                    ? { ...i, quantity: Math.min(i.stock, quantity) }
                    : i,
                ),
        })),
      removeItem: (key) =>
        set((state) => ({
          items: state.items.filter((i) => i.key !== key),
        })),
      clearCart: () => set({ items: [], couponCode: "" }),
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
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const freeItemCount = items.reduce(
    (sum, i) =>
      sum +
      calculateCartLineOffer(i.offers, i.variantId, i.quantity).freeQuantity,
    0,
  );
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  return { items, itemCount, freeItemCount, subtotal };
}
