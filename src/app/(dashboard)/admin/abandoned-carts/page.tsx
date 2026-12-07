"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Banknote,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Filter,
  MessageCircle,
  Phone,
  PhoneMissed,
  Search,
  ShoppingBag,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  bulkDeleteAdminAbandonedCarts,
  deleteAdminAbandonedCart,
  getAdminAbandonedCarts,
  updateAdminAbandonedCart,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import {
  AdminFilterChips,
  type FilterChip,
} from "@/components/admin/AdminFilterChips";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Textarea } from "@/components/ui/textarea";
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import type { AbandonedCart, AbandonedCartStatus } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

const STATUS_OPTIONS: AbandonedCartStatus[] = [
  "ACTIVE",
  "CONTACTED",
  "RECOVERED",
  "EXPIRED",
];
const SORT_BY_OPTIONS = ["lastActivityAt", "subtotal", "createdAt"] as const;
const SORT_ORDER_OPTIONS = ["desc", "asc"] as const;

const STATUS_BADGE_CLASS: Record<AbandonedCartStatus, string> = {
  ACTIVE: "bg-brand-honey-tint text-foreground border-brand-honey/40",
  CONTACTED: "bg-brand-green-tint text-primary border-border",
  RECOVERED: "bg-brand-mint text-primary border-primary/20",
  EXPIRED: "bg-muted text-muted-foreground border-border",
};

