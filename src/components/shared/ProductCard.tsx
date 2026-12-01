"use client";

import { Gift, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBDT, isOfferActiveNow, toBanglaDigits } from "@/lib/format";
import { useCartStore } from "@/stores/cart.store";
import type { Product } from "@/types";

export default function ProductCard({ product }: { product: Product }) {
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
  const imageUrl = product.images?.[0]?.url || "/logo.png";

  const handleQuickAdd = () => {
    if (isOutOfStock) return;
    addItem(product, defaultVariant, 1);
    toast.success(`${product.nameBn} কার্টে যোগ হয়েছে`);
    setOpen(true);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square w-full overflow-hidden bg-muted"
        aria-label={product.nameBn}
      >
        <Image
          src={imageUrl}
          alt={product.nameBn}
          fill
          sizes="(min-width: 1024px) 25vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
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
              {toBanglaDigits(discountPercent)}% ছাড়
            </Badge>
          )}
        </div>
        <div className="absolute top-2.5 right-2.5">
          {isOutOfStock ? (
            <Badge variant="plain" className="bg-foreground/80 text-white">
              স্টক শেষ
            </Badge>
          ) : (
            <Badge
              variant="plain"
              className="bg-white/95 text-secondary shadow-sm"
            >
              <span className="size-1.5 rounded-full bg-secondary" />
              স্টকে আছে
            </Badge>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5 sm:p-4">
        <span className="text-xs font-semibold leading-relaxed text-secondary sm:text-sm">
          {product.category?.nameBn}
        </span>
        <Link href={`/products/${product.slug}`} className="block">
          <h3 className="text-base leading-snug font-bold text-foreground transition-colors group-hover:text-primary sm:text-lg">
            {product.nameBn}
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
            {product.nameEn}
          </p>
        </Link>

        {activeOffer && (
          <p className="rounded-lg border border-brand-honey/30 bg-[#FFF8E6] px-2.5 py-1.5 text-xs leading-relaxed font-semibold text-brand-gur">
            {activeOffer.title}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-1">
          <span className="text-xl leading-snug font-extrabold text-primary sm:text-2xl">
            {formatBDT(displayPrice)}
          </span>
          {originalPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {formatBDT(originalPrice)}
            </span>
          )}
          <span className="text-xs text-muted-foreground sm:text-sm">
            / {defaultVariant ? defaultVariant.nameBn : "কেজি"}
          </span>
        </div>

        <Button
          onClick={handleQuickAdd}
          disabled={isOutOfStock}
          className="mt-1 w-full"
        >
          <ShoppingBag />
          {isOutOfStock ? "স্টক নেই" : "কার্টে যোগ করুন"}
        </Button>
      </div>
    </article>
  );
}
