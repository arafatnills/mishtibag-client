"use client";

import {
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wallet,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { FlashSaleCountdown } from "@/components/shared/FlashSaleCountdown";
import { FrequentlyBoughtTogetherSection } from "@/components/shared/FrequentlyBoughtTogetherSection";
import {
  NotifyMeDialog,
  useNotifySubmittedState,
} from "@/components/shared/NotifyMeDialog";
import { OfferProgressBar } from "@/components/shared/OfferProgressBar";
import ProductCard from "@/components/shared/ProductCard";
import { ProductQaSection } from "@/components/shared/ProductQaSection";
import {
  RecentlyViewedSection,
  recordRecentlyViewedProduct,
} from "@/components/shared/RecentlyViewedSection";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProductBySlug, useSiteSettings } from "@/hooks";
import {
  canOrderProduct,
  formatDeliveryRange,
  getEffectiveAvailability,
} from "@/lib/availability";
import { usePublishBottomBarHeight } from "@/lib/bottomBarMetrics";
import {
  calculateCartLineOffer,
  formatBDT,
  resolveClientTierPrice,
  toBanglaDigits,
} from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { cn } from "@/lib/utils";
import { useFeatureFlag } from "@/providers/site-config.provider";
import { useCartStore } from "@/stores/cart.store";
import type { Product, ProductVariant } from "@/types";