function buildWhatsAppFollowUpUrl(cart: AbandonedCart): string {
  const firstItems = cart.items
    .slice(0, 2)
    .map(
      (i) =>
        `${i.productNameBn}${i.variantName ? ` (${i.variantName})` : ""} × ${i.quantity}`,
    )
    .join(", ");
  const text = `আসসালামু আলাইকুম${cart.name ? ` ${cart.name}` : ""}! মিষ্টিব্যাগ থেকে বলছি। আপনি "${firstItems || "আপনার পছন্দের পণ্য"}" অর্ডার করতে চেকআউটে গিয়েছিলেন। কোনো সাহায্যের প্রয়োজন হলে বা অর্ডার কনফার্ম করতে চাইলে আমাদের জানান।`;
  const digits = cart.phone.replace(/\D/g, "");
  const intl = digits.startsWith("880") ? digits : `88${digits}`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

function AbandonedCartsContent() {
  const qc = useQueryClient();
  const { t, pick, formatPrice, formatNumber, formatDate } = useTranslation();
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

  const status = getParam("status", "") as AbandonedCartStatus | "";
  const dateFrom = getParam("dateFrom", "");
  const dateTo = getParam("dateTo", "");
  const minTotal = getParam("minTotal", "");
  const sortBy = getEnumParam("sortBy", SORT_BY_OPTIONS, "lastActivityAt");
  const sortOrder = getEnumParam("sortOrder", SORT_ORDER_OPTIONS, "desc");
  const page = getNumParam("page", 1, 1, 1000);

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [selectedCart, setSelectedCart] = useState<AbandonedCart | null>(null);
  const [editNote, setEditNote] = useState("");
  const [editStatus, setEditStatus] = useState<AbandonedCartStatus>("ACTIVE");
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: [
      "admin-abandoned-carts",
      page,
      urlSearch,
      status,
      dateFrom,
      dateTo,
      minTotal,
      sortBy,
      sortOrder,
    ],
    queryFn: () =>
      getAdminAbandonedCarts({
        page,
        limit: PAGINATION_LIMITS.ADMIN_ABANDONED_CARTS,
        search: urlSearch || undefined,
        status: status || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        minTotal: minTotal ? Number(minTotal) : undefined,
        sortBy,
        sortOrder,
      }),
    placeholderData: keepPreviousData,
  });

  const carts = data?.data || [];
  const meta = data?.meta;
  const summary = data?.summary;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  const { mutate: updateCart, isPending: isUpdating } = useMutation({
    mutationFn: (args: {
      id: string;
      status?: "ACTIVE" | "CONTACTED" | "EXPIRED";
      adminNote?: string | null;
    }) =>
      updateAdminAbandonedCart(args.id, {
        status: args.status,
        adminNote: args.adminNote,
      }),
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["admin-abandoned-carts"] });
      qc.invalidateQueries({ queryKey: ["admin-analytics"] });
      setSelectedCart(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeCart, isPending: isDeleting } = useMutation({
    mutationFn: deleteAdminAbandonedCart,
    onSuccess: () => {
      toast.success(t("common.delete"));
      qc.invalidateQueries({ queryKey: ["admin-abandoned-carts"] });
      qc.invalidateQueries({ queryKey: ["admin-analytics"] });
      setDeleteTargetId(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeExpired, isPending: isBulkDeleting } = useMutation({
    mutationFn: () =>
      bulkDeleteAdminAbandonedCarts({ confirm: true, mode: "expired" }),
    onSuccess: (res) => {
      toast.success(t("common.delete"), {
        description: `${formatNumber(res.data.deletedCount)}টি রেকর্ড মুছে ফেলা হয়েছে`,
      });
      qc.invalidateQueries({ queryKey: ["admin-abandoned-carts"] });
      qc.invalidateQueries({ queryKey: ["admin-analytics"] });
      setBulkDeleteOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openDetails = (cart: AbandonedCart) => {
    setSelectedCart(cart);
    setEditNote(cart.adminNote || "");
    setEditStatus(cart.status);
  };

  const toggleReveal = (id: string) =>
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const copyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      toast.success("ফোন নম্বর কপি হয়েছে");
    } catch {
      toast.error("কপি করা যায়নি");
    }
  };

  const statusLabel = (s: AbandonedCartStatus) =>
    t(`admin.abandoned.status.${s}`);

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
  if (status) {
    chips.push({
      key: "status",
      label: statusLabel(status),
      onRemove: () => setParams({ status: "" }),
    });
  }
  if (dateFrom) {
    chips.push({
      key: "dateFrom",
      label: `${t("admin.abandoned.dateFrom")}: ${dateFrom}`,
      onRemove: () => setParams({ dateFrom: "" }),
    });
  }
  if (dateTo) {
    chips.push({
      key: "dateTo",
      label: `${t("admin.abandoned.dateTo")}: ${dateTo}`,
      onRemove: () => setParams({ dateTo: "" }),
    });
  }
  if (minTotal) {
    chips.push({
      key: "minTotal",
      label: `≥ ${formatPrice(Number(minTotal))}`,
      onRemove: () => setParams({ minTotal: "" }),
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.abandoned.title")}
        description={t("admin.abandoned.subtitle")}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => setBulkDeleteOpen(true)}
            className="min-h-11 w-full gap-2 border-destructive/30 text-destructive hover:bg-brand-red-tint sm:w-auto"
          >
            <Trash2 className="size-4" />
            {t("admin.abandoned.deleteExpired")}
          </Button>
        }
      />

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <AdminStatCard
          title={t("admin.abandoned.stat7d")}
          value={formatNumber(summary?.abandoned7d ?? 0)}
          icon={PhoneMissed}
          iconClassName="text-foreground bg-brand-honey-tint"
        />
        <AdminStatCard
          title={t("admin.abandoned.statRecovered")}
          value={formatNumber(summary?.recoveredCount ?? 0)}
          icon={TrendingUp}
          iconClassName="text-primary bg-brand-mint"
        />
        <AdminStatCard
          title={t("admin.abandoned.statRevenue")}
          value={formatPrice(summary?.recoveredRevenue ?? 0)}
          icon={Banknote}
          iconClassName="text-primary bg-brand-green-tint"
        />
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-card border border-border bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("admin.abandoned.searchPlaceholder")}
              className="h-11 pl-9"
            />
          </div>

          <Select
            value={status || "ALL"}
            onValueChange={(v) => setParams({ status: v === "ALL" ? "" : v })}
          >
            <SelectTrigger className="h-11 w-full sm:w-48">
              <SelectValue placeholder={t("admin.abandoned.allStatuses")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">
                {t("admin.abandoned.allStatuses")}
              </SelectItem>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {statusLabel(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="h-11 gap-2 sm:w-auto">
                <Filter className="size-4" />
                {t("common.filter")}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[88%] max-w-sm">
              <SheetHeader>
                <SheetTitle>{t("common.filter")}</SheetTitle>
              </SheetHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-1.5">
                  <Label>{t("admin.abandoned.dateFrom")}</Label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setParams({ dateFrom: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("admin.abandoned.dateTo")}</Label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setParams({ dateTo: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("admin.abandoned.minTotalPlaceholder")}</Label>
                  <Input
                    type="number"
                    min={0}
                    value={minTotal}
                    onChange={(e) => setParams({ minTotal: e.target.value })}
                    placeholder="500"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("common.sortBy")}</Label>
                  <Select
                    value={`${sortBy}:${sortOrder}`}
                    onValueChange={(val) => {
                      const [sb, so] = val.split(":");
                      setParams(
                        { sortBy: sb, sortOrder: so },
                        {
                          defaults: {
                            sortBy: "lastActivityAt",
                            sortOrder: "desc",
                          },
                        },
                      );
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lastActivityAt:desc">
                        {t("common.newest")}
                      </SelectItem>
                      <SelectItem value="lastActivityAt:asc">
                        {t("common.oldest")}
                      </SelectItem>
                      <SelectItem value="subtotal:desc">
                        {t("admin.abandoned.amountHighLow")}
                      </SelectItem>
                      <SelectItem value="subtotal:asc">
                        {t("admin.abandoned.amountLowHigh")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <SheetFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    clearParams();
                    setMobileFilterOpen(false);
                  }}
                >
                  {t("common.reset")}
                </Button>
                <Button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                >
                  {t("common.apply")}
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>

        <AdminFilterChips
          chips={chips}
          onClearAll={() => {
            setSearchInput("");
            clearParams();
          }}
        />
      </div>

      {isLoading ? (
        <AdminTableSkeleton rows={6} />
      ) : carts.length === 0 ? (
        <AdminEmptyState
          icon={ShoppingBag}
          title={t("admin.abandoned.empty")}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-card border border-border bg-white md:block">
            <Table>
              <TableHeader className="bg-brand-mint/70">
                <TableRow>
                  <TableHead>{t("admin.abandoned.colTime")}</TableHead>
                  <TableHead>{t("admin.abandoned.colCustomer")}</TableHead>
                  <TableHead>{t("admin.abandoned.colPhone")}</TableHead>
                  <TableHead>{t("admin.abandoned.colDistrict")}</TableHead>
                  <TableHead>{t("admin.abandoned.colItems")}</TableHead>
                  <TableHead>{t("admin.abandoned.colTotal")}</TableHead>
                  <TableHead>{t("admin.abandoned.colStatus")}</TableHead>
                  <TableHead className="text-right">
                    {t("admin.abandoned.colActions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {carts.map((cart) => {
                  const revealed = Boolean(revealedIds[cart.id]);
                  const firstItem = cart.items[0];
                  return (
                    <TableRow key={cart.id}>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        {formatDate(cart.lastActivityAt, true)}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-foreground">
                          {cart.name || t("admin.abandoned.guest")}
                        </p>
                        {cart.adminNote && (
                          <p className="max-w-44 truncate text-xs text-muted-foreground">
                            {cart.adminNote}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold">
                            {revealed ? cart.phone : cart.maskedPhone}
                          </span>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            onClick={() => toggleReveal(cart.id)}
                            aria-label="Reveal phone"
                          >
                            {revealed ? (
                              <EyeOff className="size-3.5" />
                            ) : (
                              <Eye className="size-3.5" />
                            )}
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            onClick={() => copyPhone(cart.phone)}
                            aria-label="Copy phone"
                          >
                            <Copy className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {[cart.thanaName, cart.districtName]
                          .filter(Boolean)
                          .join(", ") || "-"}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => openDetails(cart)}
                          className="text-left text-xs hover:text-primary hover:underline"
                        >
                          <span className="font-semibold">
                            {firstItem
                              ? pick(
                                  firstItem.productNameBn,
                                  firstItem.productNameEn,
                                )
                              : "-"}
                          </span>
                          {cart.items.length > 1 && (
                            <span className="ml-1 text-muted-foreground">
                              (+{formatNumber(cart.items.length - 1)})
                            </span>
                          )}
                        </button>
                      </TableCell>
                      <TableCell className="font-bold text-primary">
                        {formatPrice(cart.subtotal)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="plain"
                          className={STATUS_BADGE_CLASS[cart.status]}
                        >
                          {statusLabel(cart.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            asChild
                            size="icon"
                            variant="ghost"
                            className="size-9 text-foreground"
                            title={t("admin.abandoned.call")}
                          >
                            <a href={`tel:${cart.phone}`}>
                              <Phone className="size-4" />
                            </a>
                          </Button>
                          <Button
                            asChild
                            size="icon"
                            variant="ghost"
                            className="size-9 text-primary"
                            title={t("admin.abandoned.whatsapp")}
                          >
                            <a
                              href={buildWhatsAppFollowUpUrl(cart)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <MessageCircle className="size-4" />
                            </a>
                          </Button>
                          {cart.status === "ACTIVE" && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-9 text-primary"
                              title={t("admin.abandoned.markContacted")}
                              onClick={() =>
                                updateCart({
                                  id: cart.id,
                                  status: "CONTACTED",
                                })
                              }
                            >
                              <CheckCircle2 className="size-4" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openDetails(cart)}
                            className="h-9 px-2.5 text-xs"
                          >
                            {t("admin.abandoned.details")}
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-9 text-destructive hover:bg-brand-red-tint"
                            onClick={() => setDeleteTargetId(cart.id)}
                            aria-label="Delete"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Cards (360px+ friendly, >=44px tap targets) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {carts.map((cart) => {
              const revealed = Boolean(revealedIds[cart.id]);
              return (
                <div
                  key={cart.id}
                  className="space-y-3 rounded-card border border-border bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-foreground">
                        {cart.name || t("admin.abandoned.guest")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(cart.lastActivityAt, true)}
                      </p>
                    </div>
                    <Badge
                      variant="plain"
                      className={STATUS_BADGE_CLASS[cart.status]}
                    >
                      {statusLabel(cart.status)}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-sm font-bold">
                        {revealed ? cart.phone : cart.maskedPhone}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleReveal(cart.id)}
                        className="flex size-11 items-center justify-center rounded-lg text-muted-foreground"
                        aria-label="Toggle phone"
                      >
                        {revealed ? (
                          <EyeOff className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyPhone(cart.phone)}
                        className="flex size-11 items-center justify-center rounded-lg text-muted-foreground"
                        aria-label="Copy phone"
                      >
                        <Copy className="size-4" />
                      </button>
                    </div>
                    <span className="text-base font-extrabold text-primary">
                      {formatPrice(cart.subtotal)}
                    </span>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    <p>
                      {cart.items
                        .map(
                          (i) =>
                            `${pick(i.productNameBn, i.productNameEn)} × ${formatNumber(i.quantity)}`,
                        )
                        .join(", ")}
                    </p>
                    {(cart.thanaName || cart.districtName) && (
                      <p className="mt-1">
                        {[cart.thanaName, cart.districtName]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      asChild
                      variant="outline"
                      className="min-h-11 gap-1.5"
                    >
                      <a href={`tel:${cart.phone}`}>
                        <Phone className="size-4" />
                        {t("admin.abandoned.call")}
                      </a>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="min-h-11 gap-1.5"
                    >
                      <a
                        href={buildWhatsAppFollowUpUrl(cart)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle className="size-4" />
                        {t("admin.abandoned.whatsapp")}
                      </a>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      onClick={() => openDetails(cart)}
                    >
                      {t("admin.abandoned.details")}
                    </Button>
                    {cart.status === "ACTIVE" ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 gap-1.5"
                        onClick={() =>
                          updateCart({ id: cart.id, status: "CONTACTED" })
                        }
                      >
                        <CheckCircle2 className="size-4" />
                        {t("admin.abandoned.markContacted")}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 gap-1.5 text-destructive hover:bg-brand-red-tint"
                        onClick={() => setDeleteTargetId(cart.id)}
                      >
                        <Trash2 className="size-4" />
                        {t("common.delete")}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationNav
            page={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 0}
          />
        </>
      )}

      {/* Detail & Note Dialog */}
      <Dialog
        open={Boolean(selectedCart)}
        onOpenChange={(open) => !open && setSelectedCart(null)}
      >
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("admin.abandoned.details")}</DialogTitle>
          </DialogHeader>
          {selectedCart && (
            <div className="space-y-4">
              <div className="space-y-1 rounded-xl bg-muted/60 p-3 text-sm">
                <p>
                  <strong>{t("admin.abandoned.colCustomer")}:</strong>{" "}
                  {selectedCart.name || t("admin.abandoned.guest")}
                </p>
                <p>
                  <strong>{t("admin.abandoned.colPhone")}:</strong>{" "}
                  <span className="font-mono">{selectedCart.phone}</span>
                </p>
                {(selectedCart.thanaName || selectedCart.districtName) && (
                  <p>
                    <strong>{t("admin.abandoned.colDistrict")}:</strong>{" "}
                    {[selectedCart.thanaName, selectedCart.districtName]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                {selectedCart.items.map((item) => (
                  <div
                    key={`${item.productId}:${item.variantId ?? "base"}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-semibold">
                        {pick(item.productNameBn, item.productNameEn)}
                        {item.variantName ? ` (${item.variantName})` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(item.unitPrice)} ×{" "}
                        {formatNumber(item.quantity)}
                        {item.freeQuantity > 0 &&
                          ` (+${formatNumber(item.freeQuantity)} ফ্রি)`}
                      </p>
                    </div>
                    <span className="font-bold">
                      {formatPrice(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>{t("admin.abandoned.colStatus")}</Label>
                <Select
                  value={editStatus}
                  onValueChange={(v) => setEditStatus(v as AbandonedCartStatus)}
                  disabled={selectedCart.status === "RECOVERED"}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">
                      {statusLabel("ACTIVE")}
                    </SelectItem>
                    <SelectItem value="CONTACTED">
                      {statusLabel("CONTACTED")}
                    </SelectItem>
                    <SelectItem value="EXPIRED">
                      {statusLabel("EXPIRED")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("admin.abandoned.noteLabel")}</Label>
                <Textarea
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder={t("admin.abandoned.notePlaceholder")}
                />
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedCart(null)}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="button"
                  disabled={isUpdating}
                  onClick={() =>
                    updateCart({
                      id: selectedCart.id,
                      status:
                        selectedCart.status === "RECOVERED"
                          ? undefined
                          : (editStatus as "ACTIVE" | "CONTACTED" | "EXPIRED"),
                      adminNote: editNote,
                    })
                  }
                >
                  {t("admin.abandoned.saveNote")}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Single Delete Confirm */}
      <AlertDialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => !open && setDeleteTargetId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.abandoned.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.abandoned.deleteDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={() => deleteTargetId && removeCart(deleteTargetId)}
              className="bg-destructive text-white hover:bg-brand-red-dark"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Expired Confirm */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.abandoned.deleteExpiredTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.abandoned.deleteExpiredDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isBulkDeleting}
              onClick={() => removeExpired()}
              className="bg-destructive text-white hover:bg-brand-red-dark"
            >
              {t("admin.abandoned.deleteExpired")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function AdminAbandonedCartsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} />}>
      <AbandonedCartsContent />
    </Suspense>
  );
}
