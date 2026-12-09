"use client";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  MapPin,
  PackageSearch,
  Search,
  Sparkles,
  Truck,
  User,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import PageHero from "@/components/shared/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useTrackOrder, useTrackOrderCourierSteps } from "@/hooks";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { formatDeliveryRange } from "@/lib/availability";
import {
  formatBDT,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  toBanglaDigits,
} from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import type { OrderStatus, PublicTrackedOrder } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

function normalizePhoneInput(raw: string): string {
  const cleaned = raw.trim().replace(/[\s-]/g, "");
  if (cleaned.startsWith("+880") && cleaned.length === 14) {
    return cleaned.slice(3);
  }
  if (cleaned.startsWith("880") && cleaned.length === 13) {
    return cleaned.slice(2);
  }
  return cleaned;
}

function normalizeOrderIdInput(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, "");
  const match = /^MB-?(\d{4})-?(\d{1,6})$/.exec(cleaned);
  if (match) {
    return `MB-${match[1]}-${match[2].padStart(6, "0")}`;
  }
  return cleaned;
}

const PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "অপেক্ষমাণ (Pending)" },
  { status: "CONFIRMED", label: "নিশ্চিত (Confirmed)" },
  { status: "PROCESSING", label: "প্যাকেজিং (Processing)" },
  { status: "SHIPPED", label: "পাঠানো হয়েছে (Shipped)" },
  { status: "DELIVERED", label: "ডেলিভারি সম্পন্ন (Delivered)" },
];

