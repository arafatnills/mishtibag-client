"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Banknote,
  CalendarDays,
  Clock,
  ShoppingCart,
  TrendingUp,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { getDashboardAnalytics } from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";

const RANGES = ["today", "7d", "30d"] as const;
type DashboardRange = (typeof RANGES)[number];

function DashboardContent() {
  const { getEnumParam, setParams } = useUrlFilters();
  const range = getEnumParam<DashboardRange>("range", RANGES, "30d");
  const { t, pick, formatPrice, formatNumber, orderStatusLabel } =
    useTranslation();

  const chartConfig = {
    revenue: {
      label: t("common.price"),
      color: "#0A7D35",
    },
  } satisfies ChartConfig;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-analytics", range],
    queryFn: () => getDashboardAnalytics({ range }),
    placeholderData: keepPreviousData,
  });

  const analytics = data?.data;

  if (isLoading && !analytics) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52 rounded-xl" />
          <Skeleton className="h-4 w-72 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {["stat-1", "stat-2", "stat-3", "stat-4"].map((k) => (
            <Skeleton key={k} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-72 rounded-2xl lg:col-span-8" />
          <Skeleton className="h-72 rounded-2xl lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  const stats = [
    {
      title: t("admin.dashboard.todaySales"),
      value: formatPrice(analytics.sales.today.revenue),
      sub: t("admin.dashboard.ordersCount", {
        count: formatNumber(analytics.sales.today.orders),
      }),
      icon: Banknote,
      color: "text-primary bg-brand-mint",
    },
    {
      title: t("admin.dashboard.weekSales"),
      value: formatPrice(analytics.sales.week.revenue),
      sub: t("admin.dashboard.ordersCount", {
        count: formatNumber(analytics.sales.week.orders),
      }),
      icon: TrendingUp,
      color: "text-primary bg-brand-green-tint",
    },
    {
      title: t("admin.dashboard.monthSales"),
      value: formatPrice(analytics.sales.month.revenue),
      sub: t("admin.dashboard.ordersCount", {
        count: formatNumber(analytics.sales.month.orders),
      }),
      icon: CalendarDays,
      color: "text-primary bg-brand-mint",
    },
    {
      title: t("admin.dashboard.pendingBkash"),
      value: formatNumber(analytics.pendingBkashCount),
      sub: t("admin.dashboard.totalOrders", {
        count: formatNumber(analytics.totalOrders),
      }),
      icon: Clock,
      color: "text-foreground bg-brand-honey-tint",
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("admin.dashboard.title")}
        description={t("admin.dashboard.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-border bg-white p-1">
              {RANGES.map((r) => (
                <Button
                  key={r}
                  type="button"
                  size="sm"
                  variant={range === r ? "default" : "ghost"}
                  onClick={() =>
                    setParams({ range: r }, { defaults: { range: "30d" } })
                  }
                  className="h-8 rounded-lg px-3 text-xs"
                >
                  {t(`admin.dashboard.range.${r}`)}
                </Button>
              ))}
            </div>
            {analytics.pendingBkashCount > 0 && (
              <Link
                href="/admin/orders?paymentStatus=PENDING_VERIFICATION"
                className="inline-flex min-h-10 items-center rounded-full border border-brand-honey/40 bg-brand-honey-tint px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-brand-honey/25"
              >
                {t("admin.dashboard.pendingBkashAlert", {
                  count: formatNumber(analytics.pendingBkashCount),
                })}
              </Link>
            )}
          </div>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <AdminStatCard
            key={s.title}
            title={s.title}
            value={s.value}
            sub={s.sub}
            icon={s.icon}
            iconClassName={s.color}
          />
        ))}
      </div>

      {analytics.abandonedSummary && (
        <Link
          href="/admin/abandoned-carts"
          className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-white px-4 py-3 transition-colors hover:border-primary/40"
        >
          <div className="flex items-center gap-2.5 text-sm font-bold text-foreground">
            <ShoppingCart className="size-4 text-primary" strokeWidth={1.75} />
            <span>{t("admin.abandoned.title")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <span>
              {t("admin.abandoned.stat7d")}:{" "}
              <strong className="text-primary">
                {formatNumber(analytics.abandonedSummary.abandoned7d)}
              </strong>
            </span>
            <span>
              {t("admin.abandoned.statRecovered")}:{" "}
              <strong className="text-primary">
                {formatNumber(analytics.abandonedSummary.recoveredCount)}
              </strong>
            </span>
            <span>
              {t("admin.abandoned.statRevenue")}:{" "}
              <strong className="text-primary">
                {formatPrice(analytics.abandonedSummary.recoveredRevenue)}
              </strong>
            </span>
          </div>
        </Link>
      )}

      {analytics.courierSummary && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-white px-4 py-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <Truck
              className="size-4 shrink-0 text-primary"
              strokeWidth={1.75}
            />
            <span>{t("admin.dashboard.courierTitle")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <Link
              href="/admin/orders?courierBooked=yes"
              className="hover:underline"
            >
              {t("admin.dashboard.courierBooked")}:{" "}
              <strong className="text-primary">
                {formatNumber(analytics.courierSummary.bookedCount)}
              </strong>
            </Link>
            <Link
              href="/admin/orders?courierBooked=yes&status=SHIPPED"
              className="hover:underline"
            >
              {t("admin.dashboard.courierInDelivery")}:{" "}
              <strong className="text-primary">
                {formatNumber(analytics.courierSummary.inDeliveryCount)}
              </strong>
            </Link>
            <Link
              href="/admin/orders?courierBooked=yes&status=DELIVERED"
              className="hover:underline"
            >
              {t("admin.dashboard.courierDelivered")}:{" "}
              <strong className="text-primary">
                {formatNumber(analytics.courierSummary.deliveredCount)}
              </strong>
            </Link>
            <Link
              href="/admin/orders?courierBooked=yes&status=RETURNED"
              className="hover:underline"
            >
              {t("admin.dashboard.courierReturned")}:{" "}
              <strong className="text-foreground">
                {formatNumber(analytics.courierSummary.returnedCount)}
              </strong>
            </Link>
            {analytics.courierSummary.attentionCount > 0 && (
              <Link
                href="/admin/orders?courierAttention=true"
                className="rounded-full bg-brand-honey-tint px-2.5 py-0.5 font-semibold text-foreground hover:underline"
              >
                {t("admin.dashboard.courierAttention")}:{" "}
                <strong>
                  {formatNumber(analytics.courierSummary.attentionCount)}
                </strong>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Order Status Breakdown */}
      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
        {(
          Object.keys(ORDER_STATUS_LABELS) as Array<
            keyof typeof ORDER_STATUS_LABELS
          >
        ).map((status) => (
          <Link
            key={status}
            href={`/admin/orders?status=${status}`}
            className="flex items-center justify-between gap-2 rounded-card border border-border bg-white px-3.5 py-2.5 text-xs transition-colors hover:border-primary/40 sm:justify-start"
          >
            <Badge
              variant="plain"
              className={ORDER_STATUS_LABELS[status].color}
            >
              {orderStatusLabel(status)}
            </Badge>
            <span className="text-sm font-bold">
              {formatNumber(analytics.ordersByStatus[status] || 0)}
            </span>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Revenue Chart */}
        <Card className="min-w-0 rounded-card border-border bg-white lg:col-span-8">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold leading-[1.35]">
              {t("admin.dashboard.revenueChart")}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-4 sm:px-6">
            <ChartContainer
              config={chartConfig}
              className="h-56 w-full sm:h-72"
            >
              <AreaChart
                data={analytics.revenueSeries}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  minTickGap={20}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={44}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0A7D35"
                  fill="#E9F7E6"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Low Stock Alerts */}
        <Card className="min-w-0 rounded-card border-border bg-white lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold leading-[1.35]">
              <AlertTriangle
                className="size-4 shrink-0 text-brand-honey"
                strokeWidth={1.75}
              />
              {t("admin.dashboard.lowStock")}
            </CardTitle>
            <Link
              href="/admin/products?stock=low"
              className="text-xs font-semibold text-primary hover:underline"
            >
              {t("admin.dashboard.viewAll")}
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {analytics.lowStockProducts.length === 0 ? (
              <p className="rounded-xl bg-muted/60 p-4 text-center text-sm leading-relaxed text-muted-foreground">
                {t("admin.dashboard.stockHealthy")}
              </p>
            ) : (
              analytics.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5 text-sm last:border-none last:pb-0"
                >
                  <span className="min-w-0 truncate font-medium">
                    {pick(p.nameBn, p.nameEn)}
                  </span>
                  <Badge variant="destructive" className="shrink-0">
                    {t("admin.dashboard.remaining", {
                      count: formatNumber(p.stock),
                    })}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders & Top Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="min-w-0 rounded-card border-border bg-white lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold leading-[1.35]">
              <ShoppingCart className="size-4 shrink-0 text-primary" />
              {t("admin.dashboard.recentOrders")}
            </CardTitle>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-primary hover:underline"
            >
              {t("admin.dashboard.allOrders")}
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.recentOrders.length === 0 ? (
              <AdminEmptyState
                icon={ShoppingCart}
                title={t("admin.dashboard.noOrders")}
                description={t("admin.dashboard.noOrdersDesc")}
                className="border-none py-6"
              />
            ) : (
              analytics.recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/20 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-foreground">
                      {o.orderNumber} — {o.customerName}
                    </p>
                    <p className="text-xs leading-normal text-muted-foreground">
                      {o.phone} · {o.districtName}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="plain"
                      className={PAYMENT_STATUS_LABELS[o.paymentStatus].color}
                    >
                      {o.paymentMethod}
                    </Badge>
                    <Badge
                      variant="plain"
                      className={ORDER_STATUS_LABELS[o.orderStatus].color}
                    >
                      {orderStatusLabel(o.orderStatus)}
                    </Badge>
                    <span className="font-bold text-primary">
                      {formatPrice(o.grandTotal)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-card border-border bg-white lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold leading-[1.35]">
              {t("admin.dashboard.topProducts")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.topProducts.length === 0 ? (
              <p className="rounded-xl bg-muted/60 p-4 text-center text-sm text-muted-foreground">
                {t("common.noData")}
              </p>
            ) : (
              analytics.topProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5 text-sm last:border-none last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold">
                      {pick(p.nameBn, p.nameEn)}
                    </p>
                    <p className="text-xs leading-normal text-muted-foreground">
                      {t("common.price")}: {formatPrice(p.effectivePrice)}
                    </p>
                  </div>
                  <Badge variant="success" className="shrink-0">
                    {t("admin.dashboard.soldCount", {
                      count: formatNumber(p.soldCount),
                    })}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {["f-1", "f-2", "f-3", "f-4"].map((k) => (
            <Skeleton key={k} className="h-28 rounded-2xl" />
          ))}
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
