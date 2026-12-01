"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Banknote,
  CalendarDays,
  Clock,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { getDashboardAnalytics } from "@/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatBDT,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  toBanglaDigits,
} from "@/lib/format";

const chartConfig = {
  revenue: {
    label: "বিক্রি (৳)",
    color: "#BB020E",
  },
} satisfies ChartConfig;

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: getDashboardAnalytics,
  });

  const analytics = data?.data;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={`ad-sk-${i}`} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  if (!analytics) return null;

  const stats = [
    {
      title: "আজকের বিক্রি",
      value: formatBDT(analytics.sales.today.revenue),
      sub: `${toBanglaDigits(analytics.sales.today.orders)}টি অর্ডার`,
      icon: Banknote,
      color: "text-primary bg-brand-red-tint",
    },
    {
      title: "৭ দিনের বিক্রি",
      value: formatBDT(analytics.sales.week.revenue),
      sub: `${toBanglaDigits(analytics.sales.week.orders)}টি অর্ডার`,
      icon: TrendingUp,
      color: "text-secondary bg-brand-green-tint",
    },
    {
      title: "৩০ দিনের বিক্রি",
      value: formatBDT(analytics.sales.month.revenue),
      sub: `${toBanglaDigits(analytics.sales.month.orders)}টি অর্ডার`,
      icon: CalendarDays,
      color: "text-brand-gur bg-[#FFF1D6]",
    },
    {
      title: "পেন্ডিং বিকাশ যাচাই",
      value: toBanglaDigits(analytics.pendingBkashCount),
      sub: `মোট অর্ডার: ${toBanglaDigits(analytics.totalOrders)}`,
      icon: Clock,
      color: "text-amber-700 bg-amber-100",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-subtitle text-foreground">ড্যাশবোর্ড ওভারভিউ</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Mishtibag-এর বিক্রি, অর্ডার ও স্টকের সারসংক্ষেপ
          </p>
        </div>
        {analytics.pendingBkashCount > 0 && (
          <Link
            href="/admin/orders"
            className="rounded-full bg-amber-100 px-4 py-2 text-sm font-bold text-amber-800 transition-colors hover:bg-amber-200"
          >
            {toBanglaDigits(analytics.pendingBkashCount)}টি বিকাশ পেমেন্ট যাচাই বাকি
          </Link>
        )}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.title}>
            <CardContent className="flex items-center justify-between gap-3 px-5">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">
                  {s.title}
                </p>
                <p className="mt-1 text-2xl leading-snug font-extrabold text-foreground">
                  {s.value}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{s.sub}</p>
              </div>
              <div
                className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${s.color}`}
              >
                <s.icon className="size-6" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Order Status Breakdown */}
      <div className="flex flex-wrap gap-2">
        {(
          Object.keys(ORDER_STATUS_LABELS) as Array<
            keyof typeof ORDER_STATUS_LABELS
          >
        ).map((status) => (
          <div
            key={status}
            className="flex items-center gap-2 rounded-2xl border border-border bg-white px-3.5 py-2 text-xs shadow-xs"
          >
            <Badge
              variant="plain"
              className={ORDER_STATUS_LABELS[status].color}
            >
              {ORDER_STATUS_LABELS[status].bn}
            </Badge>
            <span className="text-sm font-extrabold">
              {toBanglaDigits(analytics.ordersByStatus[status] || 0)}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Revenue Chart */}
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-base font-bold">
              গত ১৪ দিনের বিক্রির গ্রাফ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-64 w-full">
              <AreaChart data={analytics.revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />
                <YAxis tickLine={false} axisLine={false} fontSize={12} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#BB020E"
                  fill="#FDECEE"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Low Stock Alerts */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <AlertTriangle className="size-4 text-brand-mango" />
              লো-স্টক সতর্কতা
            </CardTitle>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-primary hover:underline"
            >
              সব দেখুন
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {analytics.lowStockProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                সব পণ্যের পর্যাপ্ত স্টক আছে।
              </p>
            ) : (
              analytics.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between border-b border-border/60 pb-2 text-sm last:border-none"
                >
                  <span className="truncate pr-2 font-medium">{p.nameBn}</span>
                  <Badge variant="destructive">
                    {toBanglaDigits(p.stock)} বাকি
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders & Top Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <ShoppingCart className="size-4 text-primary" />
              সাম্প্রতিক অর্ডার
            </CardTitle>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-primary hover:underline"
            >
              সব অর্ডার
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                এখনো কোনো অর্ডার নেই।
              </p>
            ) : (
              analytics.recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5 text-sm last:border-none"
                >
                  <div>
                    <p className="font-bold text-foreground">
                      {o.orderNumber} — {o.customerName}
                    </p>
                    <p className="text-xs text-muted-foreground">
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
                      {ORDER_STATUS_LABELS[o.orderStatus].bn}
                    </Badge>
                    <span className="font-bold text-primary">
                      {formatBDT(o.grandTotal)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base font-bold">
              সর্বাধিক বিক্রিত পণ্য
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.topProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5 text-sm last:border-none"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold">{p.nameBn}</p>
                  <p className="text-xs text-muted-foreground">
                    মূল্য: {formatBDT(p.effectivePrice)}
                  </p>
                </div>
                <Badge variant="success">
                  বিক্রি: {toBanglaDigits(p.soldCount)}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
