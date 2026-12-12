"use client";

import { ArrowRight, Boxes, Flame, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { FlashSaleCountdown } from "@/components/shared/FlashSaleCountdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePublicBundles, usePublicFlashSales } from "@/hooks/catalog.hook";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { cn } from "@/lib/utils";
import { useFeatureFlag } from "@/providers/site-config.provider";
import { useCartStore } from "@/stores/cart.store";
import type { PublicBundle } from "@/types";

export function BundlesFlashShowcase({
  className,
}: {
  className?: string;
} = {}) {
  const enabled = useFeatureFlag("bundlesFlashSales");
  const { t, pick, formatPrice, formatNumber } = useTranslation();
  const addBundleSafely = useCartStore((s) => s.addBundleSafely);
  const setCartOpen = useCartStore((s) => s.setOpen);

  const flashQuery = usePublicFlashSales(enabled);
  const bundlesQuery = usePublicBundles({ page: 1, limit: 8 }, enabled);

  if (!enabled) return null;

  const flashItems = flashQuery.data?.data?.items ?? [];
  const flashServerTime = flashQuery.data?.data?.serverTime;
  const bundles = bundlesQuery.data?.data?.items ?? [];
  const bundleServerTime = bundlesQuery.data?.data?.serverTime;

  if (flashItems.length === 0 && bundles.length === 0) {
    return null;
  }

  const handleAddBundle = (bundle: PublicBundle) => {
    const res = addBundleSafely(bundle, 1);
    if (res === "added") {
      toast.success(
        `${pick(bundle.nameBn, bundle.nameEn)} — ${t("shop.addToCart")}`,
      );
      setCartOpen(true);
    } else {
      toast.error(t("availability.checkoutFixCart"));
    }
  };

  return (
    <div className={cn("space-y-10 sm:space-y-12", className)}>
      {flashItems.length > 0 && (
        <section className="space-y-4 sm:space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-destructive/10 px-3 py-1 text-xs font-bold text-destructive">
                <Flame className="size-3.5" />
                <span>{t("bundlesFlash.flashTitle")}</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {t("bundlesFlash.flashTitle")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t("bundlesFlash.flashSubtitle")}
              </p>
            </div>
          </div>

          <div
            className={cn(
              "grid grid-cols-1 gap-4 sm:gap-5",
              flashItems.length === 2 && "sm:grid-cols-2",
              flashItems.length === 3 && "sm:grid-cols-2 lg:grid-cols-3",
              flashItems.length >= 4 &&
                "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
            )}
          >
            {flashItems.map((fs) => {
              const singleFlash = flashItems.length === 1;
              const title = fs.bundle
                ? pick(fs.bundle.nameBn, fs.bundle.nameEn)
                : fs.product
                  ? pick(fs.product.nameBn, fs.product.nameEn)
                  : pick(fs.titleBn, fs.titleEn ?? fs.titleBn);
              const href = fs.bundle
                ? `/bundles/view?slug=${encodeURIComponent(fs.bundle.slug)}`
                : fs.product
                  ? `/products/view?slug=${encodeURIComponent(fs.product.slug)}`
                  : "/shop";
              const img = fs.bundle
                ? fs.bundle.imageUrl
                : fs.product?.images?.[0]?.url;
              const discountPct =
                fs.regularPrice > fs.flashPrice
                  ? Math.round(
                      ((fs.regularPrice - fs.flashPrice) / fs.regularPrice) *
                        100,
                    )
                  : 0;
              const savingsAmount = Math.max(
                0,
                fs.regularPrice - fs.flashPrice,
              );

              return (
                <article
                  key={fs.id}
                  className={cn(
                    "group flex flex-col overflow-hidden rounded-card border border-destructive/20 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-destructive/50 hover:shadow-md",
                    singleFlash && "md:flex-row",
                  )}
                >
                  <Link
                    href={href}
                    className={cn(
                      "relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-border/60 bg-brand-green-tint sm:aspect-[4/3]",
                      singleFlash &&
                        "md:aspect-auto md:min-h-64 md:w-80 md:border-r md:border-b-0 lg:w-96",
                    )}
                  >
                    <Image
                      src={optimizeImageUrl(img, 700)}
                      alt={title}
                      fill
                      sizes={
                        singleFlash
                          ? "(min-width: 1024px) 384px, (min-width: 768px) 320px, 100vw"
                          : "(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      }
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
                      <span className="inline-flex max-w-[70%] items-center gap-1 truncate rounded-full bg-destructive px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                        <Flame className="size-3 shrink-0" />
                        <span className="truncate">
                          {pick(
                            fs.badgeTextBn ?? fs.titleBn,
                            fs.badgeTextEn ?? fs.titleEn ?? fs.titleBn,
                          )}
                        </span>
                      </span>
                      {discountPct > 0 && (
                        <span className="shrink-0 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs">
                          -{formatNumber(discountPct)}%
                        </span>
                      )}
                    </div>
                    {fs.remainingQuantity !== null && (
                      <span className="pointer-events-none absolute right-2.5 bottom-2.5 rounded-full border border-destructive/20 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-destructive shadow-xs backdrop-blur-xs">
                        {t("bundlesFlash.stockLeft", {
                          count: formatNumber(fs.remainingQuantity),
                        })}
                      </span>
                    )}
                  </Link>

                  <div
                    className={cn(
                      "flex min-w-0 flex-1 flex-col gap-2.5 p-3.5 sm:p-4",
                      singleFlash && "md:justify-between md:gap-4 md:p-6",
                    )}
                  >
                    <div className="space-y-1.5">
                      <Link
                        href={href}
                        className={cn(
                          "line-clamp-2 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary",
                          singleFlash
                            ? "md:text-xl lg:text-2xl"
                            : "min-h-[2.75rem]",
                        )}
                      >
                        {title}
                      </Link>
                      {fs.variant && (
                        <span className="inline-flex w-fit rounded-md bg-brand-green-tint px-2.5 py-0.5 text-xs font-medium text-primary">
                          {pick(fs.variant.nameBn, fs.variant.nameEn)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2.5">
                        <span
                          className={cn(
                            "text-xl font-extrabold text-destructive",
                            singleFlash && "md:text-2xl",
                          )}
                        >
                          {formatPrice(fs.flashPrice)}
                        </span>
                        {fs.regularPrice > fs.flashPrice && (
                          <span className="text-xs text-muted-foreground line-through sm:text-sm">
                            {formatPrice(fs.regularPrice)}
                          </span>
                        )}
                      </div>
                      {savingsAmount > 0 && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 sm:text-xs">
                          {t("bundlesFlash.saveShort", {
                            amount: formatPrice(savingsAmount),
                          })}
                        </span>
                      )}
                    </div>

                    <div
                      className={cn(
                        "mt-auto space-y-2.5 pt-1",
                        singleFlash &&
                          "md:flex md:flex-wrap md:items-center md:justify-between md:gap-4 md:space-y-0 md:border-t md:border-border/60 md:pt-4",
                      )}
                    >
                      <div
                        className={cn(
                          "flex items-center justify-center rounded-xl border border-destructive/15 bg-destructive/5 px-2.5 py-1.5",
                          singleFlash && "md:px-3.5 md:py-2",
                        )}
                      >
                        <FlashSaleCountdown
                          endsAt={fs.endsAt}
                          serverTime={flashServerTime}
                          compact={!singleFlash}
                        />
                      </div>

                      <Button
                        asChild
                        size={singleFlash ? "default" : "sm"}
                        variant="destructive"
                        className={cn(
                          "min-h-11 w-full gap-1.5 sm:min-h-10",
                          singleFlash && "md:w-auto md:px-6",
                        )}
                      >
                        <Link href={href}>
                          <span>{t("bundlesFlash.viewDeal")}</span>
                          <ArrowRight className="size-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {bundles.length > 0 && (
        <section className="space-y-4 sm:space-y-5">
          <div className="space-y-1">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-mint px-3 py-1 text-xs font-bold text-primary">
              <Boxes className="size-3.5" />
              <span>{t("bundlesFlash.bundlesTitle")}</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {t("bundlesFlash.bundlesTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("bundlesFlash.bundlesSubtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-5">
            {bundles.map((bundle) => {
              const name = pick(bundle.nameBn, bundle.nameEn);
              const desc = pick(bundle.descriptionBn, bundle.descriptionEn);
              const img =
                bundle.imageUrl || bundle.items?.[0]?.product?.images?.[0]?.url;
              const bundleHref = `/bundles/view?slug=${encodeURIComponent(bundle.slug)}`;

              return (
                <article
                  key={bundle.id}
                  className="group flex flex-col overflow-hidden rounded-card border border-border bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md sm:flex-row"
                >
                  <Link
                    href={bundleHref}
                    className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-brand-green-tint sm:aspect-auto sm:min-h-60 sm:w-56 md:w-72 lg:w-80 xl:w-96"
                  >
                    <Image
                      src={optimizeImageUrl(img, 700)}
                      alt={name}
                      fill
                      sizes="(min-width: 1280px) 384px, (min-width: 1024px) 320px, (min-width: 768px) 288px, (min-width: 640px) 224px, 100vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
                      {bundle.savings > 0 ? (
                        <Badge variant="success" className="truncate shadow-xs">
                          {t("bundlesFlash.saveShort", {
                            amount: formatPrice(bundle.savings),
                          })}
                        </Badge>
                      ) : (
                        <span />
                      )}
                      {bundle.flashSale?.applied && (
                        <Badge
                          variant="destructive"
                          className="shrink-0 shadow-xs"
                        >
                          {pick(
                            bundle.flashSale.badgeTextBn ??
                              bundle.flashSale.flashSaleTitle,
                            bundle.flashSale.badgeTextEn ??
                              bundle.flashSale.flashSaleTitle,
                          )}
                        </Badge>
                      )}
                    </div>
                    <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full border border-border/70 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-foreground shadow-xs backdrop-blur-xs">
                      {bundle.isOrderable
                        ? t("bundlesFlash.stockLeft", {
                            count: formatNumber(bundle.availableStock),
                          })
                        : t("bundlesFlash.outOfStock")}
                    </span>
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5 lg:p-6">
                    <div className="space-y-1">
                      <Link
                        href={bundleHref}
                        className="line-clamp-2 text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary md:text-xl"
                      >
                        {name}
                      </Link>
                      {desc && (
                        <p className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">
                          {desc}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-border/60 bg-brand-green-tint/70 p-2.5">
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("bundlesFlash.includes")}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {bundle.items.map((comp) => (
                          <span
                            key={comp.id}
                            className="inline-flex max-w-full items-center rounded-md border border-border/60 bg-white px-2 py-0.5 text-xs font-medium text-foreground"
                          >
                            <span className="truncate">
                              {pick(comp.product.nameBn, comp.product.nameEn)}
                              {comp.variant
                                ? ` (${pick(comp.variant.nameBn, comp.variant.nameEn)})`
                                : ""}
                            </span>
                            <span className="ml-1 shrink-0 font-semibold text-primary">
                              × {formatNumber(comp.quantity)}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {bundle.flashSale?.applied && bundle.flashSale.endsAt && (
                      <div className="flex items-center justify-center rounded-xl border border-destructive/15 bg-destructive/5 px-3 py-1.5 sm:justify-start">
                        <FlashSaleCountdown
                          endsAt={bundle.flashSale.endsAt}
                          serverTime={bundleServerTime}
                          compact
                        />
                      </div>
                    )}

                    <div className="mt-auto flex flex-col gap-3 border-t border-border/60 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-primary">
                          {formatPrice(bundle.effectivePrice)}
                        </span>
                        {bundle.regularTotal > bundle.effectivePrice && (
                          <span className="text-sm text-muted-foreground line-through">
                            {formatPrice(bundle.regularTotal)}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="min-h-11 px-3 sm:min-h-10"
                        >
                          <Link href={bundleHref} className="truncate">
                            {t("bundlesFlash.viewBundle")}
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={!bundle.isOrderable}
                          onClick={() => handleAddBundle(bundle)}
                          className="min-h-11 gap-1.5 px-3 sm:min-h-10"
                        >
                          <ShoppingBag className="size-4 shrink-0" />
                          <span className="truncate">
                            {bundle.isOrderable
                              ? t("bundlesFlash.addBundle")
                              : t("bundlesFlash.outOfStock")}
                          </span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
