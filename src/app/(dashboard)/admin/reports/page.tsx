"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Download,
  Package,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Truck,
} from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import {
  downloadReportCsv,
  getReportAbandonedCarts,
  getReportCoupons,
  getReportCourier,
  getReportOverview,
  getReportSalesByDay,
  getReportSalesByDistrict,
  getReportSalesByProduct,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { getErrorMessage } from "@/utils/getErrorMessage";

function getDhakaDateStr(offsetDays = 0): string {
  const now = new Date();
  const target = new Date(now.getTime() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

function getDhakaMonthStartStr(): string {
  const today = getDhakaDateStr(0);
  return `${today.slice(0, 8)}01`;
}

function computeSpanDays(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00+06:00`);
  const b = new Date(`${to}T00:00:00+06:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 9999;
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
}

const chartConfig = {
  sales: {
    label: "বিক্রয় (৳)",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

function formatDeltaSuffix(
  pct: number | null,
  formatNumber: (n: number | string) => string,
): string {
  if (pct === null) return "";
  return ` (${pct >= 0 ? `+${formatNumber(pct)}` : formatNumber(pct)}%)`;
}

function AdminReportsContent() {
  const { t, formatPrice, formatNumber, pick } = useTranslation();
  const { getParam, getNumParam, setParams } = useUrlFilters();

  const defaultFrom = useMemo(() => getDhakaDateStr(-29), []);
  const defaultTo = useMemo(() => getDhakaDateStr(0), []);

  const dateFrom = getParam("dateFrom") || defaultFrom;
  const dateTo = getParam("dateTo") || defaultTo;
  const prodPage = getNumParam("prodPage", 1, 1, 1000);
  const distPage = getNumParam("distPage", 1, 1, 1000);

  const [downloadingType, setDownloadingType] = useState<string | null>(null);

  const spanDays = computeSpanDays(dateFrom, dateTo);
  const isRangeValid =
    Boolean(dateFrom) &&
    Boolean(dateTo) &&
    dateFrom <= dateTo &&
    spanDays >= 1 &&
    spanDays <= 366;

  const baseParams = useMemo(() => ({ dateFrom, dateTo }), [dateFrom, dateTo]);

  const { data: overviewRes, isLoading: isOverviewLoading } = useQuery({
    queryKey: ["report-overview", baseParams],
    queryFn: () => getReportOverview(baseParams),
    enabled: isRangeValid,
  });

  const { data: dailyRes } = useQuery({
    queryKey: ["report-daily", baseParams],
    queryFn: () => getReportSalesByDay(baseParams),
    enabled: isRangeValid,
  });

  const { data: productRes } = useQuery({
    queryKey: ["report-products", baseParams, prodPage],
    queryFn: () =>
      getReportSalesByProduct({
        ...baseParams,
        page: prodPage,
        limit: PAGINATION_LIMITS.ADMIN_REPORTS_PRODUCTS,
      }),
    placeholderData: keepPreviousData,
    enabled: isRangeValid,
  });

  const { data: districtRes } = useQuery({
    queryKey: ["report-districts", baseParams, distPage],
    queryFn: () =>
      getReportSalesByDistrict({
        ...baseParams,
        page: distPage,
        limit: PAGINATION_LIMITS.ADMIN_REPORTS_DISTRICTS,
      }),
    placeholderData: keepPreviousData,
    enabled: isRangeValid,
  });

  const { data: courierRes } = useQuery({
    queryKey: ["report-courier", baseParams],
    queryFn: () => getReportCourier(baseParams),
    enabled: isRangeValid,
  });

  const { data: couponsRes } = useQuery({
    queryKey: ["report-coupons", baseParams],
    queryFn: () => getReportCoupons(baseParams),
    enabled: isRangeValid,
  });

  const { data: abandonedRes } = useQuery({
    queryKey: ["report-abandoned", baseParams],
    queryFn: () => getReportAbandonedCarts(baseParams),
    enabled: isRangeValid,
  });

  const overview = overviewRes?.data;
  const dailySeries = dailyRes?.data?.series ?? [];
  const productRows = productRes?.data ?? [];
  const productMeta = productRes?.meta;
  const districtRows = districtRes?.data ?? [];
  const districtMeta = districtRes?.meta;
  const courierReport = courierRes?.data;
  const couponsList = couponsRes?.data?.coupons ?? [];
  const abandonedReport = abandonedRes?.data;

  const applyPreset = (from: string, to: string) => {
    setParams({ dateFrom: from, dateTo: to, prodPage: "", distPage: "" });
  };

  const handleExport = async (
    type: "orders" | "products" | "districts" | "customers",
  ) => {
    if (!isRangeValid) {
      toast.error(t("admin.reports.invalidRange"));
      return;
    }
    try {
      setDownloadingType(type);
      await downloadReportCsv(type, baseParams);
      toast.success(t("admin.reports.exportDone"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDownloadingType(null);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("admin.reports.title")}
        description={t("admin.reports.subtitle")}
      />

      {/* Date Range & Presets */}
      <Card className="rounded-card border-border bg-white">
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => applyPreset(getDhakaDateStr(-6), defaultTo)}
            >
              {t("admin.reports.preset7d")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => applyPreset(getDhakaDateStr(-29), defaultTo)}
            >
              {t("admin.reports.preset30d")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => applyPreset(getDhakaMonthStartStr(), defaultTo)}
            >
              {t("admin.reports.presetMonth")}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-lg">
            <div className="space-y-1.5">
              <Label htmlFor="report-date-from">
                {t("admin.reports.dateFrom")}
              </Label>
              <Input
                id="report-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) =>
                  setParams({
                    dateFrom: e.target.value,
                    prodPage: "",
                    distPage: "",
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-date-to">
                {t("admin.reports.dateTo")}
              </Label>
              <Input
                id="report-date-to"
                type="date"
                value={dateTo}
                onChange={(e) =>
                  setParams({
                    dateTo: e.target.value,
                    prodPage: "",
                    distPage: "",
                  })
                }
              />
            </div>
          </div>

          {!isRangeValid && (
            <div className="flex items-center gap-2 rounded-xl border border-brand-red-border bg-brand-red-tint px-3.5 py-2.5 text-xs text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              <span>{t("admin.reports.invalidRange")}</span>
            </div>
          )}

          {/* CSV Export Toolbar */}
          <div className="space-y-2 border-t border-border/60 pt-4">
            <p className="text-xs font-semibold text-foreground">
              {t("admin.reports.exportTitle")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!isRangeValid || downloadingType !== null}
                onClick={() => handleExport("orders")}
                className="gap-1.5"
              >
                <Download className="size-4" />
                {downloadingType === "orders"
                  ? t("admin.reports.exporting")
                  : t("admin.reports.exportOrders")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!isRangeValid || downloadingType !== null}
                onClick={() => handleExport("products")}
                className="gap-1.5"
              >
                <Download className="size-4" />
                {downloadingType === "products"
                  ? t("admin.reports.exporting")
                  : t("admin.reports.exportProducts")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!isRangeValid || downloadingType !== null}
                onClick={() => handleExport("districts")}
                className="gap-1.5"
              >
                <Download className="size-4" />
                {downloadingType === "districts"
                  ? t("admin.reports.exporting")
                  : t("admin.reports.exportDistricts")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!isRangeValid || downloadingType !== null}
                onClick={() => handleExport("customers")}
                className="gap-1.5"
              >
                <Download className="size-4" />
                {downloadingType === "customers"
                  ? t("admin.reports.exporting")
                  : t("admin.reports.exportCustomers")}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {t("admin.reports.customersPiiWarning")}
            </p>
          </div>
        </CardContent>
      </Card>

      {isRangeValid &&
        (isOverviewLoading ? (
          <AdminTableSkeleton rows={6} />
        ) : overview ? (
          <>
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <AdminStatCard
                icon={TrendingUp}
                title={t("admin.reports.validSales")}
                value={formatPrice(overview.summary.grossSales)}
                sub={`${t("admin.reports.vsPrev")}: ${formatPrice(overview.comparison.prevGrossSales)}${formatDeltaSuffix(overview.comparison.salesChangePct, formatNumber)}`}
              />
              <AdminStatCard
                icon={ShoppingCart}
                title={t("admin.reports.validOrders")}
                value={formatNumber(overview.summary.validOrdersCount)}
                sub={`${t("admin.reports.vsPrev")}: ${formatNumber(overview.comparison.prevValidOrdersCount)}${formatDeltaSuffix(overview.comparison.ordersChangePct, formatNumber)}`}
              />
              <AdminStatCard
                icon={Package}
                title={t("admin.reports.aov")}
                value={formatPrice(overview.summary.avgOrderValue)}
                sub={`${t("admin.reports.vsPrev")}: ${formatPrice(overview.comparison.prevAvgOrderValue)}${formatDeltaSuffix(overview.comparison.aovChangePct, formatNumber)}`}
                iconClassName="bg-muted text-foreground"
              />
              <AdminStatCard
                icon={TrendingDown}
                title={t("admin.reports.cancelledReturned")}
                value={`${formatNumber(overview.summary.cancelledCount + overview.summary.returnedCount)}`}
                sub={`${formatPrice(overview.summary.cancelledAmount + overview.summary.returnedAmount)}`}
                iconClassName="bg-brand-red-tint text-destructive"
              />
            </div>

            {/* Daily Sales Chart */}
            <Card className="rounded-card border-border bg-white">
              <CardHeader className="border-b border-border/60 pb-3">
                <CardTitle className="text-base font-bold">
                  {t("admin.reports.dailyChartTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                {dailySeries.length === 0 ? (
                  <AdminEmptyState
                    icon={TrendingUp}
                    title={t("admin.reports.noData")}
                  />
                ) : (
                  <ChartContainer
                    config={chartConfig}
                    className="h-64 w-full sm:h-72"
                  >
                    <BarChart data={dailySeries}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        fontSize={12}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                        width={56}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar
                        dataKey="sales"
                        fill="var(--primary)"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>

            {/* Sales by Product & Sales by District */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card className="rounded-card border-border bg-white">
                <CardHeader className="border-b border-border/60 pb-3">
                  <CardTitle className="text-base font-bold">
                    {t("admin.reports.productsTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {productRows.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      {t("admin.reports.noData")}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-brand-mint/70">
                          <TableRow>
                            <TableHead>
                              {t("admin.reports.productName")}
                            </TableHead>
                            <TableHead className="text-right">
                              {t("admin.reports.paidQty")}
                            </TableHead>
                            <TableHead className="text-right">
                              {t("admin.reports.freeQty")}
                            </TableHead>
                            <TableHead className="text-right">
                              {t("admin.reports.revenue")}
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {productRows.map((row) => (
                            <TableRow
                              key={`${row.productId || "deleted"}-${row.productNameEn}`}
                            >
                              <TableCell className="max-w-[180px] truncate font-medium">
                                {pick(row.productNameBn, row.productNameEn)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(row.paidQuantity)}
                              </TableCell>
                              <TableCell className="text-right text-muted-foreground">
                                {formatNumber(row.freeQuantity)}
                              </TableCell>
                              <TableCell className="text-right font-bold text-primary">
                                {formatPrice(row.revenue)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                  {productMeta && productMeta.totalPages > 1 && (
                    <PaginationNav
                      page={productMeta.page}
                      totalPages={productMeta.totalPages}
                      pageParamKey="prodPage"
                    />
                  )}
                </CardContent>
              </Card>

              <Card className="rounded-card border-border bg-white">
                <CardHeader className="border-b border-border/60 pb-3">
                  <CardTitle className="text-base font-bold">
                    {t("admin.reports.districtsTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {districtRows.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      {t("admin.reports.noData")}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-brand-mint/70">
                          <TableRow>
                            <TableHead>
                              {t("admin.manualOrder.districtLabel")}
                            </TableHead>
                            <TableHead className="text-right">
                              {t("admin.reports.ordersCount")}
                            </TableHead>
                            <TableHead className="text-right">
                              {t("admin.reports.revenue")}
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {districtRows.map((row) => (
                            <TableRow key={row.districtId}>
                              <TableCell className="font-medium">
                                {row.districtName}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(row.ordersCount)}
                              </TableCell>
                              <TableCell className="text-right font-bold text-primary">
                                {formatPrice(row.sales)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                  {districtMeta && districtMeta.totalPages > 1 && (
                    <PaginationNav
                      page={districtMeta.page}
                      totalPages={districtMeta.totalPages}
                      pageParamKey="distPage"
                    />
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Payments, Courier, Coupons, Abandoned */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              <Card className="rounded-card border-border bg-white">
                <CardHeader className="border-b border-border/60 pb-3">
                  <CardTitle className="text-base font-bold">
                    {t("admin.reports.paymentsTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-4 text-sm">
                  {overview.ordersByPaymentMethod.map((pm) => (
                    <div
                      key={pm.method}
                      className="flex items-center justify-between rounded-xl border border-border px-3 py-2"
                    >
                      <span className="font-semibold">{pm.method}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatNumber(pm.count)} ·{" "}
                        <strong className="text-foreground">
                          {formatPrice(pm.amount)}
                        </strong>
                      </span>
                    </div>
                  ))}
                  {overview.ordersBySource.map((src) => (
                    <div
                      key={src.source}
                      className="flex items-center justify-between rounded-xl border border-border/60 bg-brand-green-tint/30 px-3 py-2 text-xs"
                    >
                      <span>{src.source}</span>
                      <span>
                        {formatNumber(src.count)} ({formatPrice(src.amount)})
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="rounded-card border-border bg-white">
                <CardHeader className="border-b border-border/60 pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <Truck className="size-4 text-primary" />
                    {t("admin.reports.courierTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 pt-4 text-xs">
                  {courierReport ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-border p-2.5">
                        <p className="text-muted-foreground">Booked</p>
                        <p className="mt-0.5 text-base font-bold">
                          {formatNumber(courierReport.summary.bookedCount)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border p-2.5">
                        <p className="text-muted-foreground">Delivered</p>
                        <p className="mt-0.5 text-base font-bold text-primary">
                          {formatNumber(courierReport.summary.deliveredCount)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border p-2.5">
                        <p className="text-muted-foreground">Returned</p>
                        <p className="mt-0.5 text-base font-bold">
                          {formatNumber(courierReport.summary.returnedCount)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border p-2.5">
                        <p className="text-muted-foreground">COD Total</p>
                        <p className="mt-0.5 text-base font-bold">
                          {formatPrice(courierReport.summary.codTotal)}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>

              <Card className="rounded-card border-border bg-white">
                <CardHeader className="border-b border-border/60 pb-3">
                  <CardTitle className="text-base font-bold">
                    {t("admin.reports.couponsTitle")} &{" "}
                    {t("admin.reports.abandonedTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-4 text-xs">
                  {abandonedReport && (
                    <div className="rounded-xl border border-border bg-brand-green-tint/40 p-3">
                      <p className="font-semibold text-foreground">
                        {t("admin.reports.abandonedTitle")}
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        Total:{" "}
                        {formatNumber(abandonedReport.summary.totalCarts)} ·
                        Recovered:{" "}
                        {formatNumber(abandonedReport.summary.recoveredCount)} (
                        {formatNumber(abandonedReport.summary.recoveryRatePct)}
                        %)
                      </p>
                    </div>
                  )}
                  {couponsList.length === 0 ? (
                    <p className="text-muted-foreground">
                      {t("admin.reports.noData")}
                    </p>
                  ) : (
                    couponsList.map((cp) => (
                      <div
                        key={cp.couponCode}
                        className="flex items-center justify-between rounded-xl border border-border px-3 py-2"
                      >
                        <span className="font-mono font-bold">
                          {cp.couponCode}
                        </span>
                        <span>
                          {formatNumber(cp.usesCount)}x · -
                          {formatPrice(cp.totalDiscount)}
                        </span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null)}
    </div>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} />}>
      <AdminReportsContent />
    </Suspense>
  );
}
