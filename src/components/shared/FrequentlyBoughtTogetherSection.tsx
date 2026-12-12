"use client";

import ProductCard from "@/components/shared/ProductCard";
import { useFrequentlyBoughtTogether } from "@/hooks/catalog.hook";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";

export function FrequentlyBoughtTogetherSection({
  productId,
}: {
  productId: string;
}) {
  const { t } = useTranslation();
  const recommendationsEnabled = useFeatureFlag("recommendations");

  const { data: res } = useFrequentlyBoughtTogether(
    { productId, limit: 4 },
    recommendationsEnabled && Boolean(productId),
  );
  const products = res?.data ?? [];

  if (!recommendationsEnabled || products.length === 0) {
    return null;
  }

  return (
    <section className="cv-auto container-page pt-12 md:pt-14">
      <h2 className="text-subtitle mb-5 text-foreground">
        {t("recommendations.fbtTitle")}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
