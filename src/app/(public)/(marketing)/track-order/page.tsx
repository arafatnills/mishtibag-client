"use client";

import PageHero from "@/components/shared/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useTrackOrder } from "@/hooks";
import {
  formatBDT,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  toBanglaDigits,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderStatus, PublicTrackedOrder } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gift,
  MapPin,
  PackageSearch,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useEffect, useState } from "react";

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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {PROGRESS_STEPS.map((step, idx) => {
            const completed = currentIdx >= idx;
            const dateStr = historyMap.get(step.status);
            return (
              <div
                key={step.status}
                className={cn(
                  "flex items-start gap-2.5 rounded-2xl border p-3 sm:flex-col sm:items-center sm:text-center",
                  completed
                    ? "border-secondary/30 bg-brand-green-tint/60"
                    : "border-border bg-muted/40 opacity-65",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    completed
                      ? "bg-secondary text-white"
                      : "bg-white text-muted-foreground ring-1 ring-border",
                  )}
                >
                  {completed ? (
                    <CheckCircle2 className="size-4" />
                  ) : (
                    toBanglaDigits(idx + 1)
                  )}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs leading-snug font-bold text-foreground">
                    {step.label}
                  </p>
                  {dateStr && (
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {new Date(dateStr).toLocaleDateString("bn-BD")}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-primary/25 bg-brand-red-tint p-4 text-sm font-semibold text-primary">
          বর্তমান অবস্থা: {ORDER_STATUS_LABELS[order.orderStatus].bn}
        </div>
      )}

      {/* Detailed status updates */}
      {order.statusHistory && order.statusHistory.length > 0 && (
        <div className="relative space-y-3 pl-3 before:absolute before:top-2 before:bottom-2 before:left-[1.375rem] before:w-0.5 before:bg-border">
          {order.statusHistory.map((step) => (
            <div key={step.id} className="relative flex items-start gap-3">
              <span className="relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-secondary ring-4 ring-white">
                <CheckCircle2 className="size-3.5" />
              </span>
              <div className="space-y-0.5 text-sm leading-relaxed">
                <p className="font-semibold text-foreground">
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
  const paymentMessage =
    order.paymentMethod === "BKASH" &&
    order.paymentStatus === "PENDING_VERIFICATION"
      ? "পেমেন্ট ভেরিফিকেশনের জন্য অপেক্ষমাণ"
      : PAYMENT_STATUS_LABELS[order.paymentStatus].bn;

  return (
    <article
      className={cn(
        "space-y-5 rounded-3xl border bg-white p-5 shadow-soft sm:p-7",
        isHighlighted
          ? "border-primary ring-2 ring-primary/15"
          : "border-border",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-xl font-extrabold text-primary sm:text-2xl">
              {order.orderNumber}
            </h2>
            {isHighlighted && (
              <Badge variant="soft" className="gap-1">
                <Sparkles className="size-3" />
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
      <div className="grid grid-cols-1 gap-3 rounded-2xl bg-muted p-4 text-sm leading-relaxed sm:grid-cols-2">
        <div className="flex items-center gap-2.5">
          <User className="size-4 shrink-0 text-primary" />
          <span>
            {order.customerName} ({order.phone})
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <MapPin className="size-4 shrink-0 text-secondary" />
          <span>
            {order.thanaName}, {order.districtName}
          </span>
        </div>
      </div>

      <OrderTimeline order={order} />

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
            <div className="flex justify-between font-medium text-secondary">
              <span>ডিসকাউন্ট</span>
              <span>-{formatBDT(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-muted-foreground">
            <span>ডেলিভারি চার্জ</span>
            <span>{formatBDT(order.deliveryCharge)}</span>
          </div>
          <div className="flex justify-between pt-2 text-lg font-extrabold text-foreground">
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
  const initialOrderParam =
    searchParams.get("orderNumber") || searchParams.get("order") || "";

  const [orderNumber, setOrderNumber] = useState(initialOrderParam);
  const [phone, setPhone] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    orderNumber?: string;
    phone?: string;
    page: number;
  } | null>(() => {
    if (initialOrderParam.trim()) {
      return {
        orderNumber: normalizeOrderIdInput(initialOrderParam),
        page: 1,
      };
    }
    return null;
  });

  useEffect(() => {
    const qp =
      searchParams.get("orderNumber") || searchParams.get("order") || "";
    if (qp.trim()) {
      const normalized = normalizeOrderIdInput(qp);
      setOrderNumber(qp);
      setSubmitted({ orderNumber: normalized, page: 1 });
    }
  }, [searchParams]);

  const { data, isLoading, isFetching, isError, error } = useTrackOrder(
    {
      orderNumber: submitted?.orderNumber,
      phone: submitted?.phone,
      page: submitted?.page || 1,
      limit: 20,
    },
    Boolean(submitted),
  );

  const orders = data?.data?.orders || [];
  const matchedOrderNumber = data?.data?.matchedOrderNumber;
  const meta = data?.meta;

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

    setSubmitted({
      orderNumber: normalizedOrder,
      phone: normalizedPhone,
      page: 1,
    });
  };

  return (
    <>
      <PageHero
        title="অর্ডার ট্র্যাক করুন"
        eyebrow="Order Tracking"
        description="অর্ডার আইডি অথবা আপনার মোবাইল নম্বর — যেকোনো একটি বা উভয়টি দিয়ে অর্ডারের বর্তমান অবস্থা দেখুন।"
        icon={<PackageSearch className="size-7 text-primary" />}
        crumbs={[{ label: "হোম", href: "/" }, { label: "অর্ডার ট্র্যাক" }]}
      />

      <div className="container-page max-w-4xl space-y-8 py-8 md:py-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-6"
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
              className="flex items-center gap-2 rounded-2xl border border-primary/25 bg-brand-red-tint px-4 py-3 text-sm font-medium text-primary"
            >
              <AlertCircle className="size-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}
        </form>

        {(isLoading || isFetching) && (
          <div className="space-y-4">
            <Skeleton className="h-64 rounded-3xl" />
            <Skeleton className="h-44 rounded-3xl" />
          </div>
        )}

        {!isLoading && !isFetching && isError && (
          <div className="rounded-3xl border border-primary/25 bg-brand-red-tint p-8 text-center space-y-2">
            <AlertCircle className="mx-auto size-8 text-primary" />
            <p className="text-lg font-bold text-primary">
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
            <div className="rounded-3xl border border-dashed border-border bg-muted p-10 text-center space-y-2">
              <PackageSearch className="mx-auto size-10 text-muted-foreground" />
              <p className="text-lg font-bold text-foreground">
                কোনো অর্ডার পাওয়া যায়নি
              </p>
              <p className="text-sm text-muted-foreground">
                সঠিক অর্ডার আইডি বা মোবাইল নম্বর দিয়ে আবার চেষ্টা করুন।
              </p>
            </div>
          )}

        {!isLoading && !isFetching && orders.length > 0 && (
          <div className="space-y-6">
            {meta && meta.total > 1 && (
              <p className="text-sm font-semibold text-muted-foreground">
                মোট {toBanglaDigits(meta.total)}টি অর্ডার পাওয়া গেছে (নতুন থেকে পুরাতন
                ক্রমে)
              </p>
            )}

            {orders.map((order) => (
              <TrackedOrderCard
                key={order.id}
                order={order}
                isHighlighted={matchedOrderNumber === order.orderNumber}
              />
            ))}

            {meta && meta.totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <Button
                  variant="outline"
                  disabled={meta.page <= 1}
                  onClick={() =>
                    setSubmitted((prev) =>
                      prev ? { ...prev, page: prev.page - 1 } : prev,
                    )
                  }
                >
                  <ChevronLeft />
                  আগের
                </Button>
                <span className="text-sm font-semibold">
                  পৃষ্ঠা {toBanglaDigits(meta.page)} /{" "}
                  {toBanglaDigits(meta.totalPages)}
                </span>
                <Button
                  variant="outline"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() =>
                    setSubmitted((prev) =>
                      prev ? { ...prev, page: prev.page + 1 } : prev,
                    )
                  }
                >
                  পরের
                  <ChevronRight />
                </Button>
              </div>
            )}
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
