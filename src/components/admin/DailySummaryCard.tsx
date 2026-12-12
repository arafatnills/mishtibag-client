"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CalendarClock, Save, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getSummaryLogs,
  getSummarySettings,
  sendDailySummaryNow,
  updateSummarySettings,
} from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import type { SummarySectionKey } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

const SUMMARY_SECTIONS: SummarySectionKey[] = [
  "sales",
  "payments",
  "statuses",
  "preorder",
  "courier",
  "abandoned",
  "topProducts",
  "topDistricts",
  "lowStock",
  "backup",
];

const STATUS_BADGE: Record<string, string> = {
  SENT: "bg-brand-mint text-primary border-primary/20",
  FAILED: "bg-brand-red-tint text-destructive border-brand-red-border",
  SKIPPED: "bg-muted text-muted-foreground border-border",
};

export function DailySummaryCard() {
  const qc = useQueryClient();
  const { t, formatDate, formatNumber } = useTranslation();
  const { getNumParam, setParams } = useUrlFilters();
  const summaryLogPage = getNumParam("sumLogPage", 1, 1, 1000);

  const [thresholdInput, setThresholdInput] = useState("5");
  const [selectedSections, setSelectedSections] = useState<SummarySectionKey[]>(
    [...SUMMARY_SECTIONS],
  );

  const { data: res, isLoading } = useQuery({
    queryKey: ["daily-summary-settings"],
    queryFn: getSummarySettings,
  });

  const { data: logsRes } = useQuery({
    queryKey: ["daily-summary-logs", summaryLogPage],
    queryFn: () =>
      getSummaryLogs({
        page: summaryLogPage,
        limit: PAGINATION_LIMITS.ADMIN_SUMMARY_LOGS,
      }),
    placeholderData: keepPreviousData,
  });

  const settings = res?.data;
  const logs = logsRes?.data ?? [];
  const logsMeta = logsRes?.meta;

  useEffect(() => {
    if (settings) {
      setThresholdInput(String(settings.defaultLowStockThreshold ?? 5));
      setSelectedSections(
        settings.dailySummaryIncludeSections?.length
          ? settings.dailySummaryIncludeSections
          : [...SUMMARY_SECTIONS],
      );
    }
  }, [settings]);

  useEffect(() => {
    if (
      logsMeta &&
      logsMeta.totalPages >= 1 &&
      summaryLogPage > logsMeta.totalPages
    ) {
      setParams({ sumLogPage: logsMeta.totalPages }, { resetPage: false });
    }
  }, [logsMeta, summaryLogPage, setParams]);

  const { mutate: saveSettings, isPending: isSaving } = useMutation({
    mutationFn: updateSummarySettings,
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["daily-summary-settings"] });
      qc.invalidateQueries({ queryKey: ["telegram-notification-logs"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: triggerSendNow, isPending: isSendingNow } = useMutation({
    mutationFn: () => sendDailySummaryNow(),
    onSuccess: (resp) => {
      if (resp.data?.success) {
        toast.success(t("admin.summary.sentSuccess"));
      } else {
        toast.error(resp.data?.errorMessage || t("common.error"));
      }
      qc.invalidateQueries({ queryKey: ["daily-summary-settings"] });
      qc.invalidateQueries({ queryKey: ["daily-summary-logs"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const toggleSection = (key: SummarySectionKey, checked: boolean) => {
    setSelectedSections((prev) => {
      if (checked) {
        return prev.includes(key) ? prev : [...prev, key];
      }
      if (prev.length <= 1) {
        return prev;
      }
      return prev.filter((item) => item !== key);
    });
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(1, Math.min(1000, Number(thresholdInput) || 5));
    saveSettings({
      defaultLowStockThreshold: num,
      dailySummaryIncludeSections: selectedSections,
    });
  };

  if (isLoading || !settings) {
    return (
      <Card className="rounded-card border-border bg-white">
        <CardHeader>
          <Skeleton className="h-6 w-56" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-card border-border bg-white">
      <CardHeader className="border-b border-border/60 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-mint text-primary">
              <CalendarClock className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base font-bold">
                {t("admin.summary.title")}
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("admin.summary.subtitle")}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isSendingNow || !settings.telegramConfigured}
            onClick={() => triggerSendNow()}
            className="gap-1.5 rounded-xl"
          >
            <Send className="size-4" />
            {isSendingNow
              ? t("admin.summary.sendingNow")
              : t("admin.summary.sendNowBtn")}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-brand-green-tint/40 p-3">
            <Label
              htmlFor="daily-summary-switch"
              className="cursor-pointer text-sm font-medium"
            >
              {t("admin.summary.enableDaily")}
            </Label>
            <Switch
              id="daily-summary-switch"
              checked={settings.dailySummaryEnabled}
              disabled={isSaving}
              onCheckedChange={(checked) =>
                saveSettings({ dailySummaryEnabled: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-brand-green-tint/40 p-3">
            <Label
              htmlFor="low-stock-switch"
              className="cursor-pointer text-sm font-medium"
            >
              {t("admin.summary.enableLowStock")}
            </Label>
            <Switch
              id="low-stock-switch"
              checked={settings.lowStockAlertsEnabled}
              disabled={isSaving}
              onCheckedChange={(checked) =>
                saveSettings({ lowStockAlertsEnabled: checked })
              }
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">
            {t("admin.summary.lastSent")}:
          </span>
          {settings.lastDailySummaryAt ? (
            <Badge
              variant="plain"
              className="border-primary/20 bg-brand-mint text-primary"
            >
              {formatDate(settings.lastDailySummaryAt, true)}
            </Badge>
          ) : (
            <span>{t("admin.summary.neverSent")}</span>
          )}
        </div>

        <form onSubmit={handleSaveDetails} className="space-y-4">
          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="default-low-stock-threshold">
              {t("admin.summary.defaultThreshold")}
            </Label>
            <Input
              id="default-low-stock-threshold"
              type="number"
              min={1}
              max={1000}
              value={thresholdInput}
              onChange={(e) => setThresholdInput(e.target.value)}
            />
            <p className="text-[11px] text-muted-foreground">
              {t("admin.summary.defaultThresholdHint")}
            </p>
          </div>

          <div className="space-y-2">
            <Label>{t("admin.summary.sectionsLabel")}</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {SUMMARY_SECTIONS.map((sec) => (
                <label
                  key={sec}
                  htmlFor={`sum-sec-${sec}`}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-brand-green-tint/40"
                >
                  <Checkbox
                    id={`sum-sec-${sec}`}
                    checked={selectedSections.includes(sec)}
                    onCheckedChange={(checked) =>
                      toggleSection(sec, Boolean(checked))
                    }
                  />
                  <span>{t(`admin.summary.section.${sec}`)}</span>
                </label>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            size="sm"
            disabled={isSaving}
            className="gap-1.5 rounded-xl"
          >
            <Save className="size-4" />
            {isSaving ? t("common.saving") : t("common.save")}
          </Button>
        </form>

        <div className="space-y-2.5 border-t border-border/60 pt-4">
          <h4 className="text-sm font-semibold">
            {t("admin.summary.logsTitle")}
          </h4>
          {logs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {t("admin.summary.noLogs")}
            </p>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant="plain"
                        className="bg-muted text-foreground"
                      >
                        {log.type === "LOW_STOCK" ? "LOW STOCK" : "SUMMARY"}
                      </Badge>
                      {log.orderNumber && (
                        <span className="font-mono font-medium">
                          {log.orderNumber}
                        </span>
                      )}
                      <span className="text-muted-foreground">
                        {formatDate(log.createdAt, true)}
                      </span>
                    </div>
                    {log.errorMessage && (
                      <p className="text-destructive">{log.errorMessage}</p>
                    )}
                  </div>
                  <Badge
                    variant="plain"
                    className={STATUS_BADGE[log.status] || ""}
                  >
                    {log.status}
                  </Badge>
                </div>
              ))}
              {logsMeta && logsMeta.totalPages > 1 && (
                <PaginationNav
                  page={logsMeta.page}
                  totalPages={logsMeta.totalPages}
                  pageParamKey="sumLogPage"
                />
              )}
            </div>
          )}
          <p className="text-[11px] text-muted-foreground">
            {formatNumber(logsMeta?.total ?? logs.length)} entries
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
