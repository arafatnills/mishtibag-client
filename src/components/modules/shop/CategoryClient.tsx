"use client";

import { PackageSearch } from "lucide-react";
import Link from "next/link";
import PageHero from "@/components/shared/PageHero";
import ProductCard from "@/components/shared/ProductCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategoryBySlug, usePublicProducts } from "@/hooks";
import type { Category, Product } from "@/types";

export default function CategoryClient({
  slug,
  initialCategory,
  initialProducts,
}: {
  slug: string;
  initialCategory: Category | null;
  initialProducts: Product[];
}) {
  const { data: catRes } = useCategoryBySlug(slug);
  const { data: prodRes, isLoading } = usePublicProducts({
    category: slug,
    limit: 50,
  });

  const category = catRes?.data || initialCategory;
  const products =
    prodRes?.data && prodRes.data.length > 0 ? prodRes.data : initialProducts;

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

      <div className="container-page py-8 md:py-12">
        {isLoading && initialProducts.length === 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={`cat-sk-${i}`} className="h-80" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border bg-muted px-6 py-16 text-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-white text-primary shadow-soft">
              <PackageSearch className="size-9" />
            </span>
            <p className="text-xl leading-snug font-bold">
              এই ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি
            </p>
            <Button asChild variant="outline">
              <Link href="/shop">সব পণ্য দেখুন</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
