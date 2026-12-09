"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect } from "react";
import { getSteadfastLogs } from "@/api";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { SteadfastCourierCard } from "@/components/admin/SteadfastCourierCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PaginationNav } from "@/components/ui/pagination-nav";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { getCourierStatusInfo } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";

const PROC_OPTS = ["", "PROCESSED", "IGNORED", "FAILED"] as const;

const PROC_BADGE: Record<string, string> = {
  PROCESSED: "bg-brand-mint text-primary border-primary/20",
  IGNORED: "bg-muted text-muted-foreground border-border",
  FAILED: "bg-brand-red-tint text-destructive border-brand-red-border",
};

function AdminCourierContent() {
  const { t, lang, formatDate } = useTranslation();
  const { getEnumParam, getNumParam, setParams } = useUrlFilters();
  const logPage = getNumParam("logPage", 1, 1, 1000);
  const procStatus = getEnumParam<(typeof PROC_OPTS)[number]>(
    "processingStatus",
    PROC_OPTS,
    "",
  );

  const { data: logsRes } = useQuery({
    queryKey: ["steadfast-event-logs", logPage, procStatus],
    queryFn: () =>
      getSteadfastLogs({
        page: logPage,
        limit: 15,
        processingStatus: procStatus || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const logs = logsRes?.data ?? [];
  const meta = logsRes?.meta;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && logPage > meta.totalPages) {
      setParams({ logPage: meta.totalPages }, { resetPage: false });
    }
  }, [meta, logPage, setParams]);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.courier.title")}
        description={t("admin.courier.subtitle")}
        actions={
          <Button asChild variant="outline" className="w-full gap-2 sm:w-auto">
            <Link href="/admin/orders">
              <ShoppingCart className="size-4" strokeWidth={1.75} />
              <span>{t("admin.courier.viewOrders")}</span>
            </Link>
          </Button>
        }
      />

      <SteadfastCourierCard />

      <Card className="rounded-card border-border bg-white">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base font-bold leading-[1.35]">
            {t("admin.courier.logsTitle")}
          </CardTitle>
          <Select
            value={procStatus || "ALL"}
            onValueChange={(v) =>
              setParams(
                { processingStatus: v === "ALL" ? "" : v, logPage: 1 },
                { resetPage: false },
              )
            }
          >
            <SelectTrigger className="w-full rounded-xl border-border sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">
                {t("availability.filter.all")}
              </SelectItem>
              <SelectItem value="PROCESSED">PROCESSED</SelectItem>
              <SelectItem value="IGNORED">IGNORED</SelectItem>
              <SelectItem value="FAILED">FAILED</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="space-y-3">
          {logs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
              {t("admin.courier.noLogs")}
            </p>
          ) : (
            <div className="space-y-2">
              {logs.map((ev) => {
                const statusInfo = ev.status
                  ? getCourierStatusInfo(ev.status)
                  : null;
                return (
                  <div
                    key={ev.id}
                    className="flex flex-col gap-2 rounded-xl border border-border/80 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="text-[11px]">
                          {ev.source}
                        </Badge>
                        {ev.order?.orderNumber && (
                          <span className="font-mono font-bold text-primary">
                            {ev.order.orderNumber}
                          </span>
                        )}
                        {ev.order?.trackingCode && (
                          <span className="font-mono text-muted-foreground">
                            #{ev.order.trackingCode}
                          </span>
                        )}
                      </div>
                      {ev.note && (
                        <p className="leading-relaxed text-muted-foreground">
                          {ev.note}
                        </p>
                      )}
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(ev.createdAt, true)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {statusInfo && (
                        <Badge variant="plain" className={statusInfo.color}>
                          {lang === "en" ? statusInfo.en : statusInfo.bn}
                        </Badge>
                      )}
                      <Badge
                        variant="plain"
                        className={
                          PROC_BADGE[ev.processingStatus] ||
                          "border-border bg-muted text-muted-foreground"
                        }
                      >
                        {ev.processingStatus}
                      </Badge>
                    </div>
                  </div>
                );
              })}

              <PaginationNav
                page={meta?.page ?? logPage}
                totalPages={meta?.totalPages ?? 0}
                pageParamKey="logPage"
                className="pt-2"
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminCourierPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminCourierContent />
    </Suspense>
  );
}
