"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Eye, RotateCcw, Search, Users } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { getAdminCustomerOrders, getAdminCustomers } from "@/api";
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
import { Input } from "@/components/ui/input";
import { PaginationNav } from "@/components/ui/pagination-nav";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { ORDER_STATUS_LABELS } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";

const SORT_OPTS = ["lastOrderAt", "totalSpent", "totalOrders"] as const;

function AdminCustomersContent() {
  const { t, formatPrice, formatNumber, formatDate, orderStatusLabel } =
    useTranslation();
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

  const sortBy = getEnumParam<"lastOrderAt" | "totalSpent" | "totalOrders">(
    "sortBy",
    SORT_OPTS,
    "lastOrderAt",
  );
  const page = getNumParam("page", 1, 1, 1000);
  const limit = PAGINATION_LIMITS.ADMIN_CUSTOMERS;
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [modalOrdersPage, setModalOrdersPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-customers", { page, limit, search: urlSearch, sortBy }],
    queryFn: () =>
      getAdminCustomers({
        page,
        limit,
        search: urlSearch.trim() || undefined,
        sortBy,
        sortOrder: "desc",
      }),
    placeholderData: keepPreviousData,
  });

  const { data: ordersRes } = useQuery({
    queryKey: ["admin-customer-orders", selectedPhone, modalOrdersPage],
    queryFn: () =>
      getAdminCustomerOrders(selectedPhone as string, {
        page: modalOrdersPage,
        limit: PAGINATION_LIMITS.ADMIN_CUSTOMER_ORDERS,
      }),
    enabled: Boolean(selectedPhone),
    placeholderData: keepPreviousData,
  });

  const customers = data?.data || [];
  const meta = data?.meta;
  const customerOrders = ordersRes?.data || [];
  const ordersMeta = ordersRes?.meta;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  const resetFilters = () => {
    setSearchInput("");
    clearParams();
  };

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

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.customers.title")}
        description={t("admin.customers.subtitle")}
      />

      <div className="space-y-3 rounded-card border border-border bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Input
              placeholder={t("admin.customers.searchPlaceholder")}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pr-10"
            />
            <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
          </div>

          <Select
            value={sortBy}
            onValueChange={(v) =>
              setParams({ sortBy: v }, { defaults: { sortBy: "lastOrderAt" } })
            }
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lastOrderAt">{t("common.newest")}</SelectItem>
              <SelectItem value="totalSpent">{t("common.total")}</SelectItem>
              <SelectItem value="totalOrders">
                {t("admin.nav.orders")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <AdminFilterChips chips={chips} onClearAll={resetFilters} />
      </div>

      {isLoading && customers.length === 0 ? (
        <AdminTableSkeleton rows={5} />
      ) : customers.length === 0 ? (
        <AdminEmptyState
          icon={Users}
          title={t("common.noData")}
          description={t("admin.orders.emptyDesc")}
          action={
            urlSearch && (
              <Button variant="outline" onClick={resetFilters}>
                <RotateCcw className="size-4" />
                {t("common.reset")}
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {customers.map((c) => (
              <div
                key={c.phone}
                className="space-y-3 rounded-card border border-border bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{c.customerName}</p>
                    <p className="text-xs text-muted-foreground">{c.phone}</p>
                  </div>
                  <p className="shrink-0 font-extrabold text-primary">
                    {formatPrice(c.totalSpent)}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {c.thanaName}, {c.districtName}
                  </span>
                  <span>
                    {t("admin.dashboard.ordersCount", {
                      count: formatNumber(c.totalOrders),
                    })}
                  </span>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setSelectedPhone(c.phone)}
                  className="w-full gap-1.5"
                >
                  <Eye className="size-4" />
                  {t("admin.customers.viewOrders")}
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
                    <TableHead>{t("admin.orders.col.customer")}</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>{t("admin.orders.col.location")}</TableHead>
                    <TableHead>{t("admin.nav.orders")}</TableHead>
                    <TableHead>{t("common.total")}</TableHead>
                    <TableHead className="text-right">
                      {t("common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((c) => (
                    <TableRow key={c.phone} className="hover:bg-muted/30">
                      <TableCell className="font-bold">
                        {c.customerName}
                      </TableCell>
                      <TableCell>{c.phone}</TableCell>
                      <TableCell>
                        {c.thanaName}, {c.districtName}
                      </TableCell>
                      <TableCell>{formatNumber(c.totalOrders)}</TableCell>
                      <TableCell className="font-bold text-primary">
                        {formatPrice(c.totalSpent)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setModalOrdersPage(1);
                            setSelectedPhone(c.phone);
                          }}
                          className="gap-1.5 rounded-xl"
                        >
                          <Eye className="size-3.5" />{" "}
                          {t("admin.customers.viewOrders")}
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

      <Dialog
        open={Boolean(selectedPhone)}
        onOpenChange={(o) => {
          if (!o) {
            setSelectedPhone(null);
            setModalOrdersPage(1);
          }
        }}
      >
        <DialogContent className="bg-white sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {t("admin.nav.orders")} ({selectedPhone})
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {customerOrders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm"
              >
                <div>
                  <p className="font-bold text-primary">{o.orderNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(o.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="plain"
                    className={ORDER_STATUS_LABELS[o.orderStatus].color}
                  >
                    {orderStatusLabel(o.orderStatus)}
                  </Badge>
                  <span className="font-bold">{formatPrice(o.grandTotal)}</span>
                </div>
              </div>
            ))}
            <PaginationNav
              page={ordersMeta?.page ?? modalOrdersPage}
              totalPages={ordersMeta?.totalPages ?? 0}
              onPageChange={(next) => setModalOrdersPage(next)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={5} />}>
      <AdminCustomersContent />
    </Suspense>
  );
}
