"use client";

import { Clock, Flame } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface FlashSaleCountdownProps {
  endsAt: string;
  serverTime?: string;
  compact?: boolean;
  className?: string;
}

function pad2(n: number) {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

export function FlashSaleCountdown({
  endsAt,
  serverTime,
  compact = false,
  className,
}: FlashSaleCountdownProps) {
  const { t, formatNumber } = useTranslation();

  const [offsetMs] = useState(() => {
    if (!serverTime) return 0;
    const srv = Date.parse(serverTime);
    return Number.isNaN(srv) ? 0 : srv - Date.now();
  });

  const targetMs = Date.parse(endsAt);
  const [remainingMs, setRemainingMs] = useState(() =>
    Number.isNaN(targetMs)
      ? 0
      : Math.max(0, targetMs - (Date.now() + offsetMs)),
  );

  useEffect(() => {
    if (Number.isNaN(targetMs)) return;
    const update = () => {
      const serverNow = Date.now() + offsetMs;
      setRemainingMs(Math.max(0, targetMs - serverNow));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [targetMs, offsetMs]);

  if (Number.isNaN(targetMs)) return null;

  if (remainingMs <= 0) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground",
          className,
        )}
      >
        <Clock className="size-3" />
        {t("bundlesFlash.ended")}
      </span>
    );
  }

  const totalSecs = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSecs / 86400);
  const hours = Math.floor((totalSecs % 86400) / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  const formattedClock =
    days > 0
      ? `${formatNumber(days)}d ${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`
      : `${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;

  return (
    <span
      className={cn(
        "inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-lg border border-destructive/30 bg-brand-red-tint font-bold tabular-nums text-destructive whitespace-nowrap",
        compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs sm:text-sm",
        className,
      )}
    >
      <Flame className={compact ? "size-3 shrink-0" : "size-3.5 shrink-0"} />
      <span>{t("bundlesFlash.endsIn")}:</span>
      <span className="font-mono tracking-tight">{formattedClock}</span>
    </span>
  );
}
