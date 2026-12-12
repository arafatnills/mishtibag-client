"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Database, FileText } from "lucide-react";
import { getBackupHealth } from "@/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from "@/lib/i18n";

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DatabaseBackupCard() {
  const { t, formatDate, formatNumber } = useTranslation();

  const { data: res, isLoading } = useQuery({
    queryKey: ["admin-backup-health"],
    queryFn: getBackupHealth,
  });

  const health = res?.data;

  return (
    <Card className="rounded-card border-border bg-white">
      <CardHeader className="border-b border-border/60 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-mint text-primary">
              <Database className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base font-bold">
                {t("admin.backup.title")}
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("admin.backup.subtitle")}
              </p>
            </div>
          </div>

          {health && (
            <Badge
              variant="plain"
              className={
                health.isStaleOrMissing
                  ? "border-brand-red-border bg-brand-red-tint text-destructive"
                  : "border-primary/20 bg-brand-mint text-primary"
              }
            >
              {health.isStaleOrMissing ? (
                <AlertTriangle className="size-3.5" />
              ) : (
                <CheckCircle2 className="size-3.5" />
              )}
              <span>
                {health.isStaleOrMissing
                  ? t("admin.backup.warning")
                  : t("admin.backup.healthy")}
              </span>
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {isLoading || !health ? (
          <Skeleton className="h-20 w-full" />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-brand-green-tint/40 p-3">
                <p className="text-xs text-muted-foreground">
                  {t("admin.backup.lastAt")}
                </p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {health.lastBackupAt
                    ? formatDate(health.lastBackupAt, true)
                    : t("admin.backup.never")}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-brand-green-tint/40 p-3">
                <p className="text-xs text-muted-foreground">
                  {t("admin.backup.age")}
                </p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {health.ageHours !== null
                    ? t("admin.backup.hoursAgo", {
                        hours: formatNumber(health.ageHours),
                      })
                    : "—"}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-brand-green-tint/40 p-3">
                <p className="text-xs text-muted-foreground">
                  {t("admin.backup.size")}
                </p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {formatFileSize(health.lastBackupSizeBytes)}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-brand-green-tint/40 p-3">
                <p className="text-xs text-muted-foreground">
                  {t("admin.backup.source")}
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-foreground">
                  {health.lastBackupSource || "—"}
                </p>
              </div>
            </div>

            {health.isStaleOrMissing && (
              <div className="rounded-xl border border-brand-red-border bg-brand-red-tint/70 px-3.5 py-2.5 text-xs text-destructive">
                {t("admin.backup.staleNote")}
              </div>
            )}

            <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
              <FileText className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{t("admin.backup.guideNote")}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
