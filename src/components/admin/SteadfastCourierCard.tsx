"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  Copy,
  RefreshCw,
  Truck,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getSteadfastBalance,
  getSteadfastPayments,
  getSteadfastStatus,
  updateSteadfastSettings,
} from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { getErrorMessage } from "@/utils/getErrorMessage";

function getWebhookCallbackUrl(): string {
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (apiBase) {
    return `${apiBase}/webhooks/steadfast`;
  }
  return "https://mishtibag-server.vercel.app/api/v1/webhooks/steadfast";
}

export function SteadfastCourierCard() {
  const qc = useQueryClient();
  const { t, formatPrice, formatDate } = useTranslation();
  const { getNumParam, setParams } = useUrlFilters();
  const sfPage = getNumParam("sfPage", 1, 1, 1000);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const { data: statusRes, isLoading } = useQuery({
    queryKey: ["steadfast-status"],
    queryFn: getSteadfastStatus,
  });

  const status = statusRes?.data;

  const {
    data: balanceRes,
    isFetching: isFetchingBalance,
    refetch: refetchBalance,
  } = useQuery({
    queryKey: ["steadfast-balance"],
    queryFn: () => getSteadfastBalance(false),
    enabled: Boolean(status?.configured && !status?.credentialsRejected),
  });

  const { data: paymentsRes } = useQuery({
    queryKey: ["steadfast-payments", sfPage],
    queryFn: () => getSteadfastPayments({ page: sfPage }),
    enabled: Boolean(status?.configured && !status?.credentialsRejected),
    placeholderData: keepPreviousData,
  });

  const balanceData = balanceRes?.data;
  const payouts = paymentsRes?.data?.items ?? [];
  const estimatedTotalPages =
    payouts.length >= 10 ? sfPage + 1 : Math.max(1, sfPage);

  useEffect(() => {
    if (sfPage > 1 && payouts.length === 0 && paymentsRes?.data) {
      setParams({ sfPage: Math.max(1, sfPage - 1) }, { resetPage: false });
    }
  }, [sfPage, payouts.length, paymentsRes, setParams]);

  const { mutate: toggleEnabled, isPending: isToggling } = useMutation({
    mutationFn: (enabled: boolean) => updateSteadfastSettings(enabled),
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["steadfast-status"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleForceBalanceRefresh = async () => {
    try {
      const fresh = await getSteadfastBalance(true);
      qc.setQueryData(["steadfast-balance"], fresh);
      qc.invalidateQueries({ queryKey: ["steadfast-status"] });
      toast.success(t("admin.courier.balanceTitle"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const webhookUrl = getWebhookCallbackUrl();
  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      toast.success(t("admin.courier.copied"));
      setTimeout(() => setCopiedWebhook(false), 1800);
    } catch {
      toast.error(t("common.error"));
    }
  };

  return (
    <Card className="rounded-card border-border bg-white">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-mint text-primary">
            <Truck className="size-5" strokeWidth={1.75} />
          </span>
          <CardTitle className="text-base leading-[1.35] font-bold">
            {t("admin.courier.title")}
          </CardTitle>
        </div>

        {status && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="plain"
              className={
                status.configured
                  ? "bg-brand-mint text-primary"
                  : "bg-brand-red-tint text-destructive"
              }
            >
              {status.configured
                ? t("admin.courier.configured")
                : t("admin.courier.notConfigured")}
            </Badge>
            {status.configured && !status.enabled && (
              <Badge
                variant="plain"
                className="bg-muted text-muted-foreground border-border"
              >
                {t("admin.courier.disabled")}
              </Badge>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading || !status ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("admin.courier.subtitle")}
            </p>

            {status.credentialsRejected && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-brand-red-border bg-brand-red-tint p-3.5 text-sm text-destructive"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <div className="space-y-0.5">
                  <p className="font-bold">
                    {t("admin.courier.credentialsRejectedTitle")}
                  </p>
                  <p className="text-xs leading-relaxed">
                    {t("admin.courier.credentialsRejectedDesc")}
                  </p>
                </div>
              </div>
            )}

            {!status.configured && (
              <p className="rounded-xl border border-border bg-brand-green-tint px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                {t("admin.courier.notConfiguredDesc")}
              </p>
            )}

            {/* Enable toggle & Balance row */}
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Switch
                  checked={status.enabled}
                  disabled={isToggling}
                  onCheckedChange={(checked) => toggleEnabled(checked)}
                  aria-label={t("admin.courier.enableLabel")}
                />
                <Label className="cursor-pointer text-sm font-semibold leading-relaxed">
                  {t("admin.courier.enableLabel")}
                </Label>
              </div>

              {status.configured && !status.credentialsRejected && (
                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-1.5 text-sm">
                    <Wallet className="size-4 shrink-0 text-primary" />
                    <span className="text-xs text-muted-foreground">
                      {t("admin.courier.balanceTitle")}:
                    </span>
                    <strong className="text-primary">
                      {balanceData?.balance !== null &&
                      balanceData?.balance !== undefined
                        ? formatPrice(balanceData.balance)
                        : status.balanceSnapshot?.balance !== null &&
                            status.balanceSnapshot?.balance !== undefined
                          ? formatPrice(status.balanceSnapshot.balance)
                          : "—"}
                    </strong>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isFetchingBalance}
                    onClick={() => {
                      handleForceBalanceRefresh().catch(() => refetchBalance());
                    }}
                    className="gap-1.5"
                  >
                    <RefreshCw
                      className={
                        isFetchingBalance
                          ? "size-4 motion-safe:animate-spin"
                          : "size-4"
                      }
                    />
                    {t("admin.courier.refreshBalance")}
                  </Button>
                </div>
              )}
            </div>

            {/* Webhook callback URL + token badge */}
            <div className="space-y-2 rounded-xl border border-border bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-semibold text-muted-foreground">
                  {t("admin.courier.webhookUrlLabel")}
                </Label>
                <Badge
                  variant="plain"
                  className={
                    status.webhookConfigured
                      ? "bg-brand-mint text-primary"
                      : "bg-brand-honey-tint text-foreground border-brand-honey/40"
                  }
                >
                  {status.webhookConfigured
                    ? t("admin.courier.webhookConfigured")
                    : t("admin.courier.webhookMissing")}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-border bg-muted/40 px-2.5 py-2 font-mono text-xs text-foreground">
                  {webhookUrl}
                </code>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopyWebhook}
                  className="shrink-0 gap-1.5"
                >
                  {copiedWebhook ? (
                    <Check className="size-4 text-primary" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  {copiedWebhook
                    ? t("admin.courier.copied")
                    : t("admin.courier.copy")}
                </Button>
              </div>
              <p className="rounded-lg bg-brand-tint/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                {t("admin.courier.setupGuide")}
              </p>
            </div>

            {/* Recent Payouts */}
            {status.configured && !status.credentialsRejected && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-muted-foreground">
                  {t("admin.courier.payoutsTitle")}
                </p>
                {payouts.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border py-4 text-center text-sm text-muted-foreground">
                    {paymentsRes?.data?.errorMessage ||
                      t("admin.courier.noPayouts")}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {payouts.map((p, idx) => {
                      const paymentId = String(
                        p.id ?? p.payment_id ?? `payout-${idx}`,
                      );
                      const amount = Number(p.amount ?? p.total_amount ?? 0);
                      const createdAt =
                        typeof p.created_at === "string" ? p.created_at : null;
                      const payoutStatus = String(
                        p.status ?? p.payment_status ?? "PAID",
                      );
                      return (
                        <div
                          key={paymentId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-mono font-bold text-foreground">
                              #{paymentId}
                            </p>
                            {createdAt && (
                              <p className="text-muted-foreground">
                                {formatDate(createdAt, true)}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-primary">
                              {formatPrice(
                                Number.isFinite(amount) ? amount : 0,
                              )}
                            </span>
                            <Badge variant="outline" className="text-[11px]">
                              {payoutStatus}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                    <PaginationNav
                      page={sfPage}
                      totalPages={estimatedTotalPages}
                      pageParamKey="sfPage"
                      className="pt-2"
                    />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
