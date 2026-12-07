"use client";

import { Gift, Plus, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { calculateOfferProgress, getOfferUnitLabel } from "@/lib/offerProgress";
import { cn } from "@/lib/utils";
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

  const progress = calculateOfferProgress({
    offers,
    variantId,
    paidQuantity: quantity,
    stock,
  });

  if (!progress) return null;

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
          "mt-2 space-y-1.5 rounded-xl border border-secondary/20 bg-brand-mango-tint/45 px-2.5 py-2",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-2 text-xs leading-snug font-semibold text-foreground">
          <span className="truncate">{primaryLabel}</span>
          <Gift className="size-3.5 shrink-0 text-brand-honey" />
        </div>
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={primaryLabel}
          className="h-1.5 w-full overflow-hidden rounded-full bg-brand-cream ring-1 ring-border/70"
        >
          <div
            style={{ transform: `scaleX(${progress.progressFraction})` }}
            className="h-full w-full origin-left rounded-full bg-secondary transition-transform duration-300 ease-out motion-reduce:transition-none"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "space-y-2.5 rounded-2xl border p-3.5",
        progress.justEarned
          ? "border-secondary/25 bg-brand-green-tint/70"
          : "border-brand-honey/40 bg-brand-mango-tint/60",
        className,
      )}
    >
      <div className="flex min-h-6 items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p
            className={cn(
              "text-sm leading-snug font-bold",
              progress.justEarned ? "text-secondary" : "text-brand-gur",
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
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white shadow-xs ring-1 ring-border/60">
          <Gift className="size-4 text-brand-mango" />
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={primaryLabel}
          className="h-2.5 flex-1 overflow-hidden rounded-full bg-brand-cream ring-1 ring-border/70"
        >
          <div
            style={{ transform: `scaleX(${progress.progressFraction})` }}
            className="h-full w-full origin-left rounded-full bg-secondary transition-transform duration-300 ease-out motion-reduce:transition-none"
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
              className="min-h-9 border-secondary bg-white text-xs font-bold text-secondary hover:bg-secondary hover:text-white active:scale-[0.98]"
            >
              <Plus className="size-3.5" />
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
  if (!threshold || threshold <= 0) return null;

  const remaining = Math.max(0, Math.round(threshold - subtotal));
  const unlocked = remaining === 0;
  const fraction = Math.min(1, Math.max(0, subtotal / threshold));
  const label = unlocked
    ? t("offer.progress.freeDeliveryUnlocked")
    : t("offer.progress.freeDeliveryHint", { amount: formatPrice(remaining) });

  return (
    <div
      className={cn(
        "space-y-1.5 rounded-xl border border-secondary/20 bg-brand-green-tint/50 px-3 py-2.5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-secondary">
        <span className="flex items-center gap-1.5">
          <Truck className="size-3.5 shrink-0" />
          {label}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={Math.round(fraction * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-1.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-border/70"
      >
        <div
          style={{ transform: `scaleX(${fraction})` }}
          className="h-full w-full origin-left rounded-full bg-secondary transition-transform duration-300 ease-out motion-reduce:transition-none"
        />
      </div>
    </div>
  );
}
