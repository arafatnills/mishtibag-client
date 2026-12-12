"use client";

import { Gift, Plus, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { calculateOfferProgress, getOfferUnitLabel } from "@/lib/offerProgress";
import { cn } from "@/lib/utils";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { Offer, UnitType } from "@/types";

export interface OfferProgressBarProps {
  offers: Offer[] | undefined;
  variantId?: string | null;
  quantity: number;
  unitType?: UnitType;
  variantName?: string | null;
  stock?: number;
  onAddMore?: (delta: number) => void;
  compact?: boolean;
  className?: string;
}

export function OfferProgressBar({
  offers,
  variantId,
  quantity,
  unitType,
  variantName,
  stock,
  onAddMore,
  compact = false,
  className,
}: OfferProgressBarProps) {
  const { t, lang, formatNumber } = useTranslation();
  const progressBarEnabled = useFeatureFlag("progressBar");

  const progress = calculateOfferProgress({
    offers,
    variantId,
    paidQuantity: quantity,
    stock,
  });

  if (!progressBarEnabled || !progress) return null;

  const unit = getOfferUnitLabel(unitType, variantName, lang);
  const remainingStr = formatNumber(progress.remainingToNext);
  const freeStr = formatNumber(progress.nextFreeAmount);
  const earnedStr = formatNumber(progress.freeEarned);
  const percent = Math.round(progress.progressFraction * 100);

  const primaryLabel = progress.justEarned
    ? t("offer.progress.earned", { earned: earnedStr, unit })
    : t("offer.progress.needMore", {
        remaining: remainingStr,
        free: freeStr,
        unit,
      });

  const nextGoalLabel = progress.justEarned
    ? t("offer.progress.nextGoal", {
        remaining: remainingStr,
        free: freeStr,
        unit,
      })
    : null;

  if (compact) {
    return (
      <div
        className={cn(
          "mt-2 space-y-1.5 rounded-xl border border-border bg-brand-green-tint px-3 py-2",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-2 text-xs leading-snug font-semibold text-foreground">
          <span className="truncate">{primaryLabel}</span>
          <Gift className="size-3.5 shrink-0 text-primary" strokeWidth={1.75} />
        </div>
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={primaryLabel}
          className="h-1.5 w-full overflow-hidden rounded-full bg-brand-mint"
        >
          <div
            style={{ transform: `scaleX(${progress.progressFraction})` }}
            className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-200 ease-out motion-reduce:transition-none"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "space-y-2.5 rounded-card border border-border bg-brand-green-tint p-3.5",
        progress.justEarned && "border-primary/25 bg-brand-mint/50",
        className,
      )}
    >
      <div className="flex min-h-6 items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p
            className={cn(
              "text-sm leading-snug font-semibold",
              progress.justEarned ? "text-primary" : "text-foreground",
            )}
          >
            {primaryLabel}
          </p>
          {nextGoalLabel && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {nextGoalLabel}
            </p>
          )}
        </div>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-white">
          <Gift className="size-4 text-primary" strokeWidth={1.75} />
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={primaryLabel}
          className="h-2 flex-1 overflow-hidden rounded-full bg-brand-mint"
        >
          <div
            style={{ transform: `scaleX(${progress.progressFraction})` }}
            className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-200 ease-out motion-reduce:transition-none"
          />
        </div>
        <span className="min-w-9 text-right text-xs font-bold tabular-nums text-foreground">
          {formatNumber(percent)}%
        </span>
      </div>

      {onAddMore && (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {progress.canAddMore ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onAddMore(progress.remainingToNext)}
              className="min-h-9 text-xs font-semibold"
            >
              <Plus className="size-3.5" strokeWidth={1.75} />
              {t("offer.progress.addMoreBtn", {
                remaining: remainingStr,
                unit,
              })}
            </Button>
          ) : (
            <p className="text-xs font-medium text-muted-foreground">
              {t("offer.progress.limitedStock")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function FreeDeliveryProgressHint({
  subtotal,
  threshold,
  className,
}: {
  subtotal: number;
  threshold?: number | null;
  className?: string;
}) {
  const { t, formatPrice } = useTranslation();
  const progressBarEnabled = useFeatureFlag("progressBar");
  if (!progressBarEnabled || !threshold || threshold <= 0) return null;

  const remaining = Math.max(0, Math.round(threshold - subtotal));
  const unlocked = remaining === 0;
  const fraction = Math.min(1, Math.max(0, subtotal / threshold));
  const label = unlocked
    ? t("offer.progress.freeDeliveryUnlocked")
    : t("offer.progress.freeDeliveryHint", { amount: formatPrice(remaining) });

  return (
    <div
      className={cn(
        "space-y-1.5 rounded-xl border border-border bg-brand-green-tint px-3 py-2.5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-primary">
        <span className="flex items-center gap-1.5">
          <Truck className="size-3.5 shrink-0" strokeWidth={1.75} />
          {label}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={Math.round(fraction * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-1.5 w-full overflow-hidden rounded-full bg-brand-mint"
      >
        <div
          style={{ transform: `scaleX(${fraction})` }}
          className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-200 ease-out motion-reduce:transition-none"
        />
      </div>
    </div>
  );
}
