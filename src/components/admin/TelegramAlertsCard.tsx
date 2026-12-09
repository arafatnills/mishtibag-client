"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Bot, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getTelegramNotificationLogs,
  getTelegramNotificationStatus,
  sendTelegramTestAlert,
  updateTelegramNotificationSettings,
} from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

export function TelegramAlertsCard() {
  const qc = useQueryClient();
  const { t, formatDate } = useTranslation();
  const { getNumParam, setParams } = useUrlFilters();
  const tgPage = getNumParam("tgPage", 1, 1, 1000);
  const [extraInput, setExtraInput] = useState("");

  const { data: statusRes, isLoading } = useQuery({
    queryKey: ["telegram-notification-status"],
    queryFn: getTelegramNotificationStatus,
  });

  const { data: logsRes } = useQuery({
    queryKey: ["telegram-notification-logs", tgPage],
    queryFn: () =>
      getTelegramNotificationLogs({
        page: tgPage,
        limit: PAGINATION_LIMITS.ADMIN_TELEGRAM_LOGS,
      }),
    placeholderData: keepPreviousData,
  });

  const status = statusRes?.data;
  const logs = logsRes?.data ?? status?.recentLogs ?? [];
  const logsMeta = logsRes?.meta;

  useEffect(() => {
    if (logsMeta && logsMeta.totalPages >= 1 && tgPage > logsMeta.totalPages) {
      setParams({ tgPage: logsMeta.totalPages }, { resetPage: false });
    }
  }, [logsMeta, tgPage, setParams]);

  const { mutate: toggleAlerts, isPending: isToggling } = useMutation({
    mutationFn: (enabled: boolean) =>
      updateTelegramNotificationSettings({ telegramAlertsEnabled: enabled }),
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["telegram-notification-status"] });
      qc.invalidateQueries({ queryKey: ["telegram-notification-logs"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: saveExtraChatIds, isPending: isSavingChatIds } = useMutation({
    mutationFn: (raw: string) => {
      const list = raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return updateTelegramNotificationSettings({
        telegramExtraChatIds: list,
      });
    },
    onSuccess: () => {
      toast.success(t("common.save"));
      setExtraInput("");
      qc.invalidateQueries({ queryKey: ["telegram-notification-status"] });
      qc.invalidateQueries({ queryKey: ["telegram-notification-logs"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: triggerTest, isPending: isTesting } = useMutation({
    mutationFn: sendTelegramTestAlert,
    onSuccess: (res) => {
      const result = res.data;
      qc.invalidateQueries({ queryKey: ["telegram-notification-status"] });
      qc.invalidateQueries({ queryKey: ["telegram-notification-logs"] });
      if (result.success) {
        toast.success(t("admin.telegram.testSuccess"));
      } else {
        toast.error(t("admin.telegram.testFailed"), {
          description: result.errorMessage || result.errorCode || undefined,
        });
      }
    },
    onError: (err) =>
      toast.error(t("admin.telegram.testFailed"), {
        description: getErrorMessage(err),
      }),
  });

  return (
    <Card className="rounded-card border-border bg-white">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-mint text-primary">
            <Bot className="size-5" strokeWidth={1.75} />
          </span>
          <CardTitle className="text-base leading-[1.35] font-bold">
            {t("admin.telegram.title")}
          </CardTitle>
        </div>
        {status && (
          <Badge
            variant="plain"
            className={
              status.isReady
                ? "bg-brand-mint text-primary"
                : "bg-brand-red-tint text-destructive"
            }
          >
            {status.isReady
              ? t("admin.telegram.configured")
              : t("admin.telegram.notConfigured")}
          </Badge>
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
            <div className="space-y-1.5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("admin.telegram.desc")}
              </p>
              <p className="rounded-xl border border-border bg-brand-tint/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                {t("admin.telegram.setupHint")}
              </p>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Switch
                  checked={status.enabled}
                  disabled={isToggling}
                  onCheckedChange={(checked) => toggleAlerts(checked)}
                  aria-label={t("admin.telegram.enableLabel")}
                />
                <Label className="cursor-pointer text-sm font-semibold leading-relaxed">
                  {t("admin.telegram.enableLabel")}
                </Label>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isTesting}
                onClick={() => triggerTest()}
                className="w-full gap-2 sm:w-auto"
              >
                <Send className="size-4" />
                {isTesting
                  ? t("admin.telegram.sendingTest")
                  : t("admin.telegram.sendTest")}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">
                  {t("admin.telegram.chatIds")}
                </Label>
                {status.maskedChatIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {status.maskedChatIds.map((cid) => (
                      <Badge
                        key={cid}
                        variant="outline"
                        className="font-mono text-xs"
                      >
                        {cid}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {t("admin.telegram.noChatIds")}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="tg-extra-chat-ids"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  {t("admin.telegram.extraChatIdsLabel")}
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="tg-extra-chat-ids"
                    value={extraInput}
                    onChange={(e) => setExtraInput(e.target.value)}
                    placeholder={t("admin.telegram.extraChatIdsPlaceholder")}
                    className="h-9 text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={isSavingChatIds}
                    onClick={() => saveExtraChatIds(extraInput)}
                    className="shrink-0"
                  >
                    {t("admin.telegram.saveChatIds")}
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-muted-foreground">
                {t("admin.telegram.recentLogs")}
              </p>
              {logs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border py-4 text-center text-sm text-muted-foreground">
                  {t("admin.telegram.noLogs")}
                </p>
              ) : (
                <div className="max-h-56 overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-brand-mint/70 text-foreground">
                      <tr>
                        <th className="px-3 py-2 font-semibold">
                          {t("admin.telegram.colTime")}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t("admin.telegram.colOrder")}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t("admin.telegram.colStatus")}
                        </th>
                        <th className="px-3 py-2 font-semibold">
                          {t("admin.telegram.colError")}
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
                            {log.orderNumber || "-"}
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
                            {log.errorMessage || log.providerMessageId || "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <PaginationNav
                page={logsMeta?.page ?? tgPage}
                totalPages={logsMeta?.totalPages ?? 0}
                pageParamKey="tgPage"
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