export default function ProductDetailClient({
  slug,
  initialProduct,
  initialRelated = [],
}: {
  slug: string;
  initialProduct: Product | null;
  initialRelated?: Product[];
}) {
  const router = useRouter();
  const { t, lang, pick, formatNumber } = useTranslation();
  const addItemSafely = useCartStore((s) => s.addItemSafely);
  const setCartOpen = useCartStore((s) => s.setOpen);

  const { data, isLoading } = useProductBySlug(slug);
  const product = data?.data?.product || initialProduct;
  const relatedProducts =
    data?.data?.relatedProducts && data.data.relatedProducts.length > 0
      ? data.data.relatedProducts
      : initialRelated;

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null,
  );
  const [quantity, setQuantity] = useState(1);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const notifyEnabled = useFeatureFlag("notifyMe");
  const bulkPricingEnabled = useFeatureFlag("bulkPricing");
  const bundlesFlashEnabled = useFeatureFlag("bundlesFlashSales");
  const { data: settingsRes } = useSiteSettings();
  const { submitted: notifySubmitted } = useNotifySubmittedState(
    product?.id ?? "",
    selectedVariant?.id ?? null,
  );
  const lastViewedIdRef = useRef<string | null>(null);
  const stickyBarRef = useRef<HTMLDivElement | null>(null);

  usePublishBottomBarHeight(
    "sticky-bottom-bar",
    stickyBarRef,
    Boolean(product),
  );

  useEffect(() => {
    if (!product?.id || lastViewedIdRef.current === product.id) return;
    lastViewedIdRef.current = product.id;
    recordRecentlyViewedProduct(product.id);
    const price = product.salePrice ?? product.basePrice;
    trackMetaEvent("ViewContent", {
      content_ids: [product.id],
      content_type: "product",
      content_name: product.nameBn,
      contents: [{ id: product.id, quantity: 1, item_price: price }],
      currency: "BDT",
      value: price,
    });
  }, [product?.id, product?.nameBn, product?.salePrice, product?.basePrice]);

  useEffect(() => {
    if (product?.variants && product.variants.length > 0) {
      setSelectedVariant((prev) => {
        if (prev && product.variants.some((v) => v.id === prev.id)) return prev;
        return product.variants[0];
      });
    } else {
      setSelectedVariant(null);
    }
  }, [product]);

  if (isLoading && !product) {
    return (
      <div className="container-page grid gap-8 py-10 md:grid-cols-2">
        <Skeleton className="aspect-square rounded-card" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-page flex max-w-3xl flex-col items-center gap-5 py-20 text-center">
        <h1 className="text-title">পণ্যটি খুঁজে পাওয়া যায়নি</h1>
        <Button asChild size="lg">
          <Link href="/shop">সব পণ্য দেখুন</Link>
        </Button>
      </div>
    );
  }

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [{ id: "logo", url: "/logo.png", sortOrder: 0 }];
  const activeImage = images[selectedImageIdx] || images[0];

  const baseUnitPrice = selectedVariant
    ? (selectedVariant.salePrice ?? selectedVariant.price)
    : (product.salePrice ?? product.basePrice);
  const tierPricing = resolveClientTierPrice({
    baseUnitPrice,
    variantId: selectedVariant?.id ?? null,
    quantity,
    priceTiers: product.priceTiers,
    enabled: bulkPricingEnabled,
  });
  const activeFlash = selectedVariant
    ? (selectedVariant.flashSale ?? null)
    : (product.flashSale ?? null);
  const flashActive =
    bundlesFlashEnabled &&
    Boolean(activeFlash?.applied) &&
    (!activeFlash?.endsAt || Date.parse(activeFlash.endsAt) > Date.now()) &&
    (activeFlash?.remainingQuantity === null ||
      activeFlash?.remainingQuantity === undefined ||
      quantity <= activeFlash.remainingQuantity);
  const unitPrice =
    flashActive && activeFlash ? activeFlash.salePrice : tierPricing.unitPrice;
  const originalPrice = flashActive
    ? baseUnitPrice
    : tierPricing.appliedTierMinQty !== null
      ? baseUnitPrice
      : selectedVariant
        ? selectedVariant.salePrice
          ? selectedVariant.price
          : null
        : product.salePrice
          ? product.basePrice
          : null;
  const visiblePriceTiers = bulkPricingEnabled
    ? (product.priceTiers ?? [])
        .filter(
          (tier) =>
            tier.isActive &&
            (selectedVariant
              ? tier.variantId === selectedVariant.id
              : !tier.variantId),
        )
        .sort((a, b) => a.minQty - b.minQty)
    : [];
  const availableStock = selectedVariant
    ? selectedVariant.stock
    : product.stock;
  const effectiveStatus = getEffectiveAvailability(product);
  const isPreOrder = effectiveStatus === "PRE_ORDER";
  const isComingSoon = effectiveStatus === "COMING_SOON";
  const isOutOfSeason = effectiveStatus === "OUT_OF_SEASON";
  const orderableByStatus = canOrderProduct(product);
  const maxOrderQuantity = isPreOrder ? 99 : availableStock;
  const isOrderDisabled = isPreOrder
    ? !orderableByStatus
    : !orderableByStatus || availableStock <= 0;
  const allowNotifyOutOfStock = Boolean(
    settingsRes?.data?.notifyAllowOutOfStock,
  );
  const canShowNotifyMe =
    notifyEnabled &&
    (isComingSoon ||
      isOutOfSeason ||
      (allowNotifyOutOfStock &&
        effectiveStatus === "AVAILABLE" &&
        availableStock <= 0));
  const deliveryWindowLabel = formatDeliveryRange(
    product.expectedDeliveryFrom,
    product.expectedDeliveryTo,
    lang,
  );
  const preOrderNoteText = pick(product.preOrderNote, product.preOrderNoteEn);

  const offerCalc = calculateCartLineOffer(
    product.offers,
    selectedVariant?.id,
    quantity,
  );
  const discountPercent =
    originalPrice && originalPrice > unitPrice
      ? Math.round((1 - unitPrice / originalPrice) * 100)
      : 0;

  const fireAddToCartEvent = () => {
    trackMetaEvent("AddToCart", {
      content_ids: [product.id],
      content_type: "product",
      content_name: product.nameBn,
      contents: [{ id: product.id, quantity, item_price: unitPrice }],
      currency: "BDT",
      value: unitPrice * quantity,
      num_items: quantity,
    });
  };

  const handleAddToCart = () => {
    if (isOrderDisabled) return;
    const onAdded = () => {
      fireAddToCartEvent();
      toast.success(`${product.nameBn} কার্টে যোগ হয়েছে`);
      setCartOpen(true);
    };
    const outcome = addItemSafely(product, selectedVariant, quantity, {
      onReplaced: onAdded,
    });
    if (outcome === "added") {
      onAdded();
    }
  };

  const handleOrderNow = () => {
    if (isOrderDisabled) return;
    const onAdded = () => {
      fireAddToCartEvent();
      router.push("/checkout");
    };
    const outcome = addItemSafely(product, selectedVariant, quantity, {
      onReplaced: onAdded,
    });
    if (outcome === "added") {
      onAdded();
    }
  };

  const stepper = (
    <div className="inline-flex h-11 items-center rounded-xl border border-border bg-brand-green-tint">
      <button
        type="button"
        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        className="flex size-11 items-center justify-center rounded-l-xl transition-colors hover:text-primary"
        aria-label="Decrease"
      >
        <Minus className="size-4" strokeWidth={1.75} />
      </button>
      <span className="flex min-w-11 items-center justify-center px-2 text-base leading-6 font-bold tabular-nums">
        {toBanglaDigits(quantity)}
      </span>
      <button
        type="button"
        onClick={() =>
          setQuantity((q) => Math.min(maxOrderQuantity || 1, q + 1))
        }
        disabled={isOrderDisabled || quantity >= maxOrderQuantity}
        className="flex size-11 items-center justify-center rounded-r-xl transition-colors hover:text-primary disabled:opacity-40"
        aria-label="Increase"
      >
        <Plus className="size-4" strokeWidth={1.75} />
      </button>
    </div>
  );

  return (
    <div className="pb-[calc(var(--bottom-bar-height,0px)+1.5rem)] sm:pb-10">
      <div className="border-b border-border bg-brand-green-tint">
        <nav
          aria-label="Breadcrumb"
          className="container-page flex flex-wrap items-center gap-1.5 py-3 text-sm leading-relaxed text-muted-foreground"
        >
          <Link href="/" className="hover:text-primary">
            হোম
          </Link>
          <ChevronRight className="size-3.5" strokeWidth={1.75} />
          <Link
            href={`/categories/${product.category?.slug || ""}`}
            className="hover:text-primary"
          >
            {product.category?.nameBn}
          </Link>
          <ChevronRight className="size-3.5" strokeWidth={1.75} />
          <span className="font-medium text-foreground">{product.nameBn}</span>
        </nav>
      </div>

      <div className="container-page grid gap-8 py-8 md:py-10 lg:grid-cols-12 lg:gap-12">
        {/* Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <div className="relative aspect-square overflow-hidden rounded-card border border-border bg-brand-green-tint">
            <Image
              src={optimizeImageUrl(activeImage.url, 900)}
              alt={product.nameBn}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            {discountPercent > 0 && (
              <Badge
                variant="sale"
                className="absolute top-3.5 left-3.5 px-2.5 py-1 text-xs"
              >
                -{toBanglaDigits(discountPercent)}%
              </Badge>
            )}
          </div>
          {images.length > 1 && (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`ছবি ${idx + 1}`}
                  className={cn(
                    "relative size-20 shrink-0 overflow-hidden rounded-xl border transition-colors",
                    idx === selectedImageIdx
                      ? "border-2 border-primary"
                      : "border-border opacity-80 hover:opacity-100",
                  )}
                >
                  <Image
                    src={optimizeImageUrl(img.url, 200)}
                    alt={`${product.nameBn} ${idx + 1}`}
                    fill
                    loading="lazy"
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-5 lg:col-span-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">{product.category?.nameBn}</Badge>
              {product.origin && (
                <Badge variant="outline" className="gap-1">
                  <MapPin className="text-primary" strokeWidth={1.75} />
                  {product.origin}
                </Badge>
              )}
              {isPreOrder ? (
                <Badge className="border border-[#F2A516]/40 bg-[#FEF6E6] text-[#9A6506]">
                  {t("availability.PRE_ORDER")}
                </Badge>
              ) : isComingSoon ? (
                <Badge variant="outline" className="text-muted-foreground">
                  {t("availability.COMING_SOON")}
                </Badge>
              ) : isOutOfSeason ? (
                <Badge variant="outline" className="text-muted-foreground">
                  {t("availability.OUT_OF_SEASON")}
                </Badge>
              ) : availableStock > 0 ? (
                <Badge variant="success">
                  স্টকে আছে ({toBanglaDigits(availableStock)})
                </Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">
                  স্টক শেষ
                </Badge>
              )}
            </div>
            <h1 className="text-title text-foreground">{product.nameBn}</h1>
            {product.nameEn && (
              <p className="text-base leading-relaxed text-muted-foreground">
                {product.nameEn}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-card border border-border bg-brand-green-tint p-4">
            <span className="text-3xl leading-snug font-bold text-primary sm:text-4xl">
              {formatBDT(unitPrice)}
            </span>
            {originalPrice && (
              <span className="text-lg text-muted-foreground line-through">
                {formatBDT(originalPrice)}
              </span>
            )}
            <span className="text-base text-muted-foreground">
              / {selectedVariant ? selectedVariant.nameBn : "কেজি"}
            </span>
            {tierPricing.appliedTierLabel && (
              <Badge variant="success" className="ml-1">
                {tierPricing.appliedTierLabel}
              </Badge>
            )}
            {flashActive && activeFlash && (
              <Badge variant="destructive" className="ml-1">
                {pick(
                  activeFlash.badgeTextBn ?? activeFlash.flashSaleTitle,
                  activeFlash.badgeTextEn ?? activeFlash.flashSaleTitle,
                )}
              </Badge>
            )}
          </div>
          {flashActive && activeFlash?.endsAt && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-2.5">
              <FlashSaleCountdown
                endsAt={activeFlash.endsAt}
                serverTime={activeFlash.serverTime}
              />
              {activeFlash.remainingQuantity !== null && (
                <span className="text-xs font-semibold text-destructive">
                  {t("bundlesFlash.stockLeft", {
                    count: formatNumber(activeFlash.remainingQuantity),
                  })}
                </span>
              )}
            </div>
          )}

          {visiblePriceTiers.length > 0 && (
            <div className="space-y-2 rounded-card border border-border bg-white p-4">
              <p className="text-sm font-bold text-foreground">
                {t("bulkPricing.title")}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {visiblePriceTiers.map((tier) => {
                  const isActiveTier =
                    tierPricing.appliedTierMinQty === tier.minQty;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() =>
                        setQuantity(
                          Math.min(
                            Math.max(1, maxOrderQuantity || tier.minQty),
                            tier.minQty,
                          ),
                        )
                      }
                      className={cn(
                        "min-h-11 rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                        isActiveTier
                          ? "border-primary bg-brand-mint text-primary"
                          : "border-border bg-brand-green-tint/40 text-foreground hover:border-primary/50",
                      )}
                    >
                      <span className="block font-bold">
                        {toBanglaDigits(tier.minQty)}+
                        {tier.labelBn || tier.labelEn
                          ? ` (${pick(tier.labelBn, tier.labelEn)})`
                          : ""}
                      </span>
                      <span className="font-semibold text-primary">
                        {formatBDT(tier.unitPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
              {tierPricing.nextTier && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-honey-tint px-3 py-2 text-xs font-medium text-foreground">
                  <span>
                    {t("bulkPricing.nudge", {
                      count: toBanglaDigits(tierPricing.nextTier.qtyNeeded),
                      price: formatBDT(tierPricing.nextTier.unitPrice),
                    })}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setQuantity(
                        Math.min(
                          Math.max(1, maxOrderQuantity || 99),
                          tierPricing.nextTier?.minQty ?? quantity,
                        ),
                      )
                    }
                    className="h-8 text-xs"
                  >
                    {t("bulkPricing.nudgeAction", {
                      count: toBanglaDigits(tierPricing.nextTier.qtyNeeded),
                    })}
                  </Button>
                </div>
              )}
            </div>
          )}

          {(isPreOrder || isComingSoon || isOutOfSeason) && (
            <div className="space-y-1.5 rounded-card border border-border bg-brand-green-tint p-4 text-sm leading-relaxed">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                <Calendar className="size-4 text-primary" strokeWidth={1.75} />
                <span>
                  {isPreOrder
                    ? t("availability.PRE_ORDER")
                    : isComingSoon
                      ? t("availability.COMING_SOON")
                      : t("availability.OUT_OF_SEASON")}
                </span>
                {isPreOrder && product.preOrderFewLeft && (
                  <span className="rounded-full border border-[#F2A516]/40 bg-[#FEF6E6] px-2.5 py-0.5 text-xs font-medium text-[#9A6506]">
                    {t("availability.fewLeft")}
                  </span>
                )}
              </div>
              {deliveryWindowLabel && (isPreOrder || isComingSoon) && (
                <p className="text-foreground">
                  {t("availability.expectedDelivery")}:{" "}
                  <span className="font-semibold">{deliveryWindowLabel}</span>
                </p>
              )}
              {preOrderNoteText && (
                <p className="text-muted-foreground">{preOrderNoteText}</p>
              )}
              {isComingSoon && !preOrderNoteText && (
                <p className="text-muted-foreground">
                  {t("availability.comingSoonDesc")}
                </p>
              )}
              {isOutOfSeason && !preOrderNoteText && (
                <p className="text-muted-foreground">
                  {t("availability.outOfSeasonDesc")}
                </p>
              )}
            </div>
          )}

          {product.shortDescription && (
            <p className="text-lead text-foreground/85">
              {product.shortDescription}
            </p>
          )}

          {product.variants && product.variants.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-base leading-relaxed font-semibold text-foreground">
                পরিমাণ / ধরন নির্বাচন করুন:
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const active = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedVariant(v);
                        setQuantity(1);
                      }}
                      className={cn(
                        "min-h-11 rounded-xl border px-4 py-2 text-left text-sm leading-snug font-semibold transition-colors",
                        active
                          ? "border-primary bg-brand-mint text-primary"
                          : "border-border bg-white text-foreground hover:border-primary/50",
                      )}
                    >
                      {v.nameBn}
                      <span className="block text-xs font-medium text-muted-foreground">
                        {formatBDT(v.salePrice ?? v.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <p className="text-base leading-relaxed font-semibold text-foreground">
              পরিমাণ:
            </p>
            <div className="flex flex-wrap items-center gap-4">
              {stepper}
              <div className="text-base leading-relaxed text-muted-foreground">
                মোট মূল্য:{" "}
                <span className="text-2xl leading-snug font-bold text-primary">
                  {formatBDT(unitPrice * quantity)}
                </span>
              </div>
            </div>

            {offerCalc.matchedOffer && (
              <OfferProgressBar
                offers={product.offers}
                variantId={selectedVariant?.id}
                quantity={quantity}
                unitType={product.unitType}
                variantName={selectedVariant?.nameBn}
                stock={maxOrderQuantity}
                onAddMore={(delta) =>
                  setQuantity((q) => Math.min(maxOrderQuantity || 1, q + delta))
                }
              />
            )}
          </div>

          {isComingSoon || isOutOfSeason || canShowNotifyMe ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {canShowNotifyMe ? (
                <Button
                  size="lg"
                  variant={notifySubmitted ? "secondary" : "default"}
                  onClick={() => setNotifyOpen(true)}
                  className="min-h-11 w-full"
                >
                  {notifySubmitted ? (
                    <Check strokeWidth={1.75} />
                  ) : (
                    <BellRing strokeWidth={1.75} />
                  )}
                  {notifySubmitted ? t("notifyMe.ctaDone") : t("notifyMe.cta")}
                </Button>
              ) : (
                <Button size="lg" disabled className="w-full">
                  {isComingSoon
                    ? t("availability.cta.comingSoon")
                    : t("availability.cta.outOfSeason")}
                </Button>
              )}
              <Button size="lg" variant="outline" asChild className="w-full">
                <Link href="/shop">{t("availability.browseShop")}</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="hidden gap-3 sm:grid sm:grid-cols-2">
                <Button
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={isOrderDisabled}
                  variant="outline"
                >
                  <ShoppingBag strokeWidth={1.75} />
                  কার্টে যোগ করুন
                </Button>
                <Button
                  size="lg"
                  onClick={handleOrderNow}
                  disabled={isOrderDisabled}
                >
                  <Zap strokeWidth={1.75} />
                  {isPreOrder
                    ? t("availability.cta.preorderOrder")
                    : "এখনই অর্ডার করুন"}
                </Button>
              </div>
              <div className="grid gap-3 sm:hidden">
                <Button
                  size="lg"
                  onClick={handleOrderNow}
                  disabled={isOrderDisabled}
                >
                  <Zap strokeWidth={1.75} />
                  {isPreOrder
                    ? t("availability.cta.preorderOrder")
                    : "এখনই অর্ডার করুন"}
                </Button>
                <Button
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={isOrderDisabled}
                  variant="outline"
                >
                  <ShoppingBag strokeWidth={1.75} />
                  কার্টে যোগ করুন
                </Button>
              </div>
            </>
          )}

          <div className="grid gap-2.5 sm:grid-cols-3">
            {[
              { icon: Truck, text: "সারা বাংলাদেশে হোম ডেলিভারি" },
              { icon: Wallet, text: "ক্যাশ অন ডেলিভারি ও বিকাশ" },
              { icon: ShieldCheck, text: "১০০% খাঁটি পণ্যের নিশ্চয়তা" },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-2.5 rounded-xl border border-border bg-brand-green-tint p-3 text-sm leading-relaxed font-medium text-foreground"
              >
                <item.icon
                  className="size-4 shrink-0 text-primary"
                  strokeWidth={1.75}
                />
                {item.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Accordion description & delivery */}
      <div className="container-page">
        <Accordion
          type="single"
          collapsible
          defaultValue="description"
          className="overflow-hidden rounded-card border border-border bg-white"
        >
          <AccordionItem
            value="description"
            className="border-border px-5 sm:px-6"
          >
            <AccordionTrigger className="py-4 text-left text-base leading-relaxed font-semibold text-foreground hover:text-primary hover:no-underline">
              পণ্যের বিবরণ
            </AccordionTrigger>
            <AccordionContent className="pb-5 text-base leading-relaxed text-muted-foreground">
              <p className="whitespace-pre-line">
                {product.description ||
                  "এই পণ্যের বিস্তারিত বিবরণ শীঘ্রই যোগ করা হবে।"}
              </p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem
            value="delivery"
            className="border-border px-5 sm:px-6"
          >
            <AccordionTrigger className="py-4 text-left text-base leading-relaxed font-semibold text-foreground hover:text-primary hover:no-underline">
              ডেলিভারি ও পেমেন্ট
            </AccordionTrigger>
            <AccordionContent className="space-y-2.5 pb-5 text-base leading-relaxed text-muted-foreground">
              {[
                "রাজশাহী ও ঢাকায় ২৪-৪৮ ঘণ্টা এবং অন্যান্য জেলায় ২-৪ কর্মদিবসে ডেলিভারি।",
                "চেকআউটে জেলা নির্বাচন করলে ডেলিভারি চার্জ স্বয়ংক্রিয়ভাবে হিসাব হবে।",
                "পেমেন্ট: ক্যাশ অন ডেলিভারি (COD) অথবা বিকাশে আগাম পেমেন্ট।",
                "পরিবহনে ক্ষতিগ্রস্ত হলে ২৪ ঘণ্টার মধ্যে জানালে রিপ্লেসমেন্ট বা রিফান্ড।",
              ].map((line) => (
                <p key={line} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-1 size-4 shrink-0 text-primary"
                    strokeWidth={1.75}
                  />
                  {line}
                </p>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      <ProductQaSection productId={product.id} />

      <FrequentlyBoughtTogetherSection productId={product.id} />

      {relatedProducts.length > 0 && (
        <section className="cv-auto container-page pt-12 md:pt-14">
          <h2 className="text-subtitle mb-5 text-foreground">
            একই ক্যাটাগরির আরও পণ্য
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewedSection excludeProductId={product.id} maxShow={4} />

      {/* Sticky mobile add-to-cart bar */}
      <div
        ref={stickyBarRef}
        className="no-print fixed inset-x-0 bottom-0 z-(--z-bottom-bar) border-t border-border bg-white px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-float sm:hidden"
      >
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 leading-snug">
            <p className="text-xs text-muted-foreground">মোট মূল্য</p>
            <p className="text-lg font-bold text-primary">
              {formatBDT(unitPrice * quantity)}
            </p>
          </div>
          {isComingSoon || isOutOfSeason || canShowNotifyMe ? (
            canShowNotifyMe ? (
              <Button
                size="default"
                variant={notifySubmitted ? "secondary" : "default"}
                onClick={() => setNotifyOpen(true)}
                className="min-h-11 flex-1"
              >
                {notifySubmitted ? (
                  <Check strokeWidth={1.75} />
                ) : (
                  <BellRing strokeWidth={1.75} />
                )}
                {notifySubmitted ? t("notifyMe.ctaDone") : t("notifyMe.cta")}
              </Button>
            ) : (
              <Button size="default" disabled className="flex-1">
                {isComingSoon
                  ? t("availability.cta.comingSoon")
                  : t("availability.cta.outOfSeason")}
              </Button>
            )
          ) : (
            <>
              <Button
                variant="outline"
                size="icon"
                onClick={handleAddToCart}
                disabled={isOrderDisabled}
                aria-label="কার্টে যোগ করুন"
              >
                <ShoppingBag strokeWidth={1.75} />
              </Button>
              <Button
                onClick={handleOrderNow}
                disabled={isOrderDisabled}
                className="flex-1"
              >
                <Zap strokeWidth={1.75} />
                {isPreOrder ? t("availability.cta.preorderOrder") : "অর্ডার করুন"}
              </Button>
            </>
          )}
        </div>
      </div>
      {canShowNotifyMe && (
        <NotifyMeDialog
          open={notifyOpen}
          onOpenChange={setNotifyOpen}
          productId={product.id}
          variantId={selectedVariant?.id ?? null}
          productName={pick(product.nameBn, product.nameEn)}
          variantName={
            selectedVariant
              ? pick(selectedVariant.nameBn, selectedVariant.nameEn)
              : null
          }
        />
      )}
    </div>
  );
}
