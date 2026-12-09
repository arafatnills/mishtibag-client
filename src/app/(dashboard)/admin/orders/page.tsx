"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  MessageCircle,
  Phone,
  Printer,
  RotateCcw,
  ShoppingCart,
  XCircle,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getAdminOrderById,
  getAdminOrders,
  updateOrderPaymentStatus,
  updateOrderStatus,
  verifyBkashPayment,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import {
  AdminFilterChips,
  type FilterChip,
} from "@/components/admin/AdminFilterChips";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, SearchInput } from "@/components/ui/input";
import { PaginationNav } from "@/components/ui/pagination-nav";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { formatDeliveryRange } from "@/lib/availability";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

const ORDER_STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];
const PAYMENT_STATUSES = Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[];
const PAYMENT_METHODS = ["COD", "BKASH"] as const;
const SORT_ORDERS = ["desc", "asc"] as const;

function AdminOrdersContent() {
  const qc = useQueryClient();
  const {
    t,
    lang,
    pick,
    formatPrice,
    formatNumber,
    formatDate,
    orderStatusLabel,
    paymentStatusLabel,
  } = useTranslation();
  const { getParam, getEnumParam, getNumParam, setParams, clearParams } =
    useUrlFilters();

  const urlSearch = getParam("search", "");
  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 400);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      setParams({ search: debouncedSearch });
    }
  }, [debouncedSearch, urlSearch, setParams]);

  const orderStatus = getEnumParam<OrderStatus | "">(
    "status",
    ["", ...ORDER_STATUSES],
    "",
  );
  const paymentStatus = getEnumParam<PaymentStatus | "">(
    "paymentStatus",
    ["", ...PAYMENT_STATUSES],
    "",
  );
  const paymentMethod = getEnumParam<PaymentMethod | "">(
    "paymentMethod",
    ["", ...PAYMENT_METHODS],
    "",
  );
  const isPreOrder = getEnumParam<"" | "true" | "false">(
    "isPreOrder",
    ["", "true", "false"],
    "",
  );
  const dateFrom = getParam("dateFrom", "");
  const dateTo = getParam("dateTo", "");
  const sortOrder = getEnumParam<"asc" | "desc">(
    "sortOrder",
    SORT_ORDERS,
    "desc",
  );
  const page = getNumParam("page", 1, 1, 1000);
  const limit = PAGINATION_LIMITS.ADMIN_ORDERS;

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const activeFilterCount =
    (orderStatus ? 1 : 0) +
    (paymentStatus ? 1 : 0) +
    (paymentMethod ? 1 : 0) +
    (isPreOrder ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (sortOrder !== "desc" ? 1 : 0);

  const resetFilters = () => {
    setSearchInput("");
    clearParams();
  };

  const { data, isLoading } = useQuery({
    queryKey: [
      "admin-orders",
      {
        page,
        limit,
        search: urlSearch,
        orderStatus,
        paymentStatus,
        paymentMethod,
        isPreOrder,
        dateFrom,
        dateTo,
        sortOrder,
      },
    ],
    queryFn: () =>
      getAdminOrders({
        page,
        limit,
        search: urlSearch.trim() || undefined,
        orderStatus,
        paymentStatus,
        paymentMethod,
        isPreOrder,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        sortOrder,
      }),
    placeholderData: keepPreviousData,
  });

  const { data: detailRes, isLoading: isDetailLoading } = useQuery({
    queryKey: ["admin-order-detail", selectedOrderId],
    queryFn: () => getAdminOrderById(selectedOrderId as string),
    enabled: Boolean(selectedOrderId),
  });

  const orders = data?.data || [];
  const meta = data?.meta;
  const orderDetail = detailRes?.data?.order;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  const invalidateOrders = () => {
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
    qc.invalidateQueries({ queryKey: ["admin-order-detail"] });
    qc.invalidateQueries({ queryKey: ["admin-analytics"] });
  };

  const { mutate: changeStatus, isPending: isUpdatingStatus } = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      updateOrderStatus(id, { orderStatus: status }),
    onSuccess: () => {
      toast.success(t("admin.orders.statusUpdated"));
      invalidateOrders();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: changePaymentStatus } = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PaymentStatus }) =>
      updateOrderPaymentStatus(id, { paymentStatus: status }),
    onSuccess: () => {
      toast.success(t("admin.orders.paymentUpdated"));
      invalidateOrders();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: verifyBkash } = useMutation({
    mutationFn: ({
      paymentId,
      status,
    }: {
      paymentId: string;
      status: "PAID" | "FAILED";
    }) => verifyBkashPayment(paymentId, { status }),
    onSuccess: () => {
      toast.success(t("admin.orders.bkashUpdated"));
      invalidateOrders();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const chips: FilterChip[] = [];
  if (urlSearch) {
    chips.push({
      key: "search",
      label: `"${urlSearch}"`,
      onRemove: () => {
        setSearchInput("");
        setParams({ search: "" });
      },
    });
  }
  if (orderStatus) {
    chips.push({
      key: "status",
      label: orderStatusLabel(orderStatus),
      onRemove: () => setParams({ status: "" }),
    });
  }
  if (paymentStatus) {
    chips.push({
      key: "paymentStatus",
      label: paymentStatusLabel(paymentStatus),
      onRemove: () => setParams({ paymentStatus: "" }),
    });
  }
  if (paymentMethod) {
    chips.push({
      key: "paymentMethod",
      label: paymentMethod,
      onRemove: () => setParams({ paymentMethod: "" }),
    });
  }
  if (isPreOrder) {
    chips.push({
      key: "isPreOrder",
      label:
        isPreOrder === "true"
          ? t("admin.orders.preOrderOnly")
          : t("admin.orders.regularOnly"),
      onRemove: () => setParams({ isPreOrder: "" }),
    });
  }
  if (dateFrom) {
    chips.push({
      key: "dateFrom",
      label: `${t("admin.orders.dateFrom")}: ${dateFrom}`,
      onRemove: () => setParams({ dateFrom: "" }),
    });
  }
  if (dateTo) {
    chips.push({
      key: "dateTo",
      label: `${t("admin.orders.dateTo")}: ${dateTo}`,
      onRemove: () => setParams({ dateTo: "" }),
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.orders.title")}
        description={t("admin.orders.subtitle")}
      />

      {/* Filters Bar */}
      <div className="space-y-3 rounded-card border border-border bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 md:grid md:grid-cols-12">
          <div className="flex items-center gap-2 md:col-span-4">
            <SearchInput
              wrapperClassName="flex-1"
              placeholder={t("admin.orders.searchPlaceholder")}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />

            {/* Mobile filter Sheet trigger */}
            <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="relative shrink-0 md:hidden"
                  aria-label={t("common.filter")}
                >
                  <Filter className="size-4" />
                  <span>{t("common.filter")}</span>
                  {activeFilterCount > 0 && (
                    <span className="ml-0.5 inline-flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                      {formatNumber(activeFilterCount)}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl">
                <SheetHeader>
                  <SheetTitle>{t("common.filter")}</SheetTitle>
                </SheetHeader>
                <div className="space-y-4 px-4 pb-2">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {t("admin.orders.orderStatus")}
                    </p>
                    <Select
                      value={orderStatus || "ALL"}
                      onValueChange={(v) =>
                        setParams({ status: v === "ALL" ? "" : v })
                      }
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {t("admin.orders.allOrderStatus")}
                        </SelectItem>
                        {ORDER_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {orderStatusLabel(s)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {t("admin.orders.paymentStatus")}
                    </p>
                    <Select
                      value={paymentStatus || "ALL"}
                      onValueChange={(v) =>
                        setParams({ paymentStatus: v === "ALL" ? "" : v })
                      }
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {t("admin.orders.allPaymentStatus")}
                        </SelectItem>
                        {PAYMENT_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {paymentStatusLabel(s)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {t("admin.orders.paymentMethod")}
                    </p>
                    <Select
                      value={paymentMethod || "ALL"}
                      onValueChange={(v) =>
                        setParams({ paymentMethod: v === "ALL" ? "" : v })
                      }
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {t("admin.orders.allPaymentMethod")}
                        </SelectItem>
                        <SelectItem value="COD">COD</SelectItem>
                        <SelectItem value="BKASH">bKash</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {t("admin.orders.allOrderTypes")}
                    </p>
                    <Select
                      value={isPreOrder || "ALL"}
                      onValueChange={(v) =>
                        setParams({ isPreOrder: v === "ALL" ? "" : v })
                      }
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {t("admin.orders.allOrderTypes")}
                        </SelectItem>
                        <SelectItem value="true">
                          {t("admin.orders.preOrderOnly")}
                        </SelectItem>
                        <SelectItem value="false">
                          {t("admin.orders.regularOnly")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-muted-foreground">
                        {t("admin.orders.dateFrom")}
                      </p>
                      <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) =>
                          setParams({ dateFrom: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-muted-foreground">
                        {t("admin.orders.dateTo")}
                      </p>
                      <Input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setParams({ dateTo: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <SheetFooter className="flex-row gap-2 border-t bg-muted/40 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  {activeFilterCount > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetFilters}
                      className="flex-1"
                    >
                      {t("common.reset")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    onClick={() => setFilterSheetOpen(false)}
                    className="flex-1"
                  >
                    {t("common.apply")}
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop inline filters */}
          <div className="hidden gap-2.5 md:col-span-8 md:grid md:grid-cols-6">
            <Select
              value={orderStatus || "ALL"}
              onValueChange={(v) => setParams({ status: v === "ALL" ? "" : v })}
            >
              <SelectTrigger className="w-full rounded-xl border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  {t("admin.orders.allOrderStatus")}
                </SelectItem>
                {ORDER_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {orderStatusLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={paymentStatus || "ALL"}
              onValueChange={(v) =>
                setParams({ paymentStatus: v === "ALL" ? "" : v })
              }
            >
              <SelectTrigger className="w-full rounded-xl border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  {t("admin.orders.allPaymentStatus")}
                </SelectItem>
                {PAYMENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {paymentStatusLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={paymentMethod || "ALL"}
              onValueChange={(v) =>
                setParams({ paymentMethod: v === "ALL" ? "" : v })
              }
            >
              <SelectTrigger className="w-full rounded-xl border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  {t("admin.orders.allPaymentMethod")}
                </SelectItem>
                <SelectItem value="COD">COD</SelectItem>
                <SelectItem value="BKASH">bKash</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={isPreOrder || "ALL"}
              onValueChange={(v) =>
                setParams({ isPreOrder: v === "ALL" ? "" : v })
              }
            >
              <SelectTrigger className="w-full rounded-xl border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  {t("admin.orders.allOrderTypes")}
                </SelectItem>
                <SelectItem value="true">
                  {t("admin.orders.preOrderOnly")}
                </SelectItem>
                <SelectItem value="false">
                  {t("admin.orders.regularOnly")}
                </SelectItem>
              </SelectContent>
            </Select>

            <Input
              type="date"
              aria-label={t("admin.orders.dateFrom")}
              value={dateFrom}
              onChange={(e) => setParams({ dateFrom: e.target.value })}
            />
            <Input
              type="date"
              aria-label={t("admin.orders.dateTo")}
              value={dateTo}
              onChange={(e) => setParams({ dateTo: e.target.value })}
            />
          </div>
        </div>

        <AdminFilterChips chips={chips} onClearAll={resetFilters} />
      </div>

      {/* Orders List / Table */}
      {isLoading && orders.length === 0 ? (
        <AdminTableSkeleton rows={6} />
      ) : orders.length === 0 ? (
        <AdminEmptyState
          icon={ShoppingCart}
          title={t("admin.orders.emptyTitle")}
          description={t("admin.orders.emptyDesc")}
          action={
            (urlSearch || activeFilterCount > 0) && (
              <Button variant="outline" onClick={resetFilters}>
                <RotateCcw className="size-4" />
                {t("admin.orders.resetFilters")}
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {orders.map((o) => (
              <div
                key={o.id}
                className="space-y-3 rounded-card border border-border bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-primary">{o.orderNumber}</p>
                      {o.isPreOrder && (
                        <Badge className="border border-[#F2A516]/40 bg-[#FEF6E6] px-1.5 py-0 text-[10px] text-[#9A6506]">
                          {t("admin.orders.preOrderBadge")}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(o.createdAt)}
                    </p>
                  </div>
                  <Badge
                    variant="plain"
                    className={ORDER_STATUS_LABELS[o.orderStatus].color}
                  >
                    {orderStatusLabel(o.orderStatus)}
                  </Badge>
                </div>

                <div className="space-y-0.5 text-sm">
                  <p className="font-semibold text-foreground">
                    {o.customerName} · {o.phone}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {o.districtName}, {o.thanaName}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                  <div className="space-y-1">
                    <Badge
                      variant="plain"
                      className={PAYMENT_STATUS_LABELS[o.paymentStatus].color}
                    >
                      {o.paymentMethod} · {paymentStatusLabel(o.paymentStatus)}
                    </Badge>
                    {o.payment?.trxId && (
                      <p className="font-mono text-[11px] text-muted-foreground">
                        TrxID: {o.payment.trxId}
                      </p>
                    )}
                  </div>
                  <p className="text-base font-extrabold text-foreground">
                    {formatPrice(o.grandTotal)}
                  </p>
                </div>

                <Button
                  variant="outline"
                  onClick={() => setSelectedOrderId(o.id)}
                  className="w-full"
                >
                  <Eye className="size-4" />
                  {t("common.viewDetails")}
                </Button>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-card border border-border bg-white md:block">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-brand-mint/70">
                  <TableRow>
                    <TableHead>{t("admin.orders.col.orderNumber")}</TableHead>
                    <TableHead>{t("admin.orders.col.customer")}</TableHead>
                    <TableHead>{t("admin.orders.col.location")}</TableHead>
                    <TableHead>{t("admin.orders.col.total")}</TableHead>
                    <TableHead>{t("admin.orders.col.payment")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="text-right">
                      {t("common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((o) => (
                    <TableRow
                      key={o.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell className="font-bold text-primary">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{o.orderNumber}</span>
                          {o.isPreOrder && (
                            <Badge className="border border-[#F2A516]/40 bg-[#FEF6E6] px-1.5 py-0 text-[10px] text-[#9A6506]">
                              {t("admin.orders.preOrderBadge")}
                            </Badge>
                          )}
                        </div>
                        <div className="text-[11px] font-normal text-muted-foreground">
                          {formatDate(o.createdAt)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold">{o.customerName}</div>
                        <div className="text-xs text-muted-foreground">
                          {o.phone}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {o.districtName}, {o.thanaName}
                      </TableCell>
                      <TableCell className="font-bold">
                        {formatPrice(o.grandTotal)}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <Badge
                            variant="plain"
                            className={
                              PAYMENT_STATUS_LABELS[o.paymentStatus].color
                            }
                          >
                            {o.paymentMethod} ·{" "}
                            {paymentStatusLabel(o.paymentStatus)}
                          </Badge>
                          {o.payment?.trxId && (
                            <div className="font-mono text-[11px] text-muted-foreground">
                              TrxID: {o.payment.trxId}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="plain"
                          className={ORDER_STATUS_LABELS[o.orderStatus].color}
                        >
                          {orderStatusLabel(o.orderStatus)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedOrderId(o.id)}
                          className="rounded-xl"
                        >
                          <Eye />
                          {t("common.details")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}

      <PaginationNav
        page={meta?.page ?? page}
        totalPages={meta?.totalPages ?? 0}
      />

      {/* Order Detail & Invoice Dialog */}
      <Dialog
        open={Boolean(selectedOrderId)}
        onOpenChange={(open) => !open && setSelectedOrderId(null)}
      >
        <DialogContent className="bg-white sm:max-w-4xl">
          <DialogHeader className="border-b border-border pb-3 pr-8">
            <DialogTitle className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0">
                {t("admin.orders.detailTitle", {
                  orderNumber: orderDetail?.orderNumber || "",
                })}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => window.print()}
                className="no-print gap-1.5 rounded-xl"
              >
                <Printer className="size-4" />
                {t("admin.orders.printInvoice")}
              </Button>
            </DialogTitle>
          </DialogHeader>

          {isDetailLoading || !orderDetail ? (
            <div className="py-10 text-center text-muted-foreground">
              {t("common.loading")}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 text-sm lg:grid-cols-12">
              <div className="space-y-4 lg:order-2 lg:col-span-5">
                <div className="space-y-3 rounded-2xl border border-border bg-muted/60 p-4">
                  <div className="space-y-1">
                    <p className="text-base font-bold leading-[1.35]">
                      {orderDetail.customerName}
                    </p>
                    <p className="font-medium">{orderDetail.phone}</p>
                    <p className="leading-relaxed text-muted-foreground">
                      {orderDetail.address}, {orderDetail.thanaName},{" "}
                      {orderDetail.districtName}
                    </p>
                    {orderDetail.isPreOrder && (
                      <div className="rounded-lg border border-[#F2A516]/40 bg-[#FEF6E6] px-2.5 py-1.5 text-xs font-medium text-[#9A6506]">
                        <span>{t("admin.orders.preOrderBadge")}</span>
                        {(orderDetail.expectedDeliveryFrom ||
                          orderDetail.expectedDeliveryTo) && (
                          <span>
                            {" · "}
                            {t("availability.expectedDelivery")}:{" "}
                            {formatDeliveryRange(
                              orderDetail.expectedDeliveryFrom,
                              orderDetail.expectedDeliveryTo,
                              lang,
                            )}
                          </span>
                        )}
                      </div>
                    )}
                    {orderDetail.deliveryNote && (
                      <p className="rounded-lg border border-brand-honey/40 bg-brand-honey-tint px-2.5 py-1.5 text-xs text-foreground">
                        {t("admin.orders.note", {
                          note: orderDetail.deliveryNote,
                        })}
                      </p>
                    )}
                  </div>

                  <div className="no-print grid grid-cols-2 gap-2">
                    <Button
                      asChild
                      variant="outline"
                      className="w-full gap-1.5"
                    >
                      <a href={`tel:${orderDetail.phone}`}>
                        <Phone className="size-4" />
                        {t("common.call")}
                      </a>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="w-full gap-1.5"
                    >
                      <a
                        href={`https://wa.me/88${orderDetail.phone}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle className="size-4" />
                        {t("common.whatsapp")}
                      </a>
                    </Button>
                  </div>
                </div>

                <div className="no-print grid grid-cols-1 gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-2 lg:grid-cols-1">
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-muted-foreground">
                      {t("admin.orders.changeOrderStatus")}
                    </p>
                    <Select
                      disabled={isUpdatingStatus}
                      value={orderDetail.orderStatus}
                      onValueChange={(v) =>
                        changeStatus({
                          id: orderDetail.id,
                          status: v as OrderStatus,
                        })
                      }
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ORDER_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {orderStatusLabel(s)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-muted-foreground">
                      {t("admin.orders.changePaymentStatus")}
                    </p>
                    <Select
                      value={orderDetail.paymentStatus}
                      onValueChange={(v) =>
                        changePaymentStatus({
                          id: orderDetail.id,
                          status: v as PaymentStatus,
                        })
                      }
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {paymentStatusLabel(s)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {orderDetail.payment?.method === "BKASH" && (
                  <div className="space-y-3 rounded-card border border-border bg-brand-green-tint p-4">
                    <div className="space-y-1">
                      <p className="font-bold text-primary">
                        {t("admin.orders.bkashInfo", {
                          sender: orderDetail.payment.senderNumber || "",
                        })}
                      </p>
                      <p className="font-mono text-xs">
                        TrxID: <strong>{orderDetail.payment.trxId}</strong> ·{" "}
                        {formatPrice(orderDetail.payment.amount)}
                      </p>
                    </div>
                    {orderDetail.payment.status === "PENDING_VERIFICATION" && (
                      <div className="no-print grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Button
                          onClick={() =>
                            orderDetail.payment &&
                            verifyBkash({
                              paymentId: orderDetail.payment.id,
                              status: "PAID",
                            })
                          }
                          className="w-full gap-1.5"
                        >
                          <CheckCircle2 className="size-4" />
                          {t("admin.orders.verifyPaid")}
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() =>
                            orderDetail.payment &&
                            verifyBkash({
                              paymentId: orderDetail.payment.id,
                              status: "FAILED",
                            })
                          }
                          className="w-full gap-1.5"
                        >
                          <XCircle className="size-4" />
                          {t("admin.orders.verifyFailed")}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4 lg:order-1 lg:col-span-7">
                <div className="overflow-x-auto rounded-card border border-border">
                  <Table>
                    <TableHeader className="bg-brand-mint/70">
                      <TableRow>
                        <TableHead>{t("admin.nav.products")}</TableHead>
                        <TableHead>{t("common.price")}</TableHead>
                        <TableHead>{t("common.quantity")}</TableHead>
                        <TableHead className="text-right">
                          {t("common.total")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orderDetail.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="font-semibold">
                              {pick(item.productNameBn, item.productNameEn)}
                            </div>
                            {item.variantName && (
                              <div className="text-xs text-muted-foreground">
                                {item.variantName}
                              </div>
                            )}
                            {item.freeQuantity > 0 && (
                              <Badge variant="success" className="mt-1">
                                +{formatNumber(item.freeQuantity)}{" "}
                                {t("common.free")}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>{formatPrice(item.unitPrice)}</TableCell>
                          <TableCell>{formatNumber(item.quantity)}</TableCell>
                          <TableCell className="text-right font-bold">
                            {formatPrice(item.lineTotal)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="space-y-1.5 rounded-2xl border border-border/80 bg-muted/30 p-4 text-right">
                  <p className="text-sm">
                    {t("common.subtotal")}: {formatPrice(orderDetail.subtotal)}
                  </p>
                  {orderDetail.discount > 0 && (
                    <p className="text-sm font-medium text-primary">
                      {t("common.discount")} ({orderDetail.couponCode}): -
                      {formatPrice(orderDetail.discount)}
                    </p>
                  )}
                  <p className="text-sm">
                    {t("common.deliveryCharge")}:{" "}
                    {formatPrice(orderDetail.deliveryCharge)}
                  </p>
                  <Separator className="my-2" />
                  <p className="text-lg font-extrabold text-primary">
                    {t("common.grandTotal")}:{" "}
                    {formatPrice(orderDetail.grandTotal)}
                  </p>
                </div>

                <div className="no-print space-y-3 rounded-2xl border border-border p-4">
                  <p className="font-bold leading-[1.35]">
                    {t("admin.orders.history")}
                  </p>
                  <div className="space-y-3">
                    {(orderDetail.statusHistory || []).map((h) => (
                      <div key={h.id} className="flex items-start gap-3">
                        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-mint text-primary">
                          <Clock className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1 border-b border-border/50 pb-2.5 last:border-none last:pb-0">
                          <p className="text-sm font-medium text-foreground">
                            {h.note}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {h.changedBy || "System"} ·{" "}
                            {formatDate(h.createdAt, true)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} />}>
      <AdminOrdersContent />
    </Suspense>
  );
}
