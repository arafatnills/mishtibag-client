"use client";

import { Cookie } from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { useTrackingConsent } from "@/lib/meta/consent";

export default function ConsentBanner() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { isBannerOpen, accept, decline } = useTrackingConsent();

  if (!isBannerOpen || pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <aside
      aria-label={t("consent.title")}
      className="no-print fixed inset-x-0 bottom-3 z-40 px-3 lg:bottom-4 lg:px-6"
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
              {t("consent.message")}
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
