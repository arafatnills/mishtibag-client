"use client";

import {
  CheckCircle2,
  ChevronRight,
  Gift,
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
import { useEffect, useState } from "react";
import { toast } from "sonner";
import ProductCard from "@/components/shared/ProductCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProductBySlug } from "@/hooks";
import {
  calculateCartLineOffer,
  formatBDT,
  toBanglaDigits,
} from "@/lib/format";
import { cn } from "@/lib/utils";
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
  const addItem = useCartStore((s) => s.addItem);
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
        <Skeleton className="aspect-square rounded-3xl" />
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

  const unitPrice = selectedVariant
    ? (selectedVariant.salePrice ?? selectedVariant.price)
    : (product.salePrice ?? product.basePrice);
  const originalPrice = selectedVariant
    ? selectedVariant.salePrice
      ? selectedVariant.price
      : null
    : product.salePrice
      ? product.basePrice
      : null;
  const availableStock = selectedVariant
    ? selectedVariant.stock
    : product.stock;

  const offerCalc = calculateCartLineOffer(
    product.offers,
    selectedVariant?.id,
    quantity,
  );
  const totalReceived = quantity + offerCalc.freeQuantity;
  const discountPercent =
    originalPrice && originalPrice > unitPrice
      ? Math.round((1 - unitPrice / originalPrice) * 100)
      : 0;

  const handleAddToCart = () => {
    if (availableStock <= 0) return;
    addItem(product, selectedVariant, quantity);
    toast.success(`${product.nameBn} কার্টে যোগ হয়েছে`);
    setCartOpen(true);
  };

  const handleOrderNow = () => {
    if (availableStock <= 0) return;
    addItem(product, selectedVariant, quantity);
    router.push("/checkout");
  };

  const stepper = (
    <div className="inline-flex h-12 items-center rounded-xl border border-border bg-muted">
      <button
        type="button"
        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        className="flex size-12 items-center justify-center rounded-l-xl transition-colors hover:text-primary"
        aria-label="Decrease"
      >
        <Minus className="size-4" />
      </button>
      <span className="flex min-w-12 items-center justify-center px-2 text-lg leading-7 font-bold tabular-nums">
        {toBanglaDigits(quantity)}
      </span>
      <button
        type="button"
        onClick={() => setQuantity((q) => Math.min(availableStock || 1, q + 1))}
        disabled={quantity >= availableStock}
        className="flex size-12 items-center justify-center rounded-r-xl transition-colors hover:text-primary disabled:opacity-40"
        aria-label="Increase"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );

  return (
    <div className="pb-8">
      <div className="border-b border-border bg-muted">
        <nav
          aria-label="Breadcrumb"
          className="container-page flex flex-wrap items-center gap-1.5 py-3.5 text-sm leading-relaxed text-muted-foreground"
        >
          <Link href="/" className="hover:text-primary">
            হোম
          </Link>
          <ChevronRight className="size-3.5" />
          <Link
            href={`/categories/${product.category?.slug || ""}`}
            className="hover:text-primary"
          >
            {product.category?.nameBn}
          </Link>
          <ChevronRight className="size-3.5" />
          <span className="font-medium text-foreground">{product.nameBn}</span>
        </nav>
      </div>

      <div className="container-page grid gap-8 py-8 md:py-12 lg:grid-cols-12 lg:gap-12">
        {/* Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-muted shadow-soft ring-1 ring-border">
            <Image
              src={activeImage.url}
              alt={product.nameBn}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            {discountPercent > 0 && (
              <Badge className="absolute top-4 left-4 px-3 py-1 text-sm shadow-sm">
                {toBanglaDigits(discountPercent)}% ছাড়
              </Badge>
            )}
          </div>
          {images.length > 1 && (
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`ছবি ${idx + 1}`}
                  className={cn(
                    "relative size-20 shrink-0 overflow-hidden rounded-2xl border-2 transition-all",
                    idx === selectedImageIdx
                      ? "border-primary shadow-brand"
                      : "border-transparent opacity-80 ring-1 ring-border hover:opacity-100",
                  )}
                >
                  <Image
                    src={img.url}
                    alt={`${product.nameBn} ${idx + 1}`}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-6 lg:col-span-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">{product.category?.nameBn}</Badge>
              {product.origin && (
                <Badge variant="outline" className="gap-1">
                  <MapPin className="text-primary" />
                  {product.origin}
                </Badge>
              )}
              {availableStock > 0 ? (
                <Badge variant="success">
                  <span className="size-1.5 rounded-full bg-secondary" />
                  স্টকে আছে ({toBanglaDigits(availableStock)})
                </Badge>
              ) : (
                <Badge variant="destructive">স্টক শেষ</Badge>
              )}
            </div>
            <h1 className="text-title text-foreground">{product.nameBn}</h1>
            <p className="text-base leading-relaxed font-medium text-muted-foreground">
              {product.nameEn}
            </p>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-2xl bg-muted p-4 ring-1 ring-border">
            <span className="text-4xl leading-snug font-extrabold text-primary">
              {formatBDT(unitPrice)}
            </span>
            {originalPrice && (
              <span className="text-xl text-muted-foreground line-through">
                {formatBDT(originalPrice)}
              </span>
            )}
            <span className="text-base text-muted-foreground">
              / {selectedVariant ? selectedVariant.nameBn : "কেজি"}
            </span>
          </div>

          {product.shortDescription && (
            <p className="text-lead text-foreground/85">
              {product.shortDescription}
            </p>
          )}

          {product.variants && product.variants.length > 0 && (
            <div className="space-y-3">
              <p className="text-base leading-relaxed font-bold text-foreground">
                পরিমাণ / ধরন নির্বাচন করুন:
              </p>
              <div className="flex flex-wrap gap-2.5">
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
                        "min-h-12 rounded-xl border-2 px-4 py-2 text-left text-base leading-snug font-semibold transition-all",
                        active
                          ? "border-primary bg-brand-red-tint text-primary shadow-sm"
                          : "border-border bg-white text-foreground hover:border-primary/40",
                      )}
                    >
                      {v.nameBn}
                      <span className="block text-sm font-medium opacity-80">
                        {formatBDT(v.salePrice ?? v.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <p className="text-base leading-relaxed font-bold text-foreground">
              পরিমাণ:
            </p>
            <div className="flex flex-wrap items-center gap-4">
              {stepper}
              <div className="text-base leading-relaxed text-muted-foreground">
                মোট মূল্য:{" "}
                <span className="text-2xl leading-snug font-extrabold text-primary">
                  {formatBDT(unitPrice * quantity)}
                </span>
              </div>
            </div>

            {offerCalc.matchedOffer && (
              <div
                className={cn(
                  "flex items-start gap-3 rounded-2xl border p-4",
                  offerCalc.freeQuantity > 0
                    ? "border-secondary/25 bg-brand-green-tint text-secondary"
                    : "border-brand-honey/40 bg-[#FFF8E6] text-brand-gur",
                )}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
                  <Gift className="size-5" />
                </span>
                <div className="space-y-0.5 text-base leading-relaxed">
                  {offerCalc.freeQuantity > 0 ? (
                    <>
                      <p className="font-bold">
                        অভিনন্দন! আপনি মোট {toBanglaDigits(totalReceived)}{" "}
                        {selectedVariant ? "" : "কেজি "}পাবেন (
                        {toBanglaDigits(offerCalc.freeQuantity)}{" "}
                        {selectedVariant ? "টি" : "কেজি"} সম্পূর্ণ ফ্রি — ৳০)!
                      </p>
                      <p className="text-sm opacity-90">
                        অফার: {offerCalc.matchedOffer.title}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-bold">
                        {offerCalc.matchedOffer.title}
                      </p>
                      <p className="text-sm">
                        আরও{" "}
                        {toBanglaDigits(
                          offerCalc.matchedOffer.buyQuantity - quantity,
                        )}{" "}
                        {selectedVariant ? "টি" : "কেজি"} যোগ করলেই{" "}
                        {toBanglaDigits(offerCalc.matchedOffer.freeQuantity)}{" "}
                        {selectedVariant ? "টি" : "কেজি"} ফ্রি পাবেন!
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="hidden gap-3 sm:grid sm:grid-cols-2">
            <Button
              size="lg"
              onClick={handleAddToCart}
              disabled={availableStock <= 0}
              variant="outline"
              className="border-primary text-primary"
            >
              <ShoppingBag />
              কার্টে যোগ করুন
            </Button>
            <Button
              size="lg"
              onClick={handleOrderNow}
              disabled={availableStock <= 0}
            >
              <Zap />
              এখনই অর্ডার করুন
            </Button>
          </div>
          <div className="grid gap-3 sm:hidden">
            <Button
              size="lg"
              onClick={handleOrderNow}
              disabled={availableStock <= 0}
            >
              <Zap />
              এখনই অর্ডার করুন
            </Button>
            <Button
              size="lg"
              onClick={handleAddToCart}
              disabled={availableStock <= 0}
              variant="outline"
              className="border-primary text-primary"
            >
              <ShoppingBag />
              কার্টে যোগ করুন
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: Truck,
                text: "সারা বাংলাদেশে হোম ডেলিভারি",
                tone: "text-primary",
              },
              {
                icon: Wallet,
                text: "ক্যাশ অন ডেলিভারি ও বিকাশ",
                tone: "text-secondary",
              },
              {
                icon: ShieldCheck,
                text: "১০০% খাঁটি পণ্যের নিশ্চয়তা",
                tone: "text-secondary",
              },
            ].map((t) => (
              <div
                key={t.text}
                className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3.5 text-sm leading-relaxed font-medium shadow-xs"
              >
                <t.icon className={cn("size-5 shrink-0", t.tone)} />
                {t.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Description tabs */}
      <div className="container-page">
        <Tabs defaultValue="description" className="gap-4">
          <TabsList>
            <TabsTrigger value="description">পণ্যের বিবরণ</TabsTrigger>
            <TabsTrigger value="delivery">ডেলিভারি ও পেমেন্ট</TabsTrigger>
          </TabsList>
          <TabsContent
            value="description"
            className="rounded-3xl border border-border bg-white p-6 text-base leading-relaxed text-muted-foreground shadow-soft sm:p-8"
          >
            <p className="whitespace-pre-line">
              {product.description ||
                "এই পণ্যের বিস্তারিত বিবরণ শীঘ্রই যোগ করা হবে।"}
            </p>
          </TabsContent>
          <TabsContent
            value="delivery"
            className="space-y-3 rounded-3xl border border-border bg-white p-6 text-base leading-relaxed text-muted-foreground shadow-soft sm:p-8"
          >
            {[
              "রাজশাহী ও ঢাকায় ২৪-৪৮ ঘণ্টা এবং অন্যান্য জেলায় ২-৪ কর্মদিবসে ডেলিভারি।",
              "চেকআউটে জেলা নির্বাচন করলে ডেলিভারি চার্জ স্বয়ংক্রিয়ভাবে হিসাব হবে।",
              "পেমেন্ট: ক্যাশ অন ডেলিভারি (COD) অথবা বিকাশে আগাম পেমেন্ট।",
              "পরিবহনে ক্ষতিগ্রস্ত হলে ২৪ ঘণ্টার মধ্যে জানালে রিপ্লেসমেন্ট বা রিফান্ড।",
            ].map((t) => (
              <p key={t} className="flex items-start gap-3">
                <CheckCircle2 className="mt-1 size-5 shrink-0 text-secondary" />
                {t}
              </p>
            ))}
          </TabsContent>
        </Tabs>
      </div>

      {relatedProducts.length > 0 && (
        <section className="container-page pt-12 md:pt-16">
          <h2 className="text-subtitle mb-6 text-foreground">
            একই ক্যাটাগরির আরও পণ্য
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky mobile add-to-cart bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(31_26_23/0.2)] backdrop-blur sm:hidden">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 leading-snug">
            <p className="text-xs text-muted-foreground">মোট মূল্য</p>
            <p className="text-xl font-extrabold text-primary">
              {formatBDT(unitPrice * quantity)}
            </p>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={handleAddToCart}
            disabled={availableStock <= 0}
            className="border-primary text-primary"
            aria-label="কার্টে যোগ করুন"
          >
            <ShoppingBag />
          </Button>
          <Button
            onClick={handleOrderNow}
            disabled={availableStock <= 0}
            className="flex-1"
          >
            <Zap />
            অর্ডার করুন
          </Button>
        </div>
      </div>
    </div>
  );
}
