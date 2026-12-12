"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Activity, AlertTriangle, Send } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  getMetaTrackingLogs,
  getMetaTrackingStatus,
  sendMetaTestEvent,
  updateMetaTrackingSettings,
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
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/utils/getErrorMessage";

const STATUS_BADGE: Record<string, string> = {
  SENT: "bg-brand-mint text-primary border-primary/20",
  FAILED: "bg-brand-red-tint text-destructive border-brand-red-border",
  SKIPPED: "bg-muted text-muted-foreground border-border",
};

export interface MetaTrackingEndpoints {
  getStatus?: typeof getMetaTrackingStatus;
  getLogs?: typeof getMetaTrackingLogs;
  updateSettings?: typeof updateMetaTrackingSettings;
  sendTest?: typeof sendMetaTestEvent;
  queryScope?: string;
}

export function MetaTrackingCard({
  endpoints,
}: {
  endpoints?: MetaTrackingEndpoints;
} = {}) {
  const qc = useQueryClient();
  const { t, formatDate } = useTranslation();
  const { getNumParam, setParams } = useUrlFilters();
  const metaPage = getNumParam("metaPage", 1, 1, 1000);
  const scope = endpoints?.queryScope || "admin";
  const fetchStatus = endpoints?.getStatus ?? getMetaTrackingStatus;
  const fetchLogs = endpoints?.getLogs ?? getMetaTrackingLogs;
  const mutateSettings =
    endpoints?.updateSettings ?? updateMetaTrackingSettings;
  const mutateTest = endpoints?.sendTest ?? sendMetaTestEvent;

  const { data: statusRes, isLoading } = useQuery({
    queryKey: ["meta-tracking-status", scope],
    queryFn: fetchStatus,
  });

  const { data: logsRes } = useQuery({
    queryKey: ["meta-tracking-logs", scope, metaPage],
    queryFn: () =>
      fetchLogs({
        page: metaPage,
        limit: PAGINATION_LIMITS.ADMIN_META_LOGS,
      }),
    placeholderData: keepPreviousData,
  });

  const status = statusRes?.data;
  const logs = logsRes?.data ?? status?.recentLogs ?? [];
  const logsMeta = logsRes?.meta;

  useEffect(() => {
    if (
      logsMeta &&
      logsMeta.totalPages >= 1 &&
      metaPage > logsMeta.totalPages
    ) {
      setParams({ metaPage: logsMeta.totalPages }, { resetPage: false });
    }
  }, [logsMeta, metaPage, setParams]);

  const { mutate: toggleTracking, isPending: isToggling } = useMutation({
    mutationFn: (enabled: boolean) => mutateSettings(enabled),
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["meta-tracking-status"] });
      qc.invalidateQueries({ queryKey: ["meta-tracking-logs"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: triggerTest, isPending: isTesting } = useMutation({
    mutationFn: mutateTest,
    onSuccess: (res) => {
      const result = res.data;
      qc.invalidateQueries({ queryKey: ["meta-tracking-status"] });
      qc.invalidateQueries({ queryKey: ["meta-tracking-logs"] });
      if (result.success) {
        toast.success(t("admin.meta.testSuccess"), {
          description: `HTTP ${result.httpStatus ?? 200} • events_received: ${result.eventsReceived ?? 1}`,
        });
      } else {
        toast.error(t("admin.meta.testFailed"), {
          description: result.errorMessage || result.errorCode || undefined,
        });
      }
    },
    onError: (err) =>
      toast.error(t("admin.meta.testFailed"), {
        description: getErrorMessage(err),
      }),
  });

  return (
    <Card className="rounded-card border-border bg-white">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-mint text-primary">
            <Activity className="size-5" strokeWidth={1.75} />
          </span>
          <CardTitle className="text-base leading-[1.35] font-bold">
            {t("admin.meta.title")}
          </CardTitle>
        </div>
        {status && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="plain"
              className={
                status.isReady
                  ? "bg-brand-mint text-primary"
                  : "bg-brand-red-tint text-destructive"
              }
            >
              {status.isReady
                ? t("admin.meta.configured")
                : t("admin.meta.notConfigured")}
            </Badge>
            <Badge variant="outline" className="font-mono text-xs">
              {status.apiVersion}
            </Badge>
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
            {status.testMode && (
              <div className="flex items-start gap-2.5 rounded-xl border border-brand-honey/40 bg-brand-honey-tint p-3 text-xs leading-relaxed text-foreground sm:text-sm">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0 text-brand-honey"
                  strokeWidth={1.75}
                />
                <span>{t("admin.meta.testModeWarning")}</span>
              </div>
            )}

            <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Switch
                  checked={status.enabled}
                  disabled={isToggling}
                  onCheckedChange={(checked) => toggleTracking(checked)}
                  aria-label={t("admin.meta.enableLabel")}
                />
                <Label className="cursor-pointer text-sm font-semibold">
                  {t("admin.meta.enableLabel")}
                </Label>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isTesting}
                onClick={() => triggerTest()}
                className="w-full gap-2 border-primary text-primary sm:w-auto"
              >
                <Send className="size-4" />
                {isTesting
                  ? t("admin.meta.sendingTest")
                  : t("admin.meta.sendTest")}
              </Button>
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-muted-foreground">
                {t("admin.meta.recentLogs")}
              </p>
              {status.recentLogs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border py-4 text-center text-sm text-muted-foreground">
                  {t("admin.meta.noLogs")}
                </p>
              ) : (
                <div className="max-h-56 overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-brand-mint/70 text-foreground">
                      <tr>
                        <th className="px-3 py-2 font-semibold">
                          {t("admin.meta.colTime")}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t("admin.meta.colEvent")}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t("admin.meta.colStatus")}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t("admin.meta.colError")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {logs.map((log) => (
                        <tr key={log.id} className="bg-white">
                          <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                            {formatDate(log.createdAt, true)}
                          </td>
                          <td className="px-3 py-2 font-mono font-medium">
                            {log.eventName}
                          </td>
                          <td className="px-3 py-2">
                            <Badge
                              variant="plain"
                              className={cn(
                                "border px-2 py-0.5 text-[11px]",
                                STATUS_BADGE[log.status] || "",
                              )}
                            >
                              {log.status}
                            </Badge>
                          </td>
                          <td className="max-w-xs truncate px-3 py-2 text-muted-foreground">
                            {log.errorMessage ||
                              (log.httpStatus ? `HTTP ${log.httpStatus}` : "-")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <PaginationNav
                page={logsMeta?.page ?? metaPage}
                totalPages={logsMeta?.totalPages ?? 0}
                pageParamKey="metaPage"
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
