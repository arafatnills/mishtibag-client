"use client";

import { ArrowRight, Gift } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import { BundlesFlashShowcase } from "@/components/shared/BundlesFlashShowcase";
import PageHero from "@/components/shared/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicOffers } from "@/hooks";
import { usePublicBundles, usePublicFlashSales } from "@/hooks/catalog.hook";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { formatBDT, toBanglaDigits } from "@/lib/format";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { useFeatureFlag } from "@/providers/site-config.provider";

function OffersContent() {
  const { getNumParam, setParams } = useUrlFilters();
  const page = getNumParam("page", 1, 1, 1000);
  const listTopRef = useRef<HTMLDivElement>(null);
  const bundlesFlashEnabled = useFeatureFlag("bundlesFlashSales");
  const flashQuery = usePublicFlashSales(bundlesFlashEnabled);
  const bundlesQuery = usePublicBundles(
    { page: 1, limit: 1 },
    bundlesFlashEnabled,
  );
  const hasFlashOrBundles =
    bundlesFlashEnabled &&
    ((flashQuery.data?.data?.items?.length ?? 0) > 0 ||
      (bundlesQuery.data?.data?.items?.length ?? 0) > 0);

  const { data, isLoading } = usePublicOffers({
    page,
    limit: PAGINATION_LIMITS.PUBLIC_OFFERS,
  });
  const offers = data?.data || [];
  const meta = data?.meta;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  return (
    <>
      <PageHero
        title="মিষ্টিব্যাগ কম্বো ও ফ্রি গিফট অফার"
        eyebrow="চলমান বিশেষ অফার"
        description="নির্দিষ্ট পরিমাণ পণ্য কার্টে যোগ করলেই সাথে পাচ্ছেন ফ্রি পণ্য — কোনো কুপন কোড ছাড়াই!"
        icon={<Gift className="size-6 text-primary" strokeWidth={1.75} />}
        crumbs={[{ label: "হোম", href: "/" }, { label: "অফার" }]}
      />

      <div
        ref={listTopRef}
        className="container-page section-y scroll-mt-20 space-y-12"
      >
        <BundlesFlashShowcase />
        {isLoading && offers.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-52 rounded-card" />
            <Skeleton className="h-52 rounded-card" />
          </div>
        ) : offers.length === 0 ? (
          hasFlashOrBundles ? null : (
            <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-border bg-brand-green-tint px-6 py-16 text-center">
              <span className="flex size-16 items-center justify-center rounded-full border border-border bg-white text-primary">
                <Gift className="size-8" strokeWidth={1.75} />
              </span>
              <p className="text-xl leading-snug font-bold text-foreground">
                বর্তমানে কোনো বিশেষ অফার নেই
              </p>
              <Button asChild size="lg">
                <Link href="/shop">সব পণ্য দেখুন</Link>
              </Button>
            </div>
          )
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="flex flex-col items-center gap-5 rounded-card border border-border bg-white p-5 transition-colors hover:border-primary sm:flex-row sm:p-6"
                >
                  <div className="relative size-36 shrink-0 overflow-hidden rounded-xl border border-border bg-brand-green-tint sm:size-40">
                    <Image
                      src={optimizeImageUrl(
                        offer.product?.images?.[0]?.url,
                        400,
                      )}
                      alt={offer.product?.nameBn || offer.title}
                      fill
                      loading="lazy"
                      sizes="160px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-2.5 text-center sm:text-left">
                    <Badge variant="offer" className="gap-1.5">
                      <Gift strokeWidth={1.75} />
                      {toBanglaDigits(offer.buyQuantity)}টি নিলে{" "}
                      {toBanglaDigits(offer.freeQuantity)}টি ফ্রি
                    </Badge>
                    <h2 className="text-xl leading-snug font-bold text-foreground">
                      {offer.title}
                    </h2>
                    {offer.description && (
                      <p className="text-base leading-relaxed text-muted-foreground">
                        {offer.description}
                      </p>
                    )}
                    {offer.product && (
                      <p className="text-lg leading-snug font-bold text-primary">
                        মূল্য: {formatBDT(offer.product.effectivePrice)}
                      </p>
                    )}
                    <div className="pt-1">
                      <Button asChild>
                        <Link href={`/products/${offer.product?.slug || ""}`}>
                          অফারটি দেখুন ও অর্ডার করুন
                          <ArrowRight strokeWidth={1.75} />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <PaginationNav
              page={meta?.page ?? page}
              totalPages={meta?.totalPages ?? 0}
              scrollTargetRef={listTopRef}
            />
          </div>
        )}
      </div>
    </>
  );
}

export default function OffersPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-12">
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <OffersContent />
    </Suspense>
  );
}
