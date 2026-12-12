"use client";

import { Cookie } from "lucide-react";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { usePublishBottomBarHeight } from "@/lib/bottomBarMetrics";
import { useTranslation } from "@/lib/i18n";
import { useTrackingConsent } from "@/lib/meta/consent";
import { useSiteConfig } from "@/providers/site-config.provider";

export default function ConsentBanner() {
  const pathname = usePathname();
  const { t, pick } = useTranslation();
  const { config, siteStatus } = useSiteConfig();
  const { isBannerOpen, accept, decline } = useTrackingConsent();
  const bannerRef = useRef<HTMLElement | null>(null);
  const visible =
    isBannerOpen &&
    !siteStatus.suspended &&
    config.siteEnabled &&
    !pathname.startsWith("/admin");
  const isDefaultBrand = (config.shopNameEn || "Mishtibag") === "Mishtibag";
  const consentBody = isDefaultBrand
    ? t("consent.message")
    : t("consent.message")
        .replace(/Mishtibag/g, pick(config.shopName, config.shopNameEn))
        .replace(/মিষ্টিবাগ/g, config.shopName);

  usePublishBottomBarHeight("consent-banner", bannerRef, visible, 12);

  if (!visible) {
    return null;
  }

  return (
    <aside
      ref={bannerRef}
      aria-label={t("consent.title")}
      style={{
        bottom:
          "calc(var(--sticky-bar-height, 0px) + env(safe-area-inset-bottom, 0px) + 12px)",
      }}
      className="no-print fixed inset-x-0 z-(--z-consent) px-3 lg:px-6"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-3 rounded-card border border-border bg-white p-4 shadow-float sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-primary">
            <Cookie className="size-5" strokeWidth={1.75} />
          </span>
          <div className="space-y-0.5">
            <p className="text-sm leading-snug font-bold text-foreground">
              {t("consent.title")}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {consentBody}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={decline}
            className="min-h-11 sm:min-h-9"
          >
            {t("consent.decline")}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={accept}
            className="min-h-11 sm:min-h-9"
          >
            {t("consent.accept")}
          </Button>
        </div>
      </div>
    </aside>
  );
}
