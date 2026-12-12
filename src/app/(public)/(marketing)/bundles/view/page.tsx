"use client";

import {
  Boxes,
  CheckCircle2,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { toast } from "sonner";
import { FlashSaleCountdown } from "@/components/shared/FlashSaleCountdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicBundleBySlug } from "@/hooks/catalog.hook";
import { usePublishBottomBarHeight } from "@/lib/bottomBarMetrics";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { useFeatureFlag } from "@/providers/site-config.provider";
import { useCartStore } from "@/stores/cart.store";

function BundleViewContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || "";
  const router = useRouter();
  const enabled = useFeatureFlag("bundlesFlashSales");
  const { t, pick, formatPrice, formatNumber } = useTranslation();
  const addBundleSafely = useCartStore((s) => s.addBundleSafely);
  const setCartOpen = useCartStore((s) => s.setOpen);
  const [quantity, setQuantity] = useState(1);
  const stickyBarRef = useRef<HTMLDivElement | null>(null);

  const bundleQuery = usePublicBundleBySlug(slug, enabled && Boolean(slug));
  const bundle = bundleQuery.data?.data?.bundle;
  const serverTime = bundleQuery.data?.data?.serverTime;

  usePublishBottomBarHeight("sticky-bottom-bar", stickyBarRef, Boolean(bundle));

  if (!enabled) {
    return (
      <div className="container-page py-16 text-center text-sm text-muted-foreground">
        {t("common.featureDisabled")}
      </div>
    );
  }

  if (bundleQuery.isLoading) {
    return (
      <div className="container-page py-8 sm:py-10">
        <Skeleton className="h-96 w-full rounded-card" />
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="container-page flex flex-col items-center gap-4 py-16 text-center">
        <Boxes className="size-12 text-muted-foreground" />
        <p className="text-lg font-bold text-foreground">
          {pick("বান্ডেলটি পাওয়া যায়নি", "Combo bundle not found")}
        </p>
        <Button asChild>
          <Link href="/offers">{t("nav.offers")}</Link>
        </Button>
      </div>
    );
  }

  const name = pick(bundle.nameBn, bundle.nameEn);
  const desc = pick(bundle.descriptionBn, bundle.descriptionEn);
  const img = bundle.imageUrl || bundle.items?.[0]?.product?.images?.[0]?.url;

  const handleAdd = (goCheckout = false) => {
    const res = addBundleSafely(bundle, quantity);
    if (res === "added") {
      toast.success(`${name} — ${t("shop.addToCart")}`);
      if (goCheckout) {
        router.push("/checkout");
      } else {
        setCartOpen(true);
      }
    } else {
      toast.error(t("availability.checkoutFixCart"));
    }
  };

  return (
    <>
      <div className="container-page pt-5 pb-28 sm:pt-8 sm:pb-12 md:py-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:mb-6 sm:text-sm"
        >
          <Link href="/" className="hover:text-primary">
            {t("nav.home")}
          </Link>
          <ChevronRight className="size-3.5 shrink-0" />
          <Link href="/offers" className="hover:text-primary">
            {t("nav.offers")}
          </Link>
          <ChevronRight className="size-3.5 shrink-0" />
          <span className="truncate font-medium text-foreground">{name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-card border border-border bg-brand-green-tint md:sticky md:top-24 md:aspect-square">
              <Image
                src={optimizeImageUrl(img, 800)}
                alt={name}
                fill
                sizes="(min-width: 1024px) 40vw, (min-width: 768px) 42vw, 100vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
                {bundle.savings > 0 ? (
                  <Badge variant="success" className="shadow-xs">
                    {t("bundlesFlash.saveShort", {
                      amount: formatPrice(bundle.savings),
                    })}
                  </Badge>
                ) : (
                  <span />
                )}
                {bundle.flashSale?.applied && (
                  <Badge variant="destructive" className="shadow-xs">
                    {pick(
                      bundle.flashSale.badgeTextBn ??
                        bundle.flashSale.flashSaleTitle,
                      bundle.flashSale.badgeTextEn ??
                        bundle.flashSale.flashSaleTitle,
                    )}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-5 md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              {bundle.savings > 0 && (
                <Badge variant="success">
                  {t("bundlesFlash.youSave", {
                    amount: formatPrice(bundle.savings),
                  })}
                </Badge>
              )}
              {bundle.flashSale?.applied && (
                <Badge variant="destructive">
                  {pick(
                    bundle.flashSale.badgeTextBn ??
                      bundle.flashSale.flashSaleTitle,
                    bundle.flashSale.badgeTextEn ??
                      bundle.flashSale.flashSaleTitle,
                  )}
                </Badge>
              )}
              <Badge variant="outline">
                {bundle.isOrderable
                  ? t("bundlesFlash.stockLeft", {
                      count: formatNumber(bundle.availableStock),
                    })
                  : t("bundlesFlash.outOfStock")}
              </Badge>
            </div>

            <h1 className="text-2xl font-extrabold leading-tight text-foreground sm:text-3xl">
              {name}
            </h1>

            {desc && (
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {desc}
              </p>
            )}

            {bundle.flashSale?.applied && bundle.flashSale.endsAt && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-destructive/20 bg-destructive/5 px-3.5 py-2.5">
                <FlashSaleCountdown
                  endsAt={bundle.flashSale.endsAt}
                  serverTime={serverTime}
                />
                {bundle.flashSale.remainingQuantity !== null && (
                  <span className="text-xs font-semibold text-destructive">
                    {t("bundlesFlash.stockLeft", {
                      count: formatNumber(bundle.flashSale.remainingQuantity),
                    })}
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-brand-green-tint p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-2xl font-extrabold text-primary sm:text-3xl">
                  {formatPrice(bundle.effectivePrice)}
                </span>
                {bundle.regularTotal > bundle.effectivePrice && (
                  <span className="text-base text-muted-foreground line-through sm:text-lg">
                    {formatPrice(bundle.regularTotal)}
                  </span>
                )}
              </div>
              {bundle.savings > 0 && (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  {t("bundlesFlash.youSave", {
                    amount: formatPrice(bundle.savings),
                  })}
                </span>
              )}
            </div>

            <div className="space-y-3 rounded-card border border-border bg-white p-4">
              <p className="text-sm font-bold text-foreground">
                {t("bundlesFlash.includes")}:
              </p>
              <ul className="space-y-2.5">
                {bundle.items.map((comp) => {
                  const compImg = comp.product.images?.[0]?.url || "/logo.png";
                  return (
                    <li
                      key={comp.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-brand-green-tint/40 p-2.5 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-white">
                          <Image
                            src={optimizeImageUrl(compImg, 120)}
                            alt={pick(comp.product.nameBn, comp.product.nameEn)}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/products/view?slug=${encodeURIComponent(comp.product.slug)}`}
                            className="flex items-center gap-1.5 font-semibold text-foreground hover:text-primary hover:underline"
                          >
                            <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
                            <span className="truncate">
                              {pick(comp.product.nameBn, comp.product.nameEn)}
                            </span>
                          </Link>
                          {comp.variant && (
                            <p className="text-xs text-muted-foreground">
                              {pick(comp.variant.nameBn, comp.variant.nameEn)}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge variant="secondary" className="shrink-0">
                        × {formatNumber(comp.quantity)}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-white p-3.5 sm:justify-start sm:border-0 sm:bg-transparent sm:p-0">
              <div className="inline-flex h-11 items-center rounded-xl border border-border bg-brand-green-tint">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex size-11 items-center justify-center rounded-l-xl hover:text-primary"
                  aria-label="Decrease"
                >
                  <Minus className="size-4" />
                </button>
                <span className="flex min-w-10 items-center justify-center font-bold tabular-nums">
                  {formatNumber(quantity)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(Math.max(1, bundle.availableStock), q + 1),
                    )
                  }
                  disabled={quantity >= bundle.availableStock}
                  className="flex size-11 items-center justify-center rounded-r-xl hover:text-primary disabled:opacity-40"
                  aria-label="Increase"
                >
                  <Plus className="size-4" />
                </button>
              </div>
              <p className="text-lg font-extrabold text-primary">
                {formatPrice(bundle.effectivePrice * quantity)}
              </p>
            </div>

            <div className="hidden gap-3 sm:grid sm:grid-cols-2">
              <Button
                type="button"
                size="lg"
                disabled={!bundle.isOrderable}
                onClick={() => handleAdd(false)}
                className="min-h-12 gap-2"
              >
                <ShoppingBag className="size-5" />
                <span>{t("bundlesFlash.addBundle")}</span>
              </Button>
              <Button
                type="button"
                size="lg"
                variant="secondary"
                disabled={!bundle.isOrderable}
                onClick={() => handleAdd(true)}
                className="min-h-12 gap-2"
              >
                <Zap className="size-5" />
                <span>{pick("এখনই অর্ডার করুন", "Order Now")}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky mobile bottom purchase bar */}
      <div
        ref={stickyBarRef}
        className="no-print fixed inset-x-0 bottom-0 z-(--z-bottom-bar) border-t border-border bg-white px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-float sm:hidden"
      >
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 leading-snug">
            <p className="text-xs text-muted-foreground">
              {pick("মোট মূল্য", "Total")}
            </p>
            <p className="text-lg font-extrabold text-primary">
              {formatPrice(bundle.effectivePrice * quantity)}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={!bundle.isOrderable}
            onClick={() => handleAdd(false)}
            aria-label={t("bundlesFlash.addBundle")}
            className="min-h-11 min-w-11 shrink-0"
          >
            <ShoppingBag strokeWidth={1.75} />
          </Button>
          <Button
            type="button"
            disabled={!bundle.isOrderable}
            onClick={() => handleAdd(true)}
            className="min-h-11 flex-1 gap-1.5"
          >
            <Zap strokeWidth={1.75} />
            <span className="truncate">
              {bundle.isOrderable
                ? pick("এখনই অর্ডার করুন", "Order Now")
                : t("bundlesFlash.outOfStock")}
            </span>
          </Button>
        </div>
      </div>
    </>
  );
}

export default function BundleViewPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10">
          <Skeleton className="h-96 w-full rounded-card" />
        </div>
      }
    >
      <BundleViewContent />
    </Suspense>
  );
}
