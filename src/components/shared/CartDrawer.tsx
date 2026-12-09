"use client";

import { Gift, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  FreeDeliveryProgressHint,
  OfferProgressBar,
} from "@/components/shared/OfferProgressBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useSiteSettings } from "@/hooks";
import { formatDeliveryRange } from "@/lib/availability";
import {
  calculateCartLineOffer,
  formatBDT,
  toBanglaDigits,
} from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { useCartStore, useCartTotals } from "@/stores/cart.store";
import type { UnitType } from "@/types";

export default function CartDrawer() {
  const { t, lang } = useTranslation();
  const isOpen = useCartStore((s) => s.isOpen);
  const setOpen = useCartStore((s) => s.setOpen);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const {
    items,
    itemCount,
    freeItemCount,
    subtotal,
    isPreOrderCart,
    expectedDeliveryFrom,
    expectedDeliveryTo,
  } = useCartTotals();
  const preOrderDeliveryWindow = formatDeliveryRange(
    expectedDeliveryFrom,
    expectedDeliveryTo,
    lang,
  );
  const { data: settingsRes } = useSiteSettings();
  const freeDeliveryThreshold = settingsRes?.data?.freeDeliveryThreshold ?? 0;

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent className="flex w-[min(92vw,28rem)] max-w-full flex-col gap-0 bg-white p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border bg-brand-green-tint px-5 py-4">
          <SheetTitle className="flex items-center gap-2.5 text-lg leading-snug font-bold text-foreground">
            <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-white text-primary">
              <ShoppingBag className="size-5" strokeWidth={1.75} />
            </span>
            আপনার কার্ট ({toBanglaDigits(itemCount)}টি পণ্য)
          </SheetTitle>
          <SheetDescription className="sr-only">
            Shopping cart items
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center">
            <div className="flex size-20 items-center justify-center rounded-full border border-border bg-brand-green-tint text-primary">
              <ShoppingBag className="size-9" strokeWidth={1.75} />
            </div>
            <div className="space-y-1.5">
              <p className="text-lg leading-snug font-bold text-foreground">
                আপনার কার্টটি খালি
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                খাঁটি আম, খেজুরের গুড় ও প্রাকৃতিক মধু যোগ করুন।
              </p>
            </div>
            <Button asChild size="lg" onClick={() => setOpen(false)}>
              <Link href="/shop">কেনাকাটা শুরু করুন</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {items.map((item) => {
                const offer = calculateCartLineOffer(
                  item.offers,
                  item.variantId,
                  item.quantity,
                );
                return (
                  <div
                    key={item.key}
                    className="rounded-card border border-border bg-white p-3.5"
                  >
                    <div className="flex gap-3">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setOpen(false)}
                        className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border bg-brand-green-tint"
                      >
                        <Image
                          src={optimizeImageUrl(item.imageUrl, 200)}
                          alt={item.nameBn}
                          fill
                          loading="lazy"
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={() => setOpen(false)}
                            className="text-base leading-snug font-semibold text-foreground hover:text-primary"
                          >
                            {item.nameBn}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            className="-mt-1 -mr-1 flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-brand-red-tint hover:text-destructive"
                            aria-label="Remove item"
                          >
                            <Trash2 className="size-4" strokeWidth={1.75} />
                          </button>
                        </div>
                        {item.variantName && (
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            ধরন: {item.variantName}
                          </p>
                        )}
                        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                          {formatBDT(item.unitPrice)} ×{" "}
                          {toBanglaDigits(item.quantity)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex h-10 items-center rounded-xl border border-border bg-brand-green-tint">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.key, item.quantity - 1)
                          }
                          className="flex size-10 items-center justify-center rounded-l-xl transition-colors hover:text-primary"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="size-4" strokeWidth={1.75} />
                        </button>
                        <span className="flex min-w-9 items-center justify-center px-1 text-base leading-6 font-bold tabular-nums">
                          {toBanglaDigits(item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.key, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock}
                          className="flex size-10 items-center justify-center rounded-r-xl transition-colors hover:text-primary disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="size-4" strokeWidth={1.75} />
                        </button>
                      </div>
                      <p className="text-lg leading-snug font-bold text-primary">
                        {formatBDT(item.unitPrice * item.quantity)}
                      </p>
                    </div>

                    {offer.freeQuantity > 0 && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-primary/20 bg-brand-mint px-3 py-2">
                        <Badge variant="default" className="gap-1">
                          <Gift strokeWidth={1.75} />
                          ফ্রি
                        </Badge>
                        <span className="text-sm leading-relaxed font-semibold text-primary">
                          {toBanglaDigits(offer.freeQuantity)}{" "}
                          {item.variantName ? "টি" : "কেজি"} ফ্রি পাচ্ছেন — ৳০
                        </span>
                      </div>
                    )}

                    <OfferProgressBar
                      offers={item.offers}
                      variantId={item.variantId}
                      quantity={item.quantity}
                      unitType={item.unitType ?? (item.unitLabel as UnitType)}
                      variantName={item.variantName}
                      stock={item.stock}
                      onAddMore={(delta) =>
                        updateQuantity(
                          item.key,
                          Math.round((item.quantity + delta) * 100) / 100,
                        )
                      }
                      className="mt-3"
                    />
                  </div>
                );
              })}
            </div>

            <SheetFooter className="gap-3 border-t border-border bg-brand-green-tint p-4">
              <div className="w-full space-y-2 text-base">
                {isPreOrderCart && (
                  <div className="rounded-xl border border-[#F2A516]/40 bg-[#FEF6E6] px-3 py-2 text-xs leading-relaxed font-medium text-[#9A6506]">
                    {preOrderDeliveryWindow
                      ? t("availability.preorderOrderNotice").replace(
                          "{date}",
                          preOrderDeliveryWindow,
                        )
                      : t("availability.preorderOrderNoticeNoDate")}
                  </div>
                )}
                <FreeDeliveryProgressHint
                  subtotal={subtotal}
                  threshold={freeDeliveryThreshold}
                />
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>মোট মূল্য (Subtotal)</span>
                  <span className="text-lg leading-snug font-bold text-foreground">
                    {formatBDT(subtotal)}
                  </span>
                </div>
                {freeItemCount > 0 && (
                  <div className="flex items-center justify-between font-semibold text-primary">
                    <span>অফার বোনাস</span>
                    <span>+{toBanglaDigits(freeItemCount)}টি ফ্রি</span>
                  </div>
                )}
                <p className="text-sm leading-relaxed text-muted-foreground">
                  ডেলিভারি চার্জ চেকআউটে জেলা অনুযায়ী যোগ হবে।
                </p>
              </div>
              <Separator className="bg-border" />
              <div className="grid w-full grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  size="lg"
                  asChild
                  onClick={() => setOpen(false)}
                >
                  <Link href="/cart">কার্ট দেখুন</Link>
                </Button>
                <Button size="lg" asChild onClick={() => setOpen(false)}>
                  <Link href="/checkout">অর্ডার করুন</Link>
                </Button>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
