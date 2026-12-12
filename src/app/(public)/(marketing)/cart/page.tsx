"use client";

import {
  ArrowRight,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import {
  FreeDeliveryProgressHint,
  OfferProgressBar,
} from "@/components/shared/OfferProgressBar";
import PageHero from "@/components/shared/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useSiteSettings, useValidateCoupon } from "@/hooks";
import { formatDeliveryRange } from "@/lib/availability";
import {
  calculateCartLineOffer,
  formatBDT,
  toBanglaDigits,
} from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { useFeatureFlag } from "@/providers/site-config.provider";
import { useCartStore, useCartTotals } from "@/stores/cart.store";
import type { UnitType } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

export default function CartPage() {
  const { t, lang } = useTranslation();
  const {
    items,
    itemCount,
    freeItemCount,
    subtotal,
    bulkSavings,
    resolvedByKey,
    isPreOrderCart,
    expectedDeliveryFrom,
    expectedDeliveryTo,
  } = useCartTotals();
  const preOrderDeliveryWindow = formatDeliveryRange(
    expectedDeliveryFrom,
    expectedDeliveryTo,
    lang,
  );
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const savedCoupon = useCartStore((s) => s.couponCode);
  const setCouponCode = useCartStore((s) => s.setCouponCode);
  const { data: settingsRes } = useSiteSettings();
  const couponsEnabled = useFeatureFlag("coupons");
  const progressBarEnabled = useFeatureFlag("progressBar");
  const freeDeliveryThreshold = settingsRes?.data?.freeDeliveryThreshold ?? 0;

  const [couponInput, setCouponInput] = useState(savedCoupon);
  const [discount, setDiscount] = useState(0);
  const { mutate: validateCoupon, isPending: isValidating } =
    useValidateCoupon();

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    validateCoupon(
      { code, subtotal },
      {
        onSuccess: (res) => {
          setCouponCode(res.data.code);
          setDiscount(res.data.discount);
          toast.success(`কুপন "${res.data.code}" প্রয়োগ হয়েছে!`);
        },
        onError: (err) => {
          setCouponCode("");
          setDiscount(0);
          toast.error(getErrorMessage(err, "কুপন প্রয়োগ করা যায়নি"));
        },
      },
    );
  };

  if (items.length === 0) {
    return (
      <div className="container-page flex max-w-2xl flex-col items-center gap-5 py-20 text-center">
        <div className="flex size-20 items-center justify-center rounded-full border border-border bg-brand-green-tint text-primary">
          <ShoppingBag className="size-9" strokeWidth={1.75} />
        </div>
        <div className="space-y-2">
          <h1 className="text-title text-foreground">আপনার কার্টটি বর্তমানে খালি</h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            তাজা আম, খাঁটি খেজুরের গুড় ও প্রাকৃতিক মধু কার্টে যোগ করুন।
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/shop">শপিং চালিয়ে যান</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <PageHero
        title={`আপনার কার্ট (${toBanglaDigits(itemCount)}টি পণ্য)`}
        eyebrow="Shopping Cart"
        icon={
          <ShoppingBag className="size-6 text-primary" strokeWidth={1.75} />
        }
        crumbs={[{ label: "হোম", href: "/" }, { label: "কার্ট" }]}
      />

      <div className="container-page py-8 md:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const offer = calculateCartLineOffer(
                item.offers,
                item.variantId,
                item.quantity,
              );
              const tier = resolvedByKey[item.key];
              const effectivePrice = tier?.unitPrice ?? item.unitPrice;
              const basePrice = tier?.baseUnitPrice ?? item.unitPrice;
              return (
                <div
                  key={item.key}
                  className="space-y-3 rounded-card border border-border bg-white p-4 sm:p-5"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <Link
                        href={
                          item.bundleId
                            ? `/bundles/view?slug=${encodeURIComponent(item.slug)}`
                            : `/products/${item.slug}`
                        }
                        className="relative size-22 shrink-0 overflow-hidden rounded-xl border border-border bg-brand-green-tint"
                      >
                        <Image
                          src={optimizeImageUrl(item.imageUrl, 200)}
                          alt={item.nameBn}
                          fill
                          loading="lazy"
                          sizes="88px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="space-y-1">
                        <Link
                          href={
                            item.bundleId
                              ? `/bundles/view?slug=${encodeURIComponent(item.slug)}`
                              : `/products/${item.slug}`
                          }
                          className="text-lg leading-snug font-bold text-foreground hover:text-primary"
                        >
                          {item.nameBn}
                        </Link>
                        {item.variantName && (
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            ধরন: {item.variantName}
                          </p>
                        )}
                        <p className="text-base leading-snug font-bold text-primary">
                          {formatBDT(effectivePrice)}
                          {tier?.appliedTierMinQty ? (
                            <span className="ml-2 text-xs font-normal text-muted-foreground line-through">
                              {formatBDT(basePrice)}
                            </span>
                          ) : null}{" "}
                          / {item.variantName || "কেজি"}
                        </p>
                        {tier?.appliedTierLabel && (
                          <Badge variant="success" className="gap-1">
                            {tier.appliedTierLabel}
                          </Badge>
                        )}
                        {offer.freeQuantity > 0 && (
                          <Badge variant="success" className="gap-1">
                            <Gift />
                            {toBanglaDigits(offer.freeQuantity)}টি ফ্রি (৳০)
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="inline-flex h-11 items-center rounded-xl border border-border bg-brand-green-tint">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.key, item.quantity - 1)
                          }
                          className="flex size-11 items-center justify-center rounded-l-xl transition-colors hover:text-primary"
                          aria-label="Decrease"
                        >
                          <Minus className="size-4" strokeWidth={1.75} />
                        </button>
                        <span className="flex min-w-10 items-center justify-center px-2 text-base leading-6 font-bold tabular-nums">
                          {toBanglaDigits(item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.key, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock}
                          className="flex size-11 items-center justify-center rounded-r-xl transition-colors hover:text-primary disabled:opacity-40"
                          aria-label="Increase"
                        >
                          <Plus className="size-4" strokeWidth={1.75} />
                        </button>
                      </div>

                      <p className="min-w-24 text-right text-lg leading-snug font-bold text-foreground">
                        {formatBDT(effectivePrice * item.quantity)}
                      </p>

                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="flex size-11 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-brand-red-tint hover:text-destructive"
                        aria-label="Remove"
                      >
                        <Trash2 className="size-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                  {tier?.nextTier && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-honey-tint px-3 py-2 text-xs font-medium text-foreground">
                      <span>
                        {t("bulkPricing.nudge", {
                          count: toBanglaDigits(tier.nextTier.qtyNeeded),
                          price: formatBDT(tier.nextTier.unitPrice),
                        })}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateQuantity(
                            item.key,
                            Math.min(
                              item.stock,
                              item.quantity + (tier.nextTier?.qtyNeeded ?? 0),
                            ),
                          )
                        }
                        className="h-8 text-xs"
                      >
                        {t("bulkPricing.nudgeAction", {
                          count: toBanglaDigits(tier.nextTier.qtyNeeded),
                        })}
                      </Button>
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
                  />
                </div>
              );
            })}
          </div>

          <aside className="h-fit space-y-5 rounded-card border border-border bg-brand-green-tint p-6 lg:sticky lg:top-24 lg:col-span-4">
            <h2 className="text-xl leading-snug font-bold text-foreground">
              অর্ডার সারাংশ
            </h2>

            {isPreOrderCart && (
              <div className="rounded-xl border border-[#F2A516]/40 bg-[#FEF6E6] px-3.5 py-2.5 text-sm leading-relaxed font-medium text-[#9A6506]">
                {preOrderDeliveryWindow
                  ? t("availability.preorderOrderNotice").replace(
                      "{date}",
                      preOrderDeliveryWindow,
                    )
                  : t("availability.preorderOrderNoticeNoDate")}
              </div>
            )}

            {couponsEnabled && (
              <div className="flex gap-2">
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="কুপন কোড (যেমন: MISHTI10)"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isValidating}
                  onClick={handleApplyCoupon}
                  className="shrink-0"
                >
                  <Tag strokeWidth={1.75} />
                  প্রয়োগ
                </Button>
              </div>
            )}

            <Separator className="bg-border" />

            <div className="space-y-2.5 text-base leading-relaxed">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  মোট মূল্য (Subtotal)
                </span>
                <span className="font-bold text-foreground">
                  {formatBDT(subtotal)}
                </span>
              </div>
              {bulkSavings > 0 && (
                <div className="flex justify-between text-sm font-semibold text-primary">
                  <span>{t("bulkPricing.savingsTotal")}</span>
                  <span>-{formatBDT(bulkSavings)}</span>
                </div>
              )}
              {freeItemCount > 0 && (
                <div className="flex justify-between font-semibold text-primary">
                  <span>অফার ফ্রি পণ্য</span>
                  <span>+{toBanglaDigits(freeItemCount)}টি (৳০)</span>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between font-semibold text-primary">
                  <span>কুপন ছাড় ({savedCoupon})</span>
                  <span>-{formatBDT(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>ডেলিভারি চার্জ</span>
                <span>চেকআউটে নির্ধারিত হবে</span>
              </div>
            </div>

            <Separator className="bg-border" />

            {progressBarEnabled && (
              <FreeDeliveryProgressHint
                subtotal={Math.max(0, subtotal - discount)}
                threshold={freeDeliveryThreshold}
              />
            )}

            <div className="flex items-baseline justify-between">
              <span className="text-base font-extrabold text-foreground">
                সর্বমোট (ডেলিভারি ছাড়া)
              </span>
              <span className="text-2xl leading-snug font-extrabold text-primary">
                {formatBDT(Math.max(0, subtotal - discount))}
              </span>
            </div>

            <Button asChild size="lg" className="w-full">
              <Link href="/checkout">
                চেকআউটে যান <ArrowRight />
              </Link>
            </Button>
          </aside>
        </div>
      </div>
    </>
  );
}