function OrderTimeline({ order }: { order: PublicTrackedOrder }) {
  const isTerminalNegative =
    order.orderStatus === "CANCELLED" || order.orderStatus === "RETURNED";
  const historyMap = new Map<OrderStatus, string>();
  for (const h of order.statusHistory || []) {
    if (h.orderStatus) {
      historyMap.set(h.orderStatus, h.createdAt);
    }
  }

  const currentIdx = PROGRESS_STEPS.findIndex(
    (s) => s.status === order.orderStatus,
  );

  return (
    <div className="space-y-4">
      <h3 className="text-base leading-snug font-bold text-foreground">
        অর্ডার স্ট্যাটাস টাইমলাইন
      </h3>

      {!isTerminalNegative ? (
        <ol className="relative space-y-4 pl-2 before:absolute before:top-3 before:bottom-3 before:left-[1.2rem] before:w-px before:bg-border">
          {PROGRESS_STEPS.map((step, idx) => {
            const completed = currentIdx >= idx;
            const dateStr = historyMap.get(step.status);
            return (
              <li key={step.status} className="relative flex items-start gap-3">
                <span
                  className={cn(
                    "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                    completed
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-white text-muted-foreground",
                  )}
                >
                  {completed ? (
                    <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
                  ) : (
                    toBanglaDigits(idx + 1)
                  )}
                </span>
                <div className="min-w-0 space-y-0.5 pt-0.5">
                  <p
                    className={cn(
                      "text-sm leading-snug font-semibold",
                      completed ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {step.label}
                  </p>
                  {dateStr && (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {new Date(dateStr).toLocaleDateString("bn-BD")}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="rounded-xl border border-brand-red-border bg-brand-red-tint p-4 text-sm font-semibold text-destructive">
          বর্তমান অবস্থা: {ORDER_STATUS_LABELS[order.orderStatus].bn}
        </div>
      )}

      {/* Detailed status updates */}
      {order.statusHistory && order.statusHistory.length > 0 && (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-xs font-semibold text-muted-foreground">
            বিস্তারিত আপডেট
          </p>
          <div className="space-y-2.5">
            {order.statusHistory.map((step) => (
              <div
                key={step.id}
                className="flex items-start gap-2.5 text-sm leading-relaxed"
              >
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  strokeWidth={1.75}
                />
                <div>
                  <p className="font-medium text-foreground">
                    {step.note ||
                      (step.orderStatus
                        ? ORDER_STATUS_LABELS[step.orderStatus].bn
                        : "আপডেট")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(step.createdAt).toLocaleString("bn-BD")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TrackedOrderCard({
  order,
  isHighlighted,
}: {
  order: PublicTrackedOrder;
  isHighlighted: boolean;
}) {
  const { t, lang } = useTranslation();
  const [copiedCode, setCopiedCode] = useState(false);
  const [showCourierSteps, setShowCourierSteps] = useState(false);

  const { data: courierStepsRes, isFetching: isFetchingSteps } =
    useTrackOrderCourierSteps(
      { orderNumber: order.orderNumber },
      Boolean(order.courier) && showCourierSteps,
    );

  const handleCopyTrackingCode = async () => {
    if (!order.courier?.trackingCode) return;
    try {
      await navigator.clipboard.writeText(order.courier.trackingCode);
      setCopiedCode(true);
      toast.success(t("admin.courier.copied"));
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      toast.error(t("common.error"));
    }
  };

  const deliveryWindowLabel = order.isPreOrder
    ? formatDeliveryRange(
        order.expectedDeliveryFrom,
        order.expectedDeliveryTo,
        lang,
      )
    : "";
  const paymentMessage =
    order.paymentMethod === "BKASH" &&
    order.paymentStatus === "PENDING_VERIFICATION"
      ? "পেমেন্ট ভেরিফিকেশনের জন্য অপেক্ষমাণ"
      : PAYMENT_STATUS_LABELS[order.paymentStatus].bn;

  return (
    <article
      className={cn(
        "space-y-5 rounded-card border bg-white p-5 sm:p-7",
        isHighlighted ? "border-primary" : "border-border",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-xl font-bold text-primary sm:text-2xl">
              {order.orderNumber}
            </h2>
            {order.isPreOrder && (
              <Badge className="border border-[#F2A516]/40 bg-[#FEF6E6] text-[#9A6506]">
                {t("availability.PRE_ORDER")}
              </Badge>
            )}
            {isHighlighted && (
              <Badge variant="soft" className="gap-1">
                <Sparkles className="size-3" strokeWidth={1.75} />
                চিহ্নিত অর্ডার
              </Badge>
            )}
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            অর্ডারের তারিখ: {new Date(order.createdAt).toLocaleString("bn-BD")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge
            variant="plain"
            className={ORDER_STATUS_LABELS[order.orderStatus].color}
          >
            {ORDER_STATUS_LABELS[order.orderStatus].bn}
          </Badge>
          <Badge
            variant="plain"
            className={PAYMENT_STATUS_LABELS[order.paymentStatus].color}
          >
            {order.paymentMethod === "BKASH" ? "bKash" : "COD"} ·{" "}
            {paymentMessage}
          </Badge>
        </div>
      </div>

      {/* Masked public summary */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-brand-green-tint p-4 text-sm leading-relaxed sm:grid-cols-2">
        <div className="flex items-center gap-2.5">
          <User className="size-4 shrink-0 text-primary" strokeWidth={1.75} />
          <span>
            {order.customerName} ({order.phone})
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <MapPin className="size-4 shrink-0 text-primary" strokeWidth={1.75} />
          <span>
            {order.thanaName}, {order.districtName}
          </span>
        </div>
        {deliveryWindowLabel && (
          <div className="sm:col-span-2 rounded-lg border border-[#F2A516]/40 bg-[#FEF6E6] px-3 py-1.5 font-medium text-[#9A6506]">
            {t("availability.expectedDelivery")}: {deliveryWindowLabel}
          </div>
        )}
      </div>

      <OrderTimeline order={order} />

      {order.courier && (
        <div className="space-y-3 rounded-xl border border-border bg-brand-green-tint/70 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-foreground">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-mint text-primary">
                <Truck className="size-4" strokeWidth={1.75} />
              </span>
              <span>{t("tracking.courier.provider")}</span>
            </div>
            <Badge
              variant="plain"
              className="border-primary/20 bg-brand-mint text-primary"
            >
              {lang === "en"
                ? order.courier.statusLabelEn
                : order.courier.statusLabelBn}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 py-2">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {t("tracking.courier.trackingCode")}
              </p>
              <p className="font-mono text-sm font-bold text-primary">
                {order.courier.trackingCode}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleCopyTrackingCode}
              aria-label={t("tracking.courier.copyCode")}
              className="gap-1.5"
            >
              {copiedCode ? (
                <Check className="size-4 text-primary" strokeWidth={1.75} />
              ) : (
                <Copy className="size-4" strokeWidth={1.75} />
              )}
              {copiedCode ? t("admin.courier.copied") : t("admin.courier.copy")}
            </Button>
          </div>

          <div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isFetchingSteps}
              onClick={() => setShowCourierSteps((v) => !v)}
              className="gap-1.5"
            >
              <Clock className="size-4" strokeWidth={1.75} />
              {isFetchingSteps
                ? t("tracking.courier.loadingSteps")
                : t("tracking.courier.loadSteps")}
            </Button>

            {showCourierSteps && !isFetchingSteps && (
              <div className="mt-3 space-y-2 rounded-lg border border-border bg-white p-3">
                <p className="text-xs font-semibold text-muted-foreground">
                  {t("tracking.courier.stepsTitle")}
                </p>
                {(courierStepsRes?.data?.steps?.length ?? 0) === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {t("tracking.courier.noSteps")}
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {courierStepsRes?.data.steps.map((step, idx) => (
                      <li
                        key={`${step.stage}-${idx}`}
                        className="flex items-start justify-between gap-2 border-b border-border/50 pb-1.5 text-xs last:border-none last:pb-0"
                      >
                        <span className="font-medium text-foreground">
                          {lang === "en" ? step.labelEn : step.labelBn}
                        </span>
                        {step.time && (
                          <span className="shrink-0 text-muted-foreground">
                            {new Date(step.time).toLocaleString("bn-BD")}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <Separator className="bg-border" />

      {/* Items & Totals */}
      <div className="space-y-3 text-base leading-relaxed">
        <h3 className="text-base leading-snug font-bold text-foreground">
          পণ্যসমূহ
        </h3>
        <div className="space-y-2">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base"
            >
              <div>
                <span className="font-semibold text-foreground">
                  {item.productNameBn}
                </span>
                {item.variantName ? ` (${item.variantName})` : ""} ×{" "}
                {toBanglaDigits(item.quantity)}
                {item.freeQuantity > 0 && (
                  <Badge variant="success" className="ml-2">
                    <Gift />+{toBanglaDigits(item.freeQuantity)}টি ফ্রি
                  </Badge>
                )}
              </div>
              <span className="font-bold text-foreground">
                {formatBDT(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>

        <Separator className="bg-border" />

        <div className="space-y-1 text-sm sm:text-base">
          <div className="flex justify-between text-muted-foreground">
            <span>সাবটোটাল</span>
            <span>{formatBDT(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between font-medium text-primary">
              <span>ডিসকাউন্ট</span>
              <span>-{formatBDT(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-muted-foreground">
            <span>ডেলিভারি চার্জ</span>
            <span>{formatBDT(order.deliveryCharge)}</span>
          </div>
          <div className="flex justify-between pt-2 text-lg font-bold text-foreground">
            <span>সর্বমোট</span>
            <span className="text-2xl text-primary">
              {formatBDT(order.grandTotal)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { getNumParam, setParams } = useUrlFilters();
  const urlPage = getNumParam("page", 1, 1, 1000);
  const resultsTopRef = useRef<HTMLDivElement>(null);

  const rawUrlOrder = (
    searchParams.get("orderNumber") ||
    searchParams.get("order") ||
    ""
  ).trim();
  const rawUrlPhone = (searchParams.get("phone") || "").trim();

  const [orderNumber, setOrderNumber] = useState(rawUrlOrder);
  const [phone, setPhone] = useState(rawUrlPhone);
  const [validationError, setValidationError] = useState<string | null>(null);

  const urlNormalizedOrder = rawUrlOrder
    ? normalizeOrderIdInput(rawUrlOrder)
    : undefined;
  const urlNormalizedPhone = rawUrlPhone
    ? normalizePhoneInput(rawUrlPhone)
    : undefined;

  const isUrlOrderValid =
    !urlNormalizedOrder || /^MB-\d{4}-\d{6}$/.test(urlNormalizedOrder);
  const isUrlPhoneValid =
    !urlNormalizedPhone || BD_PHONE_REGEX.test(urlNormalizedPhone);

  const submitted =
    (urlNormalizedOrder || urlNormalizedPhone) &&
    isUrlOrderValid &&
    isUrlPhoneValid
      ? {
          orderNumber: urlNormalizedOrder,
          phone: urlNormalizedPhone,
        }
      : null;

  useEffect(() => {
    setOrderNumber(rawUrlOrder);
    setPhone(rawUrlPhone);
    if (urlNormalizedOrder && !/^MB-\d{4}-\d{6}$/.test(urlNormalizedOrder)) {
      setValidationError(
        "সঠিক অর্ডার আইডি লিখুন (যেমন: MB-2026-000001 অথবা MB2026000001)।",
      );
    } else if (urlNormalizedPhone && !BD_PHONE_REGEX.test(urlNormalizedPhone)) {
      setValidationError(
        "সঠিক ১১ ডিজিটের মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX বা +88017XXXXXXXX)।",
      );
    } else {
      setValidationError(null);
    }
  }, [rawUrlOrder, rawUrlPhone, urlNormalizedOrder, urlNormalizedPhone]);

  const { data, isLoading, isFetching, isError, error } = useTrackOrder(
    {
      orderNumber: submitted?.orderNumber,
      phone: submitted?.phone,
      page: urlPage,
      limit: PAGINATION_LIMITS.ORDER_TRACKING,
    },
    Boolean(submitted),
  );

  const orders = data?.data?.orders || [];
  const matchedOrderNumber = data?.data?.matchedOrderNumber;
  const meta = data?.meta;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && urlPage > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, urlPage, setParams]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const rawOrder = orderNumber.trim();
    const rawPhone = phone.trim();

    if (!rawOrder && !rawPhone) {
      setValidationError(
        "অনুগ্রহ করে অর্ডার আইডি অথবা ফোন নম্বর — যেকোনো একটি লিখুন।",
      );
      return;
    }

    let normalizedOrder: string | undefined;
    if (rawOrder) {
      normalizedOrder = normalizeOrderIdInput(rawOrder);
      if (!/^MB-\d{4}-\d{6}$/.test(normalizedOrder)) {
        setValidationError(
          "সঠিক অর্ডার আইডি লিখুন (যেমন: MB-2026-000001 অথবা MB2026000001)।",
        );
        return;
      }
    }

    let normalizedPhone: string | undefined;
    if (rawPhone) {
      normalizedPhone = normalizePhoneInput(rawPhone);
      if (!BD_PHONE_REGEX.test(normalizedPhone)) {
        setValidationError(
          "সঠিক ১১ ডিজিটের মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX বা +88017XXXXXXXX)।",
        );
        return;
      }
    }

    const next = new URLSearchParams();
    if (normalizedOrder) next.set("orderNumber", normalizedOrder);
    if (normalizedPhone) next.set("phone", normalizedPhone);
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <>
      <PageHero
        title="অর্ডার ট্র্যাক করুন"
        eyebrow="Order Tracking"
        description="অর্ডার আইডি অথবা আপনার মোবাইল নম্বর — যেকোনো একটি বা উভয়টি দিয়ে অর্ডারের বর্তমান অবস্থা দেখুন।"
        icon={
          <PackageSearch className="size-6 text-primary" strokeWidth={1.75} />
        }
        crumbs={[{ label: "হোম", href: "/" }, { label: "অর্ডার ট্র্যাক" }]}
      />

      <div className="container-page max-w-4xl space-y-8 py-8 md:py-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-card border border-border bg-white p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-12">
            <div className="space-y-2 sm:col-span-5">
              <Label htmlFor="orderNumber">অর্ডার আইডি / Order ID</Label>
              <Input
                id="orderNumber"
                placeholder="যেমন: MB-2026-000001"
                value={orderNumber}
                onChange={(e) => {
                  setOrderNumber(e.target.value);
                  setValidationError(null);
                }}
                className="font-mono"
              />
            </div>

            <div className="space-y-2 sm:col-span-5">
              <Label htmlFor="trackPhone">ফোন নম্বর / Phone number</Label>
              <Input
                id="trackPhone"
                type="tel"
                inputMode="tel"
                placeholder="017XXXXXXXX বা +88017..."
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setValidationError(null);
                }}
              />
            </div>

            <div className="sm:col-span-2">
              <Button
                type="submit"
                disabled={isLoading || isFetching}
                className="w-full"
              >
                {isLoading || isFetching ? (
                  <Spinner className="size-4" />
                ) : (
                  <Search className="size-4" />
                )}
                খুঁজুন
              </Button>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            টিপস: শুধু অর্ডার আইডি দিলে নির্দিষ্ট অর্ডার দেখাবে; শুধু ফোন নম্বর দিলে ওই
            নম্বরের সব পুরাতন ও নতুন অর্ডার দেখাবে।
          </p>

          {validationError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-brand-red-border bg-brand-red-tint px-4 py-3 text-sm font-medium text-destructive"
            >
              <AlertCircle className="size-4 shrink-0" strokeWidth={1.75} />
              <span>{validationError}</span>
            </div>
          )}
        </form>

        {(isLoading || isFetching) && (
          <div className="space-y-4">
            <Skeleton className="h-64 rounded-card" />
            <Skeleton className="h-44 rounded-card" />
          </div>
        )}

        {!isLoading && !isFetching && isError && (
          <div className="space-y-2 rounded-card border border-brand-red-border bg-brand-red-tint p-8 text-center">
            <AlertCircle
              className="mx-auto size-8 text-destructive"
              strokeWidth={1.75}
            />
            <p className="text-lg font-bold text-destructive">
              {getErrorMessage(
                error,
                "কোনো অর্ডার পাওয়া যায়নি। অনুগ্রহ করে তথ্য যাচাই করে আবার চেষ্টা করুন।",
              )}
            </p>
          </div>
        )}

        {!isLoading &&
          !isFetching &&
          !isError &&
          submitted &&
          orders.length === 0 && (
            <div className="space-y-2 rounded-card border border-dashed border-border bg-brand-green-tint p-10 text-center">
              <PackageSearch
                className="mx-auto size-10 text-muted-foreground"
                strokeWidth={1.75}
              />
              <p className="text-lg font-bold text-foreground">
                কোনো অর্ডার পাওয়া যায়নি
              </p>
              <p className="text-sm text-muted-foreground">
                সঠিক অর্ডার আইডি বা মোবাইল নম্বর দিয়ে আবার চেষ্টা করুন।
              </p>
            </div>
          )}

        {!isLoading && !isFetching && orders.length > 0 && (
          <div ref={resultsTopRef} className="space-y-6 scroll-mt-20">
            {orders.map((order) => (
              <TrackedOrderCard
                key={order.id}
                order={order}
                isHighlighted={matchedOrderNumber === order.orderNumber}
              />
            ))}

            <PaginationNav
              page={meta?.page ?? urlPage}
              totalPages={meta?.totalPages ?? 0}
              scrollTargetRef={resultsTopRef}
            />
          </div>
        )}
      </div>
    </>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page max-w-4xl py-12">
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
