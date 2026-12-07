"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ProductDetailClient from "@/components/modules/shop/ProductDetailClient";
import { Skeleton } from "@/components/ui/skeleton";

function ProductViewContent() {
  const params = useSearchParams();
  const slug = params.get("slug") || "";
  return <ProductDetailClient slug={slug} initialProduct={null} />;
}

export default function ProductViewFallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10">
          <Skeleton className="h-96 rounded-card" />
        </div>
      }
    >
      <ProductViewContent />
    </Suspense>
  );
}
