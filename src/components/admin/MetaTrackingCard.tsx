"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, AlertTriangle, Send } from "lucide-react";
import { toast } from "sonner";
import {
  getMetaTrackingStatus,
  sendMetaTestEvent,
  updateMetaTrackingSettings,
} from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/utils/getErrorMessage";

const STATUS_BADGE: Record<string, string> = {
  SENT: "bg-brand-green-tint text-secondary border-secondary/20",
  FAILED: "bg-brand-red-tint text-primary border-primary/20",
  SKIPPED: "bg-muted text-muted-foreground border-border",
};

export function MetaTrackingCard() {
  const qc = useQueryClient();
  const { t, formatDate } = useTranslation();

  const { data: statusRes, isLoading } = useQuery({
    queryKey: ["meta-tracking-status"],
    queryFn: getMetaTrackingStatus,
  });

  const status = statusRes?.data;

  const { mutate: toggleTracking, isPending: isToggling } = useMutation({
    mutationFn: (enabled: boolean) => updateMetaTrackingSettings(enabled),
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["meta-tracking-status"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: triggerTest, isPending: isTesting } = useMutation({
    mutationFn: sendMetaTestEvent,
    onSuccess: (res) => {
      const result = res.data;
      qc.invalidateQueries({ queryKey: ["meta-tracking-status"] });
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
    <Card className="rounded-2xl border-border/80 bg-white shadow-soft">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-brand-red-tint text-primary">
            <Activity className="size-5" />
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
                  ? "bg-brand-green-tint text-secondary"
                  : "bg-brand-red-tint text-primary"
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
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-brand-mango-tint/60 p-3 text-xs leading-relaxed text-amber-900 sm:text-sm">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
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
                    <thead className="bg-muted/70 text-muted-foreground">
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
                      {status.recentLogs.map((log) => (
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
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
