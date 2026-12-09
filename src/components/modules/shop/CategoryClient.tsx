"use client";

import { PackageSearch } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import PageHero from "@/components/shared/PageHero";
import ProductCard from "@/components/shared/ProductCard";
import { Button } from "@/components/ui/button";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategoryBySlug, usePublicProducts } from "@/hooks";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import type { Category, Product } from "@/types";

function CategoryProductsContent({
  slug,
  initialCategory,
  initialProducts,
}: {
  slug: string;
  initialCategory: Category | null;
  initialProducts: Product[];
}) {
  const { getNumParam, getEnumParam, setParams } = useUrlFilters();
  const page = getNumParam("page", 1, 1, 1000);
  const availability = getEnumParam<
    "all" | "available" | "preorder" | "comingsoon" | "outofseason"
  >(
    "availability",
    ["all", "available", "preorder", "comingsoon", "outofseason"],
    "all",
  );
  const setAvailability = (
    v: "all" | "available" | "preorder" | "comingsoon" | "outofseason",
  ) => setParams({ availability: v }, { defaults: { availability: "all" } });
  const listTopRef = useRef<HTMLDivElement>(null);

  const { data: catRes } = useCategoryBySlug(slug);
  const { data: prodRes, isLoading } = usePublicProducts({
    category: slug,
    availability: availability !== "all" ? availability : undefined,
    page,
    limit: PAGINATION_LIMITS.CATEGORY_PRODUCTS,
  });

  const category = catRes?.data || initialCategory;
  const fallbackFirstPage =
    availability === "all"
      ? initialProducts.slice(0, PAGINATION_LIMITS.CATEGORY_PRODUCTS)
      : [];
  const products =
    prodRes?.data !== undefined
      ? prodRes.data
      : page === 1
        ? fallbackFirstPage
        : [];
  const meta = prodRes?.meta;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  const { t } = useTranslation();

  return (
    <>
      <PageHero
        title={category?.nameBn || slug}
        eyebrow={category?.nameEn}
        description={category?.description || undefined}
        crumbs={[
          { label: "হোম", href: "/" },
          { label: "সব পণ্য", href: "/shop" },
          { label: category?.nameBn || slug },
        ]}
      />

      <div
        ref={listTopRef}
        className="container-page scroll-mt-20 py-8 md:py-12"
      >
        {/* Availability filter chips */}
        <div className="mb-6 flex flex-wrap gap-2">
          {(
            [
              { value: "all", label: t("availability.filter.all") },
              { value: "available", label: t("availability.filter.available") },
              { value: "preorder", label: t("availability.filter.preorder") },
            ] as const
          ).map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => setAvailability(chip.value)}
              className={cn(
                "min-h-10 shrink-0 rounded-full border px-4 py-1.5 text-sm leading-relaxed font-semibold transition-colors",
                availability === chip.value
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-white text-foreground hover:border-primary hover:bg-brand-green-tint hover:text-primary",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
        {isLoading && products.length === 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {["csk1", "csk2", "csk3", "csk4"].map((k) => (
              <div
                key={k}
                className="flex flex-col overflow-hidden rounded-card border border-border bg-white"
              >
                <Skeleton className="aspect-square w-full rounded-none" />
                <div className="space-y-2.5 p-3.5 sm:p-4">
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-6 w-1/2" />
                  <Skeleton className="h-4 w-1/4" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-border bg-brand-green-tint px-6 py-16 text-center">
            <span className="flex size-16 items-center justify-center rounded-full border border-border bg-white text-primary">
              <PackageSearch className="size-8" strokeWidth={1.75} />
            </span>
            <p className="text-xl leading-snug font-bold">
              এই ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি
            </p>
            <Button asChild variant="outline">
              <Link href="/shop">সব পণ্য দেখুন</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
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

export default function CategoryClient(props: {
  slug: string;
  initialCategory: Category | null;
  initialProducts: Product[];
}) {
  return (
    <Suspense
      fallback={
        <div className="container-page py-12">
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <CategoryProductsContent {...props} />
    </Suspense>
  );
}
