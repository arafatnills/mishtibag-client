"use client";

import { useEffect, useState } from "react";
import ProductCard from "@/components/shared/ProductCard";
import { useValidateRecentlyViewed } from "@/hooks/catalog.hook";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";

const STORAGE_KEY = "mishtibag_recent_products_v1";
const MAX_RECENT = 10;

export function getRecentlyViewedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is string => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x),
    );
  } catch {
    return [];
  }
}

export function recordRecentlyViewedProduct(productId: string) {
  if (typeof window === "undefined" || !productId) return;
  try {
    const existing = getRecentlyViewedIds().filter((id) => id !== productId);
    const updated = [productId, ...existing].slice(0, MAX_RECENT);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("mishtibag-recent-updated"));
  } catch {
    // Ignore storage errors cleanly
  }
}

export function RecentlyViewedSection({
  excludeProductId,
  maxShow = 4,
}: {
  excludeProductId?: string;
  maxShow?: number;
}) {
  const { t } = useTranslation();
  const recommendationsEnabled = useFeatureFlag("recommendations");
  const [recentIds, setRecentIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => {
      const list = getRecentlyViewedIds().filter(
        (id) => id !== excludeProductId,
      );
      setRecentIds(list.slice(0, maxShow + 2));
    };
    sync();
    window.addEventListener("mishtibag-recent-updated", sync);
    return () => window.removeEventListener("mishtibag-recent-updated", sync);
  }, [excludeProductId, maxShow]);

  const { data: res } = useValidateRecentlyViewed(
    recentIds,
    recommendationsEnabled && recentIds.length > 0,
  );
  const products = (res?.data ?? [])
    .filter((p) => p.id !== excludeProductId)
    .slice(0, maxShow);

  if (!recommendationsEnabled || products.length === 0) {
    return null;
  }

  return (
    <section className="cv-auto container-page pt-10 md:pt-12">
      <h2 className="text-subtitle mb-5 text-foreground">
        {t("recommendations.recentlyViewed")}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
