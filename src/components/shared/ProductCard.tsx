"use client";

import { Gift, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isOfferActiveNow } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { useCartStore } from "@/stores/cart.store";
import type { Product } from "@/types";

export default function ProductCard({ product }: { product: Product }) {
  const { t, pick, formatPrice, formatNumber, unitLabel } = useTranslation();
  const addItem = useCartStore((s) => s.addItem);
  const setOpen = useCartStore((s) => s.setOpen);

  const defaultVariant =
    product.variants && product.variants.length > 0
      ? product.variants[0]
      : null;
  const displayPrice = defaultVariant
    ? (defaultVariant.salePrice ?? defaultVariant.price)
    : (product.salePrice ?? product.basePrice);
  const originalPrice = defaultVariant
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

  const activeOffer = (product.offers || []).find(isOfferActiveNow);
  const isOutOfStock = product.stock <= 0;
  const imageUrl = optimizeImageUrl(product.images?.[0]?.url, 500);

  const handleQuickAdd = () => {
    if (isOutOfStock) return;
    addItem(product, defaultVariant, 1);
    trackMetaEvent("AddToCart", {
      content_ids: [product.id],
      content_type: "product",
      content_name: product.nameBn,
      contents: [{ id: product.id, quantity: 1, item_price: displayPrice }],
      currency: "BDT",
      value: displayPrice,
      num_items: 1,
    });
    toast.success(
      `${pick(product.nameBn, product.nameEn)} — ${t("shop.addToCart")}`,
    );
    setOpen(true);
  };

  return (
    <article className="card-hover-lift group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square w-full overflow-hidden bg-muted"
        aria-label={pick(product.nameBn, product.nameEn)}
      >
        <Image
          src={imageUrl}
          alt={pick(product.nameBn, product.nameEn)}
          fill
          loading="lazy"
          sizes="(min-width: 1024px) 25vw, 50vw"
          className="card-img-zoom object-cover"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/15 to-transparent" />
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
          {activeOffer && (
            <Badge
              variant="plain"
              className="bg-brand-mango text-foreground shadow-sm"
            >
              <Gift />
              অফার
            </Badge>
          )}
          {discountPercent > 0 && (
            <Badge className="shadow-sm">
              {formatNumber(discountPercent)}%
            </Badge>
          )}
        </div>
        <div className="absolute top-2.5 right-2.5">
          {isOutOfStock ? (
            <Badge variant="plain" className="bg-foreground/80 text-white">
              {t("shop.outOfStock")}
            </Badge>
          ) : (
            <Badge
              variant="plain"
              className="bg-white/95 text-secondary shadow-sm"
            >
              <span className="size-1.5 rounded-full bg-secondary" />
              {t("status.stock.in")}
            </Badge>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5 sm:p-4">
        <span className="text-xs font-semibold leading-relaxed text-secondary sm:text-sm">
          {pick(product.category?.nameBn, product.category?.nameEn)}
        </span>
        <Link href={`/products/${product.slug}`} className="block">
          <h3 className="text-base leading-snug font-bold text-foreground transition-colors group-hover:text-primary sm:text-lg">
            {pick(product.nameBn, product.nameEn)}
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
            {product.nameEn}
          </p>
        </Link>

        {activeOffer && (
          <p className="rounded-lg border border-brand-honey/30 bg-[#FFF8E6] px-2.5 py-1.5 text-xs leading-relaxed font-semibold text-brand-gur">
            {pick(activeOffer.title, activeOffer.titleEn)}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-1">
          <span className="text-xl leading-snug font-extrabold text-primary sm:text-2xl">
            {formatPrice(displayPrice)}
          </span>
          {originalPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(originalPrice)}
            </span>
          )}
          <span className="text-xs text-muted-foreground sm:text-sm">
            /{" "}
            {defaultVariant
              ? pick(defaultVariant.nameBn, defaultVariant.nameEn)
              : unitLabel(product.unitType, product.unitValue)}
          </span>
        </div>

        <Button
          onClick={handleQuickAdd}
          disabled={isOutOfStock}
          className="mt-1 w-full active:scale-[0.98]"
        >
          <ShoppingBag />
          {isOutOfStock ? t("shop.outOfStock") : t("shop.addToCart")}
        </Button>
      </div>
    </article>
  );
}
