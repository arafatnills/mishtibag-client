"use client";

import { BellRing, Check, Flame, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { FlashSaleCountdown } from "@/components/shared/FlashSaleCountdown";
import {
  NotifyMeDialog,
  useNotifySubmittedState,
} from "@/components/shared/NotifyMeDialog";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/hooks/site.hook";
import { canOrderProduct, getEffectiveAvailability } from "@/lib/availability";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { cn } from "@/lib/utils";
import { useFeatureFlag } from "@/providers/site-config.provider";
import { useCartStore } from "@/stores/cart.store";
import type { Product } from "@/types";

export default function ProductCard({ product }: { product: Product }) {
  const { t, pick, formatPrice, formatNumber, unitLabel } = useTranslation();
  const addItemSafely = useCartStore((s) => s.addItemSafely);
  const setOpen = useCartStore((s) => s.setOpen);
  const notifyEnabled = useFeatureFlag("notifyMe");
  const bundlesFlashEnabled = useFeatureFlag("bundlesFlashSales");
  const { data: settingsRes } = useSiteSettings();
  const [notifyOpen, setNotifyOpen] = useState(false);

  const defaultVariant =
    product.variants && product.variants.length > 0
      ? product.variants[0]
      : null;
  const regularDisplayPrice = defaultVariant
    ? (defaultVariant.salePrice ?? defaultVariant.price)
    : (product.salePrice ?? product.basePrice);
  const activeFlash = defaultVariant
    ? (defaultVariant.flashSale ?? null)
    : (product.flashSale ?? null);
  const nowMs = Date.now();
  const flashActive =
    bundlesFlashEnabled &&
    Boolean(activeFlash?.applied) &&
    (!activeFlash?.endsAt || Date.parse(activeFlash.endsAt) > nowMs);
  const badgeFlash = bundlesFlashEnabled
    ? activeFlash?.applied &&
      (!activeFlash.endsAt || Date.parse(activeFlash.endsAt) > nowMs)
      ? activeFlash
      : (product.variants?.find(
          (v) =>
            v.flashSale?.applied &&
            (!v.flashSale.endsAt || Date.parse(v.flashSale.endsAt) > nowMs),
        )?.flashSale ?? null)
    : null;
  const displayPrice =
    flashActive && activeFlash ? activeFlash.salePrice : regularDisplayPrice;
  const originalPrice = flashActive
    ? regularDisplayPrice
    : defaultVariant
      ? defaultVariant.salePrice
        ? defaultVariant.price
        : null
      : product.salePrice
        ? product.basePrice
        : null;
  const discountPercent =
    originalPrice && originalPrice > displayPrice
      ? Math.round((1 - displayPrice / originalPrice) * 100)
      : 0;

  const effectiveStatus = getEffectiveAvailability(product);
  const isPreOrder = effectiveStatus === "PRE_ORDER";
  const isComingSoon = effectiveStatus === "COMING_SOON";
  const isOutOfSeason = effectiveStatus === "OUT_OF_SEASON";
  const orderableByStatus = canOrderProduct(product);
  const isOutOfStock = isPreOrder
    ? !orderableByStatus
    : !orderableByStatus || product.stock <= 0;
  const { submitted: notifySubmitted } = useNotifySubmittedState(
    product.id,
    defaultVariant?.id ?? null,
  );
  const allowNotifyOutOfStock = Boolean(
    settingsRes?.data?.notifyAllowOutOfStock,
  );
  const canShowNotifyMe =
    notifyEnabled &&
    (isComingSoon ||
      isOutOfSeason ||
      (allowNotifyOutOfStock &&
        effectiveStatus === "AVAILABLE" &&
        product.stock <= 0));
  const imageUrl = optimizeImageUrl(product.images?.[0]?.url, 500);
  const productName = pick(product.nameBn, product.nameEn);
  const unitText = defaultVariant
    ? pick(defaultVariant.nameBn, defaultVariant.nameEn)
    : unitLabel(product.unitType, product.unitValue);

  const badgeConfig = isPreOrder
    ? {
        label: t("availability.PRE_ORDER"),
        className: "border border-[#F2A516]/40 bg-[#FEF6E6] text-[#9A6506]",
      }
    : isComingSoon
      ? {
          label: t("availability.COMING_SOON"),
          className: "border border-border bg-white/95 text-muted-foreground",
        }
      : isOutOfSeason
        ? {
            label: t("availability.OUT_OF_SEASON"),
            className: "border border-border bg-white/95 text-muted-foreground",
          }
        : null;

  const ctaLabel = isComingSoon
    ? t("availability.cta.comingSoon")
    : isOutOfSeason
      ? t("availability.cta.outOfSeason")
      : isOutOfStock
        ? t("shop.outOfStock")
        : isPreOrder
          ? t("availability.cta.preorder")
          : t("shop.addToCart");

  const statusText = isComingSoon
    ? t("availability.COMING_SOON")
    : isOutOfSeason
      ? t("availability.OUT_OF_SEASON")
      : isOutOfStock
        ? t("shop.outOfStock")
        : isPreOrder
          ? t("availability.PRE_ORDER")
          : t("status.stock.in");

  const fireAddToCartSuccess = () => {
    trackMetaEvent("AddToCart", {
      content_ids: [product.id],
      content_type: "product",
      content_name: product.nameBn,
      contents: [{ id: product.id, quantity: 1, item_price: displayPrice }],
      currency: "BDT",
      value: displayPrice,
      num_items: 1,
    });
    toast.success(`${productName} — ${ctaLabel}`);
    setOpen(true);
  };

  const handleQuickAdd = () => {
    if (isOutOfStock) return;
    const outcome = addItemSafely(product, defaultVariant, 1, {
      onReplaced: fireAddToCartSuccess,
    });
    if (outcome === "added") {
      fireAddToCartSuccess();
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-card border border-border bg-white transition-colors duration-200 hover:border-primary">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square w-full overflow-hidden bg-brand-green-tint"
        aria-label={productName}
      >
        <Image
          src={imageUrl}
          alt={productName}
          fill
          loading="lazy"
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
          className="object-cover"
        />
        {badgeConfig && (
          <span
            className={cn(
              "absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-xs font-medium leading-snug",
              badgeConfig.className,
            )}
          >
            {badgeConfig.label}
          </span>
        )}
        {badgeFlash && (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-destructive px-2.5 py-0.5 text-xs font-bold text-white">
            <Flame className="size-3" />
            {pick(
              badgeFlash.badgeTextBn ?? badgeFlash.flashSaleTitle,
              badgeFlash.badgeTextEn ?? badgeFlash.flashSaleTitle,
            )}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3.5 sm:p-4">
        <Link href={`/products/${product.slug}`} className="block">
          <h3 className="text-base leading-relaxed font-semibold text-foreground transition-colors group-hover:text-primary">
            {productName}
          </h3>
        </Link>

        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {unitText}
        </p>

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-1">
          <span className="text-lg leading-snug font-bold text-primary sm:text-xl">
            {formatPrice(displayPrice)}
          </span>
          {originalPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(originalPrice)}
            </span>
          )}
          {discountPercent > 0 && (
            <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-semibold leading-snug text-white">
              -{formatNumber(discountPercent)}%
            </span>
          )}
        </div>
        {badgeFlash?.endsAt && (
          <FlashSaleCountdown
            endsAt={badgeFlash.endsAt}
            serverTime={badgeFlash.serverTime}
            compact
            className="w-fit"
          />
        )}

        <p
          className={
            isOutOfStock
              ? "text-xs leading-relaxed font-medium text-muted-foreground"
              : isPreOrder
                ? "text-xs leading-relaxed font-medium text-[#9A6506]"
                : "text-xs leading-relaxed font-medium text-primary"
          }
        >
          {statusText}
        </p>

        {canShowNotifyMe ? (
          <>
            <Button
              variant={notifySubmitted ? "secondary" : "outline"}
              size="sm"
              onClick={() => setNotifyOpen(true)}
              className="mt-1 min-h-11 w-full sm:min-h-9"
            >
              {notifySubmitted ? (
                <Check strokeWidth={1.75} />
              ) : (
                <BellRing strokeWidth={1.75} />
              )}
              {notifySubmitted ? t("notifyMe.ctaDone") : t("notifyMe.cta")}
            </Button>
            <NotifyMeDialog
              open={notifyOpen}
              onOpenChange={setNotifyOpen}
              productId={product.id}
              variantId={defaultVariant?.id ?? null}
              productName={productName}
              variantName={
                defaultVariant
                  ? pick(defaultVariant.nameBn, defaultVariant.nameEn)
                  : null
              }
            />
          </>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={handleQuickAdd}
            disabled={isOutOfStock}
            className="mt-1 min-h-11 w-full sm:min-h-9"
          >
            <ShoppingBag strokeWidth={1.75} />
            {ctaLabel}
          </Button>
        )}
      </div>
    </article>
  );
}
