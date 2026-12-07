"use client";

import { ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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

  const isOutOfStock = product.stock <= 0;
  const imageUrl = optimizeImageUrl(product.images?.[0]?.url, 500);
  const productName = pick(product.nameBn, product.nameEn);
  const unitText = defaultVariant
    ? pick(defaultVariant.nameBn, defaultVariant.nameEn)
    : unitLabel(product.unitType, product.unitValue);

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
    toast.success(`${productName} — ${t("shop.addToCart")}`);
    setOpen(true);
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

        <p
          className={
            isOutOfStock
              ? "text-xs leading-relaxed font-medium text-muted-foreground"
              : "text-xs leading-relaxed font-medium text-primary"
          }
        >
          {isOutOfStock ? t("shop.outOfStock") : t("status.stock.in")}
        </p>

        <Button
          variant="outline"
          size="sm"
          onClick={handleQuickAdd}
          disabled={isOutOfStock}
          className="mt-1 min-h-11 w-full sm:min-h-9"
        >
          <ShoppingBag strokeWidth={1.75} />
          {isOutOfStock ? t("shop.outOfStock") : t("shop.addToCart")}
        </Button>
      </div>
    </article>
  );
}
