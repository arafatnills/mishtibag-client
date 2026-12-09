"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  bookOrderWithSteadfast,
  getCustomerRisk,
  getOrderCourierTrackings,
  getSteadfastStatus,
  refreshOrderCourierStatus,
} from "@/api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCourierStatusInfo, isKnownCourierStatusKey } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import type { CustomerRiskSummary, Order } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

const RISK_BADGE_CLASS: Record<string, string> = {
  LOW: "bg-brand-mint text-primary border-primary/20",
  MEDIUM: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  HIGH: "bg-brand-red-tint text-destructive border-brand-red-border",
  UNKNOWN: "bg-muted text-muted-foreground border-border",
};

function formatRawJsonPreview(raw: unknown, maxChars = 4000): string {
  try {
    const serialized = JSON.stringify(
      raw,
      (key, val) => {
        if (
          /^(api[-_]?key|secret[-_]?key|authorization|webhook[-_]?token|password|access[-_]?token|token|secret)$/i.test(
            key,
          )
        ) {
          return "[REDACTED]";
        }
        return val;
      },
      2,
    );
    if (!serialized) return "";
    return serialized.length > maxChars
      ? `${serialized.slice(0, maxChars)}\n… (truncated)`
      : serialized;
  } catch {
    return "";
  }
}

interface OrderCourierSectionProps {
  order: Order;
  initialRisk?: CustomerRiskSummary | null;
  onOrderUpdated?: () => void;
}

