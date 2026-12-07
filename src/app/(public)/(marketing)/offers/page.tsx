"use client";

import { ArrowRight, Gift, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import PageHero from "@/components/shared/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicOffers } from "@/hooks";
import { formatBDT, toBanglaDigits } from "@/lib/format";
import { optimizeImageUrl } from "@/lib/imageUrl";

export default function OffersPage() {
  const { data, isLoading } = usePublicOffers();
  const offers = data?.data || [];

  return (
    <>
      <PageHero
        title="মিষ্টিব্যাগ কম্বো ও ফ্রি গিফট অফার"
        eyebrow="চলমান বিশেষ অফার"
        description="নির্দিষ্ট পরিমাণ পণ্য কার্টে যোগ করলেই সাথে পাচ্ছেন ফ্রি পণ্য — কোনো কুপন কোড ছাড়াই!"
        icon={<Gift className="size-7 text-primary" />}
        crumbs={[{ label: "হোম", href: "/" }, { label: "অফার" }]}
      />

      <div className="container-page section-y">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Skeleton className="h-56 rounded-3xl" />
            <Skeleton className="h-56 rounded-3xl" />
          </div>
        ) : offers.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border bg-muted px-6 py-16 text-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-white text-primary shadow-soft">
              <Sparkles className="size-9" />
            </span>
            <p className="text-xl leading-snug font-bold text-foreground">
              বর্তমানে কোনো বিশেষ অফার নেই
            </p>
            <Button asChild size="lg">
              <Link href="/shop">সব পণ্য দেখুন</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="card-hover-lift group flex flex-col items-center gap-5 rounded-3xl border border-border bg-white p-6 shadow-soft sm:flex-row"
              >
                <div className="relative size-36 shrink-0 overflow-hidden rounded-2xl bg-muted ring-1 ring-border sm:size-40">
                  <Image
                    src={optimizeImageUrl(offer.product?.images?.[0]?.url, 400)}
                    alt={offer.product?.nameBn || offer.title}
                    fill
                    loading="lazy"
                    sizes="160px"
                    className="card-img-zoom object-cover"
                  />
                </div>
                <div className="flex-1 space-y-3 text-center sm:text-left">
                  <Badge variant="success" className="gap-1.5">
                    <Gift />
                    {toBanglaDigits(offer.buyQuantity)}টি নিলে{" "}
                    {toBanglaDigits(offer.freeQuantity)}টি ফ্রি
                  </Badge>
                  <h2 className="text-xl leading-snug font-extrabold text-foreground">
                    {offer.title}
                  </h2>
                  {offer.description && (
                    <p className="text-base leading-relaxed text-muted-foreground">
                      {offer.description}
                    </p>
                  )}
                  {offer.product && (
                    <p className="text-lg leading-snug font-extrabold text-primary">
                      মূল্য: {formatBDT(offer.product.effectivePrice)}
                    </p>
                  )}
                  <div className="pt-1">
                    <Button asChild>
                      <Link href={`/products/${offer.product?.slug || ""}`}>
                        অফারটি দেখুন ও অর্ডার করুন
                        <ArrowRight />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
