import { toBanglaDigits } from "@/lib/format";
import type { AvailabilityStatus, Product } from "@/types";

const BN_MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
] as const;

const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function getDhakaDateParts(value?: string | null): {
  year: number;
  month: number;
  day: number;
} | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const parts = formatter.formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  if (!year || !month || !day) return null;
  return { year, month, day };
}

export function getEffectiveAvailability(
  product?: Pick<
    Product,
    "availabilityStatus" | "effectiveAvailabilityStatus" | "seasonEndsAt"
  > | null,
): AvailabilityStatus {
  if (!product) return "AVAILABLE";
  const base =
    product.effectiveAvailabilityStatus ??
    product.availabilityStatus ??
    "AVAILABLE";
  if (
    base === "PRE_ORDER" &&
    product.seasonEndsAt &&
    !Number.isNaN(new Date(product.seasonEndsAt).getTime()) &&
    new Date(product.seasonEndsAt).getTime() <= Date.now()
  ) {
    return "OUT_OF_SEASON";
  }
  return base;
}

export function canOrderProduct(
  product?: Pick<
    Product,
    | "availabilityStatus"
    | "effectiveAvailabilityStatus"
    | "seasonEndsAt"
    | "canOrder"
    | "preOrderRemaining"
  > | null,
): boolean {
  if (!product) return false;
  const status = getEffectiveAvailability(product);
  if (status === "COMING_SOON" || status === "OUT_OF_SEASON") {
    return false;
  }
  if (typeof product.canOrder === "boolean") {
    return product.canOrder;
  }
  if (status === "PRE_ORDER") {
    return (
      product.preOrderRemaining === undefined ||
      product.preOrderRemaining === null ||
      product.preOrderRemaining > 0
    );
  }
  return true;
}

export function formatSingleDate(
  value: string | null | undefined,
  lang: "bn" | "en",
): string {
  const parts = getDhakaDateParts(value);
  if (!parts) return "";
  const monthLabel =
    lang === "bn" ? BN_MONTHS[parts.month - 1] : EN_MONTHS[parts.month - 1];
  const dayLabel =
    lang === "bn" ? toBanglaDigits(parts.day) : String(parts.day);
  return `${dayLabel} ${monthLabel}`;
}

export function formatDeliveryRange(
  from: string | null | undefined,
  to: string | null | undefined,
  lang: "bn" | "en",
): string {
  const start = getDhakaDateParts(from);
  const end = getDhakaDateParts(to);
  if (!start && !end) return "";
  if (start && !end) return formatSingleDate(from, lang);
  if (!start && end) return formatSingleDate(to, lang);
  if (!start || !end) return "";

  const sameDay =
    start.year === end.year &&
    start.month === end.month &&
    start.day === end.day;
  if (sameDay) {
    return formatSingleDate(from, lang);
  }

  const sameMonth = start.year === end.year && start.month === end.month;
  if (sameMonth) {
    const monthLabel =
      lang === "bn" ? BN_MONTHS[start.month - 1] : EN_MONTHS[start.month - 1];
    const d1 = lang === "bn" ? toBanglaDigits(start.day) : String(start.day);
    const d2 = lang === "bn" ? toBanglaDigits(end.day) : String(end.day);
    return `${d1}–${d2} ${monthLabel}`;
  }

  return `${formatSingleDate(from, lang)} – ${formatSingleDate(to, lang)}`;
}

export function toDateInputValue(value?: string | null): string {
  if (!value) return "";
  const parts = getDhakaDateParts(value);
  if (!parts) return "";
  const m = String(parts.month).padStart(2, "0");
  const d = String(parts.day).padStart(2, "0");
  return `${parts.year}-${m}-${d}`;
}