export function OrderCourierSection({
  order,
  initialRisk,
  onOrderUpdated,
}: OrderCourierSectionProps) {
  const qc = useQueryClient();
  const { t, lang, formatPrice, formatNumber, formatDate } = useTranslation();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmOverride, setConfirmOverride] = useState(false);
  const [bookingNote, setBookingNote] = useState("");
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [showRawCourier, setShowRawCourier] = useState(false);
  const [showRawRisk, setShowRawRisk] = useState(false);
  const [riskData, setRiskData] = useState<CustomerRiskSummary | null>(
    initialRisk ?? order.customerRisk ?? null,
  );

  const { data: courierStatusRes } = useQuery({
    queryKey: ["steadfast-status"],
    queryFn: getSteadfastStatus,
  });

  const steadfastStatus = courierStatusRes?.data;

  const {
    data: trackingsRes,
    isFetching: isLoadingSteps,
    refetch: refetchSteps,
  } = useQuery({
    queryKey: ["admin-order-courier-trackings", order.id],
    queryFn: () => getOrderCourierTrackings(order.id),
    enabled: showSteps && Boolean(order.consignmentId),
  });

  const { mutate: checkRisk, isPending: isCheckingRisk } = useMutation({
    mutationFn: (forceRefresh: boolean) =>
      getCustomerRisk(order.phone, forceRefresh),
    onSuccess: (res) => {
      setRiskData(res.data);
      if (res.data.unavailableReason) {
        toast.info(res.data.unavailableReason);
      }
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: bookNow, isPending: isBooking } = useMutation({
    mutationFn: () =>
      bookOrderWithSteadfast(order.id, {
        confirmUnverifiedPayment: confirmOverride,
        note: bookingNote.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success(t("admin.courier.booked"));
      setConfirmOpen(false);
      onOrderUpdated?.();
      qc.invalidateQueries({ queryKey: ["steadfast-status"] });
    },
    onError: (err) => {
      setConfirmOpen(false);
      toast.error(getErrorMessage(err));
    },
  });

  const { mutate: refreshNow, isPending: isRefreshing } = useMutation({
    mutationFn: () => refreshOrderCourierStatus(order.id),
    onSuccess: (res) => {
      if (res.data.cached) {
        toast.info(
          t("admin.courier.cachedNote", {
            sec: formatNumber(res.data.refreshedSecondsAgo),
          }),
        );
      } else {
        toast.success(t("admin.courier.updatedAt"));
      }
      onOrderUpdated?.();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const isTerminalOrder =
    order.orderStatus === "CANCELLED" ||
    order.orderStatus === "DELIVERED" ||
    order.orderStatus === "RETURNED";
  const isUnverifiedBkash =
    order.paymentMethod === "BKASH" &&
    order.paymentStatus === "PENDING_VERIFICATION";
  const isBooked = Boolean(order.consignmentId);
  const codAmount =
    order.paymentStatus === "PAID" ? 0 : Math.round(order.grandTotal);
  const composedAddress = `${order.address}, ${order.thanaName}, ${order.districtName}`;

  const bookDisabledReason = !steadfastStatus?.configured
    ? t("admin.courier.notConfiguredDesc")
    : steadfastStatus.credentialsRejected
      ? t("admin.courier.credentialsRejectedTitle")
      : !steadfastStatus.enabled
        ? t("admin.courier.disabled")
        : isTerminalOrder
          ? `${order.orderStatus} অবস্থা`
          : isUnverifiedBkash && !confirmOverride
            ? t("admin.courier.unverifiedBkashWarn")
            : null;

  const statusInfo = getCourierStatusInfo(order.courierStatus);
  const statusLower = (order.courierStatus || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const isPartial =
    statusLower === "partial_delivered" ||
    statusLower.startsWith("partial_delivered_return_");
  const isRealWarning =
    statusLower === "hold" || statusLower === "exceptional" || isPartial;
  const isUnknownOrUnrecognized =
    isBooked &&
    (!statusLower ||
      statusLower === "unknown" ||
      !isKnownCourierStatusKey(order.courierStatus));

  const handleCopyTracking = async () => {
    if (!order.trackingCode) return;
    try {
      await navigator.clipboard.writeText(order.trackingCode);
      setCopiedTracking(true);
      toast.success(t("admin.courier.copied"));
      setTimeout(() => setCopiedTracking(false), 1800);
    } catch {
      toast.error(t("common.error"));
    }
  };

  const activeRisk = riskData ?? initialRisk ?? order.customerRisk ?? null;
  const isRiskScoringUnavailable = Boolean(
    activeRisk &&
      (activeRisk.scoringDisabled === true ||
        (activeRisk.rawResponse &&
          typeof activeRisk.rawResponse === "object" &&
          (activeRisk.rawResponse as Record<string, unknown>)
            .scoring_disabled === true) ||
        (activeRisk.totalParcels === null &&
          activeRisk.deliveredCount === null &&
          activeRisk.cancelledCount === null &&
          activeRisk.successRate === null)),
  );

  return (
    <div className="no-print min-w-0 space-y-3 rounded-2xl border border-border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-mint text-primary">
            <Truck className="size-4" strokeWidth={1.75} />
          </span>
          <p className="text-sm font-bold leading-[1.35] text-foreground">
            {t("admin.courier.title")}
          </p>
        </div>

        {isBooked ? (
          <span
            className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-left text-xs font-semibold leading-snug whitespace-normal ${statusInfo.color}`}
          >
            {lang === "en" ? statusInfo.en : statusInfo.bn}
          </span>
        ) : (
          <Badge
            variant="plain"
            className="border-border bg-muted text-muted-foreground"
          >
            {t("admin.courier.notBooked")}
          </Badge>
        )}
      </div>

      {/* Customer Delivery Risk (Fraud Check) */}
      <div className="space-y-2 rounded-xl border border-border/80 bg-brand-green-tint/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            {activeRisk?.riskLevel === "HIGH" ? (
              <ShieldAlert className="size-4 shrink-0 text-destructive" />
            ) : activeRisk?.riskLevel === "LOW" ? (
              <ShieldCheck className="size-4 shrink-0 text-primary" />
            ) : (
              <ShieldQuestion className="size-4 shrink-0 text-muted-foreground" />
            )}
            <span>{t("admin.courier.riskTitle")}</span>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isCheckingRisk}
            onClick={() => checkRisk(Boolean(activeRisk))}
            className="h-8 gap-1.5 rounded-lg px-2.5 text-xs"
          >
            <RefreshCw
              className={
                isCheckingRisk ? "size-3 motion-safe:animate-spin" : "size-3"
              }
            />
            {isCheckingRisk
              ? t("admin.courier.riskChecking")
              : t("admin.courier.riskCheckBtn")}
          </Button>
        </div>

        {activeRisk && (
          <div className="space-y-1.5 pt-0.5 text-xs">
            {isRiskScoringUnavailable ? (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-left text-xs font-semibold leading-snug whitespace-normal ${RISK_BADGE_CLASS.UNKNOWN}`}
                >
                  {t("admin.courier.riskScoringDisabled")}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="plain"
                  className={
                    RISK_BADGE_CLASS[activeRisk.riskLevel] ||
                    RISK_BADGE_CLASS.UNKNOWN
                  }
                >
                  {t(`admin.courier.risk${activeRisk.riskLevel}`)}
                </Badge>
                {activeRisk.totalParcels !== null && (
                  <span className="text-muted-foreground">
                    {t("admin.courier.riskParcels", {
                      total: formatNumber(activeRisk.totalParcels ?? 0),
                      delivered: formatNumber(activeRisk.deliveredCount ?? 0),
                      cancelled: formatNumber(activeRisk.cancelledCount ?? 0),
                    })}
                  </span>
                )}
                {activeRisk.successRate !== null && (
                  <span className="font-semibold text-primary">
                    {t("admin.courier.riskSuccessRate", {
                      rate: formatNumber(activeRisk.successRate),
                    })}
                  </span>
                )}
              </div>
            )}

            {activeRisk.rawResponse !== undefined &&
              activeRisk.rawResponse !== null && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowRawRisk((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    {showRawRisk ? (
                      <ChevronUp className="size-3" />
                    ) : (
                      <ChevronDown className="size-3" />
                    )}
                    {t("admin.courier.riskRawToggle")}
                  </button>
                  {showRawRisk && (
                    <pre className="mt-1 max-h-32 overflow-auto rounded-lg border border-border bg-white p-2 font-mono text-[11px] text-foreground">
                      {formatRawJsonPreview(activeRisk.rawResponse)}
                    </pre>
                  )}
                </div>
              )}
          </div>
        )}

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {t("admin.courier.riskAdvisory")}
        </p>
      </div>

      {/* Booked Details vs Booking Controls */}
      {isBooked ? (
        <div className="space-y-3 text-xs">
          {isRealWarning && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-brand-honey/50 bg-brand-honey-tint p-2.5 text-foreground"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-brand-honey" />
              <p className="leading-relaxed font-medium">
                {isPartial
                  ? t("admin.courier.attentionPartial")
                  : statusLower === "exceptional"
                    ? t("admin.courier.attentionExceptional")
                    : t("admin.courier.attentionHold")}
              </p>
            </div>
          )}

          {!isRealWarning && isUnknownOrUnrecognized && (
            <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-2.5 text-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 leading-relaxed">
                <p className="font-medium text-foreground">
                  {t("admin.courier.unknownStatusNote")}
                </p>
                {order.courierStatus && (
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    {order.courierStatus}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 rounded-xl border border-border/80 bg-muted/30 p-3 sm:grid-cols-2">
            <div>
              <p className="text-[11px] text-muted-foreground">
                {t("admin.courier.consignmentId")}
              </p>
              <p className="font-mono font-bold text-foreground">
                {order.consignmentId}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">
                {t("admin.courier.trackingCode")}
              </p>
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold text-primary">
                  {order.trackingCode || "—"}
                </span>
                {order.trackingCode && (
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    onClick={handleCopyTracking}
                    aria-label={t("admin.courier.copy")}
                  >
                    {copiedTracking ? (
                      <Check className="size-3.5 text-primary" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </Button>
                )}
              </div>
            </div>
            {order.courierBookedAt && (
              <div>
                <p className="text-[11px] text-muted-foreground">
                  {t("admin.courier.bookedAt")}
                </p>
                <p>{formatDate(order.courierBookedAt, true)}</p>
              </div>
            )}
            {order.courierStatusUpdatedAt && (
              <div>
                <p className="text-[11px] text-muted-foreground">
                  {t("admin.courier.updatedAt")}
                </p>
                <p>{formatDate(order.courierStatusUpdatedAt, true)}</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isRefreshing || !steadfastStatus?.configured}
              onClick={() => refreshNow()}
              className="flex-1 gap-1.5"
            >
              <RefreshCw
                className={
                  isRefreshing ? "size-4 motion-safe:animate-spin" : "size-4"
                }
              />
              {isRefreshing
                ? t("admin.courier.refreshing")
                : t("admin.courier.refreshStatus")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!steadfastStatus?.configured}
              onClick={() => {
                if (showSteps) {
                  setShowSteps(false);
                } else {
                  setShowSteps(true);
                  refetchSteps();
                }
              }}
              className="flex-1 gap-1.5"
            >
              <Clock className="size-4" />
              {showSteps
                ? t("admin.courier.hideSteps")
                : t("admin.courier.viewSteps")}
            </Button>
          </div>

          {showSteps && (
            <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
              {isLoadingSteps ? (
                <p className="text-center text-muted-foreground">
                  {t("common.loading")}
                </p>
              ) : (trackingsRes?.data?.steps?.length ?? 0) === 0 ? (
                <p className="text-center text-muted-foreground">
                  {t("admin.courier.noScansYet")}
                </p>
              ) : (
                <div className="space-y-2">
                  {trackingsRes?.data.steps.map((step, i) => (
                    <div
                      key={`${step.status}-${i}`}
                      className="flex items-start justify-between gap-2 border-b border-border/50 pb-1.5 last:border-none last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                          {step.message || step.status}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {step.status}
                        </p>
                      </div>
                      {step.timestamp && (
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatDate(step.timestamp, true)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {order.courierLastRaw !== undefined &&
            order.courierLastRaw !== null && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowRawCourier((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  {showRawCourier ? (
                    <ChevronUp className="size-3" />
                  ) : (
                    <ChevronDown className="size-3" />
                  )}
                  {t("admin.courier.rawResponseToggle")}
                </button>
                {showRawCourier && (
                  <pre className="mt-1 max-h-40 overflow-auto rounded-lg border border-border bg-muted/20 p-2 font-mono text-[11px] text-foreground">
                    {formatRawJsonPreview(order.courierLastRaw)}
                  </pre>
                )}
              </div>
            )}
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {order.courierError && (
            <div
              role="alert"
              className="rounded-xl border border-brand-red-border bg-brand-red-tint px-3 py-2 text-destructive"
            >
              {order.courierError}
            </div>
          )}

          {isUnverifiedBkash && (
            <div className="space-y-2 rounded-xl border border-brand-honey/50 bg-brand-honey-tint p-3">
              <p className="font-medium leading-relaxed text-foreground">
                {t("admin.courier.unverifiedBkashWarn")}
              </p>
              <label
                htmlFor="courier-override-unverified"
                className="flex cursor-pointer items-center gap-2 text-xs font-semibold"
              >
                <Checkbox
                  id="courier-override-unverified"
                  checked={confirmOverride}
                  onCheckedChange={(v) => setConfirmOverride(Boolean(v))}
                />
                <span>{t("admin.courier.overrideUnverified")}</span>
              </label>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="courier-booking-note" className="text-xs">
              {t("admin.courier.noteLabel")}
            </Label>
            <Input
              id="courier-booking-note"
              value={bookingNote}
              onChange={(e) => setBookingNote(e.target.value)}
              placeholder={
                order.deliveryNote || t("admin.courier.notePlaceholder")
              }
              className="h-9 text-sm"
            />
          </div>

          <div className="rounded-xl border border-border/80 bg-muted/30 p-3 space-y-1">
            <p className="font-semibold text-foreground">
              {order.customerName} · {order.phone}
            </p>
            <p className="leading-relaxed text-muted-foreground">
              {composedAddress}
            </p>
            <p className="font-semibold text-primary">
              {t("admin.courier.codCollectLabel")}:{" "}
              {codAmount === 0
                ? t("admin.courier.paidZeroCod")
                : formatPrice(codAmount)}
            </p>
          </div>

          <Button
            type="button"
            disabled={Boolean(bookDisabledReason) || isBooking}
            onClick={() => setConfirmOpen(true)}
            className="w-full gap-2"
          >
            <Truck className="size-4" />
            {isBooking
              ? t("admin.courier.booking")
              : t("admin.courier.bookBtn")}
          </Button>

          {bookDisabledReason && !isUnverifiedBkash && (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {bookDisabledReason}
            </p>
          )}
        </div>
      )}

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.courier.bookConfirmTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.courier.bookConfirmDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5 rounded-xl border border-border bg-brand-green-tint p-3 text-sm">
            <p className="font-mono font-bold text-primary">
              {order.orderNumber}
            </p>
            <p className="font-semibold">
              {order.customerName} · {order.phone}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {composedAddress}
            </p>
            <p className="text-xs font-bold text-foreground">
              {t("admin.courier.codCollectLabel")}:{" "}
              {codAmount === 0
                ? t("admin.courier.paidZeroCod")
                : formatPrice(codAmount)}
            </p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel className="w-full sm:w-auto">
              {t("admin.courier.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isBooking}
              onClick={(e) => {
                e.preventDefault();
                bookNow();
              }}
              className="w-full sm:w-auto"
            >
              {isBooking
                ? t("admin.courier.booking")
                : t("admin.courier.confirmAndBook")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
