"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  BellRing,
  Edit,
  Filter,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  createProduct,
  deleteProduct,
  deleteProductImage,
  getAdminCategories,
  getAdminProducts,
  updateProduct,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import {
  AdminFilterChips,
  type FilterChip,
} from "@/components/admin/AdminFilterChips";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, SearchInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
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
import { getEffectiveAvailability, toDateInputValue } from "@/lib/availability";
import {
  toNullableInt,
  toNullableString,
  toOptionalInt,
  toOptionalString,
} from "@/lib/formHelpers";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { AvailabilityStatus, Product, UnitType } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

interface VariantFormItem {
  _key: string;
  id?: string;
  nameBn: string;
  nameEn: string;
  price: string;
  salePrice: string;
  stock: string;
}

const STATUS_OPTS = ["", "active", "inactive"] as const;
const STOCK_OPTS = ["", "in", "low", "out"] as const;
const AVAILABILITY_FILTER_OPTS = [
  "",
  "available",
  "preorder",
  "comingsoon",
  "outofseason",
] as const;
const SORT_OPTS = [
  "sortOrder",
  "createdAt",
  "effectivePrice",
  "stock",
  "soldCount",
] as const;

function AdminProductsContent() {
  const qc = useQueryClient();
  const { t, pick, formatPrice, formatNumber } = useTranslation();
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

  const category = getParam("category", "");
  const status = getEnumParam<"active" | "inactive" | "">(
    "status",
    STATUS_OPTS,
    "",
  );
  const stockFilter = getEnumParam<"in" | "low" | "out" | "">(
    "stock",
    STOCK_OPTS,
    "",
  );
  const availabilityFilter = getEnumParam<
    "" | "available" | "preorder" | "comingsoon" | "outofseason"
  >("availability", AVAILABILITY_FILTER_OPTS, "");
  const sortBy = getEnumParam<
    "sortOrder" | "createdAt" | "effectivePrice" | "stock" | "soldCount"
  >("sortBy", SORT_OPTS, "sortOrder");
  const page = getNumParam("page", 1, 1, 1000);
  const limit = PAGINATION_LIMITS.ADMIN_PRODUCTS;

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [notifyPrompt, setNotifyPrompt] = useState<{
    productId: string;
    count: number;
  } | null>(null);
  const notifyMeEnabled = useFeatureFlag("notifyMe");

  // Form states
  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [origin, setOrigin] = useState("");
  const [unitType, setUnitType] = useState<UnitType>("KG");
  const [basePrice, setBasePrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stock, setStock] = useState("0");
  const [lowStockThreshold, setLowStockThreshold] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [availabilityStatus, setAvailabilityStatus] =
    useState<AvailabilityStatus>("AVAILABLE");
  const [expectedDeliveryFrom, setExpectedDeliveryFrom] = useState("");
  const [expectedDeliveryTo, setExpectedDeliveryTo] = useState("");
  const [preOrderLimit, setPreOrderLimit] = useState("");
  const [preOrderNote, setPreOrderNote] = useState("");
  const [preOrderNoteEn, setPreOrderNoteEn] = useState("");
  const [seasonEndsAt, setSeasonEndsAt] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [variants, setVariants] = useState<VariantFormItem[]>([]);
  const [files, setFiles] = useState<File[]>([]);

  const { data: prodRes, isLoading } = useQuery({
    queryKey: [
      "admin-products",
      {
        page,
        limit,
        search: urlSearch,
        category,
        status,
        stock: stockFilter,
        availability: availabilityFilter,
        sortBy,
      },
    ],
    queryFn: () =>
      getAdminProducts({
        page,
        limit,
        search: urlSearch.trim() || undefined,
        category: category || undefined,
        status,
        stock: stockFilter,
        availability: availabilityFilter || undefined,
        sortBy,
        sortOrder: sortBy === "sortOrder" ? "asc" : "desc",
      }),
    placeholderData: keepPreviousData,
  });

  const { data: catRes } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => getAdminCategories(),
  });

  const products = prodRes?.data || [];
  const meta = prodRes?.meta;
  const categories = catRes?.data || [];
  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: pick(c.nameBn, c.nameEn),
        searchText: `${c.nameBn} ${c.nameEn} ${c.slug}`,
      })),
    [categories, pick],
  );

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  const activeFilterCount =
    (category ? 1 : 0) +
    (status ? 1 : 0) +
    (stockFilter ? 1 : 0) +
    (availabilityFilter ? 1 : 0) +
    (sortBy !== "sortOrder" ? 1 : 0);

  const resetFilters = () => {
    setSearchInput("");
    clearParams();
  };

  const dateRangeInvalid =
    Boolean(expectedDeliveryFrom) &&
    Boolean(expectedDeliveryTo) &&
    expectedDeliveryFrom > expectedDeliveryTo;

  const openCreate = () => {
    setEditing(null);
    setNameBn("");
    setNameEn("");
    setSlug("");
    setCategoryId(categories[0]?.id || "");
    setOrigin("");
    setUnitType("KG");
    setBasePrice("");
    setSalePrice("");
    setStock("0");
    setLowStockThreshold("");
    setShortDescription("");
    setDescription("");
    setIsFeatured(false);
    setIsActive(true);
    setAvailabilityStatus("AVAILABLE");
    setExpectedDeliveryFrom("");
    setExpectedDeliveryTo("");
    setPreOrderLimit("");
    setPreOrderNote("");
    setPreOrderNoteEn("");
    setSeasonEndsAt("");
    setMetaTitle("");
    setMetaDescription("");
    setVariants([]);
    setFiles([]);
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setNameBn(p.nameBn);
    setNameEn(p.nameEn);
    setSlug(p.slug);
    setCategoryId(p.categoryId);
    setOrigin(p.origin || "");
    setUnitType(p.unitType);
    setBasePrice(String(p.basePrice));
    setSalePrice(p.salePrice ? String(p.salePrice) : "");
    setStock(String(p.stock));
    setLowStockThreshold(
      p.lowStockThreshold ? String(p.lowStockThreshold) : "",
    );
    setShortDescription(p.shortDescription || "");
    setDescription(p.description || "");
    setIsFeatured(p.isFeatured);
    setIsActive(p.isActive);
    setAvailabilityStatus(p.availabilityStatus ?? "AVAILABLE");
    setExpectedDeliveryFrom(toDateInputValue(p.expectedDeliveryFrom));
    setExpectedDeliveryTo(toDateInputValue(p.expectedDeliveryTo));
    setPreOrderLimit(p.preOrderLimit ? String(p.preOrderLimit) : "");
    setPreOrderNote(p.preOrderNote || "");
    setPreOrderNoteEn(p.preOrderNoteEn || "");
    setSeasonEndsAt(toDateInputValue(p.seasonEndsAt));
    setMetaTitle(p.metaTitle || "");
    setMetaDescription(p.metaDescription || "");
    setVariants(
      (p.variants || []).map((v) => ({
        _key: v.id,
        id: v.id,
        nameBn: v.nameBn,
        nameEn: v.nameEn || "",
        price: String(v.price),
        salePrice: v.salePrice ? String(v.salePrice) : "",
        stock: String(v.stock),
      })),
    );
    setFiles([]);
    setDialogOpen(true);
  };

  const { mutate: saveProduct, isPending: isSaving } = useMutation({
    mutationFn: () => {
      if (dateRangeInvalid) {
        throw new Error(t("admin.products.dateRangeError"));
      }
      const fd = new FormData();
      const payload = {
        nameBn: nameBn.trim(),
        nameEn: nameEn.trim(),
        slug: toOptionalString(slug),
        categoryId,
        origin: toNullableString(origin),
        unitType,
        basePrice: Number(basePrice),
        salePrice: toNullableInt(salePrice),
        stock: toOptionalInt(stock) ?? 0,
        lowStockThreshold: toNullableInt(lowStockThreshold),
        shortDescription: toNullableString(shortDescription),
        description: description.trim(),
        isFeatured,
        isActive,
        availabilityStatus,
        expectedDeliveryFrom: expectedDeliveryFrom
          ? `${expectedDeliveryFrom}T00:00:00+06:00`
          : null,
        expectedDeliveryTo: expectedDeliveryTo
          ? `${expectedDeliveryTo}T23:59:59+06:00`
          : null,
        preOrderLimit: toNullableInt(preOrderLimit),
        preOrderNote: toNullableString(preOrderNote),
        preOrderNoteEn: toNullableString(preOrderNoteEn),
        seasonEndsAt: seasonEndsAt ? `${seasonEndsAt}T23:59:59+06:00` : null,
        metaTitle: toNullableString(metaTitle),
        metaDescription: toNullableString(metaDescription),
        variants: variants
          .filter((v) => v.nameBn.trim() && v.price)
          .map((v, idx) => ({
            ...(v.id ? { id: v.id } : {}),
            nameBn: v.nameBn.trim(),
            nameEn: toNullableString(v.nameEn),
            price: Number(v.price),
            salePrice: toNullableInt(v.salePrice),
            stock: toOptionalInt(v.stock) ?? 0,
            sortOrder: idx,
          })),
      };
      fd.append("data", JSON.stringify(payload));
      for (const file of files) {
        fd.append("images", file);
      }
      return editing ? updateProduct(editing.id, fd) : createProduct(fd);
    },
    onSuccess: (res) => {
      toast.success(t("admin.products.saved"));
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      setDialogOpen(false);
      const updated = res?.data;
      if (
        notifyMeEnabled &&
        updated?.becameAvailableFromUnavailable &&
        (updated?.pendingNotifyCount ?? 0) > 0
      ) {
        setNotifyPrompt({
          productId: updated.id,
          count: updated.pendingNotifyCount ?? 0,
        });
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeProduct } = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      toast.success(t("admin.products.deleted"));
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeImage } = useMutation({
    mutationFn: ({
      productId,
      imageId,
    }: {
      productId: string;
      imageId: string;
    }) => deleteProductImage(productId, imageId),
    onSuccess: (_res, vars) => {
      toast.success(t("admin.products.imageDeleted"));
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      if (editing) {
        setEditing({
          ...editing,
          images: editing.images.filter((i) => i.id !== vars.imageId),
        });
      }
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
  if (category) {
    const matched = categories.find(
      (c) => c.slug === category || c.id === category,
    );
    chips.push({
      key: "category",
      label: matched ? pick(matched.nameBn, matched.nameEn) : category,
      onRemove: () => setParams({ category: "" }),
    });
  }
  if (status) {
    chips.push({
      key: "status",
      label: status === "active" ? t("common.active") : t("common.inactive"),
      onRemove: () => setParams({ status: "" }),
    });
  }
  if (stockFilter) {
    chips.push({
      key: "stock",
      label: t(`status.stock.${stockFilter}`),
      onRemove: () => setParams({ stock: "" }),
    });
  }
  if (availabilityFilter) {
    const availMap = {
      available: t("availability.AVAILABLE"),
      preorder: t("availability.PRE_ORDER"),
      comingsoon: t("availability.COMING_SOON"),
      outofseason: t("availability.OUT_OF_SEASON"),
    } as const;
    chips.push({
      key: "availability",
      label: availMap[availabilityFilter],
      onRemove: () => setParams({ availability: "" }),
    });
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.products.title")}
        description={t("admin.products.subtitle")}
        actions={
          <Button onClick={openCreate} className="w-full gap-2 sm:w-auto">
            <Plus className="size-4" />
            {t("admin.products.addNew")}
          </Button>
        }
      />

      <div className="space-y-3 rounded-card border border-border bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 md:grid md:grid-cols-12">
          <div className="flex items-center gap-2 md:col-span-4">
            <SearchInput
              wrapperClassName="flex-1"
              placeholder={t("admin.products.searchPlaceholder")}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />

            <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="relative shrink-0 md:hidden"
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
                    <Label>{t("admin.nav.categories")}</Label>
                    <Select
                      value={category || "ALL"}
                      onValueChange={(v) =>
                        setParams({ category: v === "ALL" ? "" : v })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {t("admin.products.allCategories")}
                        </SelectItem>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.slug}>
                            {pick(c.nameBn, c.nameEn)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("common.status")}</Label>
                    <Select
                      value={status || "ALL"}
                      onValueChange={(v) =>
                        setParams({ status: v === "ALL" ? "" : v })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">{t("common.all")}</SelectItem>
                        <SelectItem value="active">
                          {t("common.active")}
                        </SelectItem>
                        <SelectItem value="inactive">
                          {t("common.inactive")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("common.stock")}</Label>
                    <Select
                      value={stockFilter || "ALL"}
                      onValueChange={(v) =>
                        setParams({ stock: v === "ALL" ? "" : v })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {t("admin.products.allStock")}
                        </SelectItem>
                        <SelectItem value="in">
                          {t("status.stock.in")}
                        </SelectItem>
                        <SelectItem value="low">
                          {t("status.stock.low")}
                        </SelectItem>
                        <SelectItem value="out">
                          {t("status.stock.out")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("admin.products.availabilityStatus")}</Label>
                    <Select
                      value={availabilityFilter || "ALL"}
                      onValueChange={(v) =>
                        setParams({ availability: v === "ALL" ? "" : v })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          {t("admin.products.allAvailability")}
                        </SelectItem>
                        <SelectItem value="available">
                          {t("availability.AVAILABLE")}
                        </SelectItem>
                        <SelectItem value="preorder">
                          {t("availability.PRE_ORDER")}
                        </SelectItem>
                        <SelectItem value="comingsoon">
                          {t("availability.COMING_SOON")}
                        </SelectItem>
                        <SelectItem value="outofseason">
                          {t("availability.OUT_OF_SEASON")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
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

          <div className="hidden gap-2.5 md:col-span-8 md:grid md:grid-cols-5">
            <Select
              value={category || "ALL"}
              onValueChange={(v) =>
                setParams({ category: v === "ALL" ? "" : v })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  {t("admin.products.allCategories")}
                </SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.slug}>
                    {pick(c.nameBn, c.nameEn)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={status || "ALL"}
              onValueChange={(v) => setParams({ status: v === "ALL" ? "" : v })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("common.all")}</SelectItem>
                <SelectItem value="active">{t("common.active")}</SelectItem>
                <SelectItem value="inactive">{t("common.inactive")}</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={stockFilter || "ALL"}
              onValueChange={(v) => setParams({ stock: v === "ALL" ? "" : v })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  {t("admin.products.allStock")}
                </SelectItem>
                <SelectItem value="in">{t("status.stock.in")}</SelectItem>
                <SelectItem value="low">{t("status.stock.low")}</SelectItem>
                <SelectItem value="out">{t("status.stock.out")}</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={availabilityFilter || "ALL"}
              onValueChange={(v) =>
                setParams({ availability: v === "ALL" ? "" : v })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  {t("admin.products.allAvailability")}
                </SelectItem>
                <SelectItem value="available">
                  {t("availability.AVAILABLE")}
                </SelectItem>
                <SelectItem value="preorder">
                  {t("availability.PRE_ORDER")}
                </SelectItem>
                <SelectItem value="comingsoon">
                  {t("availability.COMING_SOON")}
                </SelectItem>
                <SelectItem value="outofseason">
                  {t("availability.OUT_OF_SEASON")}
                </SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={sortBy}
              onValueChange={(v) =>
                setParams({ sortBy: v }, { defaults: { sortBy: "sortOrder" } })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sortOrder">{t("common.sortBy")}</SelectItem>
                <SelectItem value="createdAt">{t("common.newest")}</SelectItem>
                <SelectItem value="effectivePrice">
                  {t("common.price")}
                </SelectItem>
                <SelectItem value="stock">{t("common.stock")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <AdminFilterChips chips={chips} onClearAll={resetFilters} />
      </div>

      {isLoading && products.length === 0 ? (
        <AdminTableSkeleton rows={6} />
      ) : products.length === 0 ? (
        <AdminEmptyState
          icon={Package}
          title={t("admin.products.emptyTitle")}
          description={t("admin.products.emptyDesc")}
          action={
            urlSearch || activeFilterCount > 0 ? (
              <Button
                variant="outline"
                onClick={resetFilters}
                className="gap-2"
              >
                <RotateCcw className="size-4" />
                {t("common.reset")}
              </Button>
            ) : (
              <Button onClick={openCreate} className="gap-2">
                <Plus className="size-4" />
                {t("admin.products.addNew")}
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Mobile Product Card List */}
          <div className="space-y-3 md:hidden">
            {products.map((p) => (
              <div
                key={p.id}
                className="space-y-3 rounded-card border border-border bg-white p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                    <Image
                      src={p.images?.[0]?.url || "/logo.png"}
                      alt={pick(p.nameBn, p.nameEn)}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold leading-[1.35] text-foreground">
                      {pick(p.nameBn, p.nameEn)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {p.nameEn} ·{" "}
                      {pick(p.category?.nameBn, p.category?.nameEn)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge variant={p.isActive ? "default" : "secondary"}>
                        {p.isActive ? t("common.active") : t("common.inactive")}
                      </Badge>
                      {p.isFeatured && (
                        <Badge variant="offer">{t("common.featured")}</Badge>
                      )}
                      <Badge
                        variant="plain"
                        className={
                          p.stock > 10
                            ? "bg-brand-mint text-primary"
                            : "bg-brand-honey-tint text-foreground"
                        }
                      >
                        {t("common.stock")}: {formatNumber(p.stock)}
                      </Badge>
                      {(() => {
                        const eff = getEffectiveAvailability(p);
                        if (eff === "PRE_ORDER") {
                          return (
                            <Badge className="border border-[#F2A516]/40 bg-[#FEF6E6] text-[#9A6506]">
                              {t("availability.PRE_ORDER")}
                            </Badge>
                          );
                        }
                        if (eff === "COMING_SOON") {
                          return (
                            <Badge
                              variant="outline"
                              className="text-muted-foreground"
                            >
                              {t("availability.COMING_SOON")}
                            </Badge>
                          );
                        }
                        if (eff === "OUT_OF_SEASON") {
                          return (
                            <Badge
                              variant="outline"
                              className="text-muted-foreground"
                            >
                              {t("availability.OUT_OF_SEASON")}
                            </Badge>
                          );
                        }
                        return null;
                      })()}
                      {notifyMeEnabled && (p.pendingNotifyCount ?? 0) > 0 && (
                        <Badge className="gap-1 bg-brand-mint text-primary">
                          <BellRing className="size-3" />
                          {t("admin.products.pendingNotifyBadge", {
                            count: formatNumber(p.pendingNotifyCount ?? 0),
                          })}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-sm">
                  <span className="font-extrabold text-primary">
                    {formatPrice(p.effectivePrice)}
                  </span>
                  {p.variants.length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {formatNumber(p.variants.length)} variants
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => openEdit(p)}
                    className="w-full gap-1.5"
                  >
                    <Edit className="size-4" />
                    {t("common.edit")}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setDeleteTarget(p)}
                    className="w-full gap-1.5 text-destructive hover:bg-brand-red-tint hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                    {t("common.delete")}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-card border border-border bg-white md:block">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-brand-mint/70">
                  <TableRow>
                    <TableHead>{t("admin.nav.products")}</TableHead>
                    <TableHead>{t("admin.nav.categories")}</TableHead>
                    <TableHead>{t("common.price")}</TableHead>
                    <TableHead>{t("common.stock")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="text-right">
                      {t("common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((p) => (
                    <TableRow
                      key={p.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border">
                            <Image
                              src={p.images?.[0]?.url || "/logo.png"}
                              alt={pick(p.nameBn, p.nameEn)}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold">
                              {pick(p.nameBn, p.nameEn)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {p.nameEn}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {pick(p.category?.nameBn, p.category?.nameEn)}
                      </TableCell>
                      <TableCell className="font-bold text-primary">
                        {formatPrice(p.effectivePrice)}
                        {p.variants.length > 0 && (
                          <span className="block text-xs font-normal text-muted-foreground">
                            {formatNumber(p.variants.length)} variants
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="plain"
                          className={
                            p.stock > 10
                              ? "bg-brand-mint text-primary"
                              : "bg-brand-honey-tint text-foreground"
                          }
                        >
                          {formatNumber(p.stock)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant={p.isActive ? "default" : "secondary"}>
                            {p.isActive
                              ? t("common.active")
                              : t("common.inactive")}
                          </Badge>
                          {p.isFeatured && (
                            <Badge variant="offer">
                              {t("common.featured")}
                            </Badge>
                          )}
                          {(() => {
                            const eff = getEffectiveAvailability(p);
                            if (eff === "PRE_ORDER") {
                              return (
                                <Badge className="border border-[#F2A516]/40 bg-[#FEF6E6] text-[#9A6506]">
                                  {t("availability.PRE_ORDER")}
                                </Badge>
                              );
                            }
                            if (eff === "COMING_SOON") {
                              return (
                                <Badge
                                  variant="outline"
                                  className="text-muted-foreground"
                                >
                                  {t("availability.COMING_SOON")}
                                </Badge>
                              );
                            }
                            if (eff === "OUT_OF_SEASON") {
                              return (
                                <Badge
                                  variant="outline"
                                  className="text-muted-foreground"
                                >
                                  {t("availability.OUT_OF_SEASON")}
                                </Badge>
                              );
                            }
                            return null;
                          })()}
                          {notifyMeEnabled &&
                            (p.pendingNotifyCount ?? 0) > 0 && (
                              <Badge className="gap-1 bg-brand-mint text-primary">
                                <BellRing className="size-3" />
                                {t("admin.products.pendingNotifyBadge", {
                                  count: formatNumber(
                                    p.pendingNotifyCount ?? 0,
                                  ),
                                })}
                              </Badge>
                            )}
                        </div>
                      </TableCell>
                      <TableCell className="space-x-2 text-right">
                        <Button
                          size="icon-sm"
                          variant="outline"
                          onClick={() => openEdit(p)}
                          aria-label={`${p.nameBn} ${t("common.edit")}`}
                          title={t("common.edit")}
                        >
                          <Edit />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="outline"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`${p.nameBn} ${t("common.delete")}`}
                          title={t("common.delete")}
                          className="text-destructive hover:bg-brand-red-tint"
                        >
                          <Trash2 />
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

      {/* Create/Edit Product Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-white sm:max-w-3xl">
          <DialogHeader className="border-b border-border pb-3 pr-8">
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle>
                {editing
                  ? t("admin.products.editTitle")
                  : t("admin.products.createTitle")}
              </DialogTitle>
              {notifyMeEnabled &&
                editing &&
                (editing.pendingNotifyCount ?? 0) > 0 && (
                  <Badge className="gap-1 bg-brand-mint text-primary">
                    <BellRing className="size-3" />
                    {t("admin.products.pendingNotifyBadge", {
                      count: formatNumber(editing.pendingNotifyCount ?? 0),
                    })}
                  </Badge>
                )}
            </div>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProduct();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("admin.products.nameBn")}</Label>
                <Input
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.products.nameEn")}</Label>
                <Input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("admin.products.category")}</Label>
                <SearchableSelect
                  options={categoryOptions}
                  value={categoryId}
                  onValueChange={setCategoryId}
                  placeholder={t("admin.products.category")}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.products.unit")}</Label>
                <Select
                  value={unitType}
                  onValueChange={(v) => setUnitType(v as UnitType)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="KG">KG</SelectItem>
                    <SelectItem value="GRAM">GRAM</SelectItem>
                    <SelectItem value="LITER">LITER</SelectItem>
                    <SelectItem value="PIECE">PIECE</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.products.origin")}</Label>
                <Input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("admin.products.basePrice")}</Label>
                <Input
                  type="number"
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.products.salePrice")}</Label>
                <Input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("common.stock")}</Label>
                <Input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.products.lowStockThresholdLabel")}</Label>
              <Input
                type="number"
                min={1}
                placeholder="5"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                {t("admin.products.lowStockThresholdHint")}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.products.shortDesc")}</Label>
              <Input
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.products.desc")}</Label>
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Availability / Season */}
            <div className="space-y-3 rounded-2xl border border-border bg-brand-green-tint p-3.5">
              <div>
                <Label className="font-bold">
                  {t("admin.products.availabilitySection")}
                </Label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t("admin.products.availabilityHelp")}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{t("admin.products.availabilityStatus")}</Label>
                  <Select
                    value={availabilityStatus}
                    onValueChange={(v) =>
                      setAvailabilityStatus(v as AvailabilityStatus)
                    }
                  >
                    <SelectTrigger className="w-full bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AVAILABLE">
                        {t("availability.AVAILABLE")}
                      </SelectItem>
                      <SelectItem value="PRE_ORDER">
                        {t("availability.PRE_ORDER")}
                      </SelectItem>
                      <SelectItem value="COMING_SOON">
                        {t("availability.COMING_SOON")}
                      </SelectItem>
                      <SelectItem value="OUT_OF_SEASON">
                        {t("availability.OUT_OF_SEASON")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>{t("admin.products.seasonEndsAt")}</Label>
                  <Input
                    type="date"
                    value={seasonEndsAt}
                    onChange={(e) => setSeasonEndsAt(e.target.value)}
                    className="bg-white"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {t("admin.products.seasonEndsAtHint")}
                  </p>
                </div>
              </div>

              {(availabilityStatus === "PRE_ORDER" ||
                availabilityStatus === "COMING_SOON") && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>{t("admin.products.expectedDeliveryFrom")}</Label>
                      <Input
                        type="date"
                        value={expectedDeliveryFrom}
                        onChange={(e) =>
                          setExpectedDeliveryFrom(e.target.value)
                        }
                        aria-invalid={dateRangeInvalid}
                        className="bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("admin.products.expectedDeliveryTo")}</Label>
                      <Input
                        type="date"
                        value={expectedDeliveryTo}
                        onChange={(e) => setExpectedDeliveryTo(e.target.value)}
                        aria-invalid={dateRangeInvalid}
                        className="bg-white"
                      />
                    </div>
                  </div>
                  {dateRangeInvalid && (
                    <p className="text-xs font-medium text-destructive">
                      {t("admin.products.dateRangeError")}
                    </p>
                  )}

                  {availabilityStatus === "PRE_ORDER" && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>{t("admin.products.preOrderLimit")}</Label>
                        <Input
                          type="number"
                          min={1}
                          value={preOrderLimit}
                          onChange={(e) => setPreOrderLimit(e.target.value)}
                          placeholder="যেমন: 100"
                          className="bg-white"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          {t("admin.products.preOrderLimitHint")}
                        </p>
                      </div>
                      {editing && editing.preOrderLimit != null && (
                        <div className="space-y-1.5">
                          <Label>{t("admin.products.preOrderRemaining")}</Label>
                          <div className="flex h-11 items-center rounded-xl border border-border bg-white px-3 text-sm font-semibold text-primary">
                            {formatNumber(editing.preOrderRemaining ?? 0)} /{" "}
                            {formatNumber(editing.preOrderLimit)}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>{t("admin.products.preOrderNoteBn")}</Label>
                      <Input
                        value={preOrderNote}
                        onChange={(e) => setPreOrderNote(e.target.value)}
                        placeholder="যেমন: হিমসাগর মৌসুমের প্রথম সংগ্রহ"
                        className="bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("admin.products.preOrderNoteEn")}</Label>
                      <Input
                        value={preOrderNoteEn}
                        onChange={(e) => setPreOrderNoteEn(e.target.value)}
                        placeholder="e.g. First harvest batch"
                        className="bg-white"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Variants */}
            <div className="space-y-3 rounded-2xl border border-border bg-muted/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="font-bold">
                  {t("admin.products.variants")}
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      {
                        _key: `new-${Date.now()}-${prev.length}`,
                        nameBn: "",
                        nameEn: "",
                        price: "",
                        salePrice: "",
                        stock: "0",
                      },
                    ])
                  }
                >
                  {t("admin.products.addVariant")}
                </Button>
              </div>
              {variants.map((v, idx) => (
                <div
                  key={v._key}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-border/80 bg-white p-3 sm:grid-cols-5 sm:items-center sm:border-none sm:bg-transparent sm:p-0"
                >
                  <Input
                    placeholder="Name (Bn)"
                    value={v.nameBn}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, nameBn: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder="Price"
                    value={v.price}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, price: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder="Sale"
                    value={v.salePrice}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, salePrice: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder="Stock"
                    value={v.stock}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, stock: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label="Remove variant"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="w-full justify-center text-destructive hover:bg-brand-red-tint sm:w-auto"
                  >
                    <X className="size-4" />
                    <span className="sm:hidden">{t("common.delete")}</span>
                  </Button>
                </div>
              ))}
            </div>

            {/* Images */}
            <div className="space-y-2.5">
              <Label>{t("admin.products.images")}</Label>
              <Input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
              {editing?.images && editing.images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                  {editing.images.map((img) => (
                    <div
                      key={img.id}
                      className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
                    >
                      <Image
                        src={img.url}
                        alt=""
                        fill
                        className="object-cover"
                      />
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() =>
                          removeImage({
                            productId: editing.id,
                            imageId: img.id,
                          })
                        }
                        className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-black/75 text-white transition-colors hover:bg-primary"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>SEO Title</Label>
                <Input
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <div className="flex items-center gap-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label>{t("admin.products.activeLabel")}</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
                <Label>{t("admin.products.featuredLabel")}</Label>
              </div>
            </div>

            <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-col-reverse gap-2 border-t border-border bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:-mb-6 sm:flex-row sm:justify-end sm:px-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="w-full sm:w-auto"
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={isSaving || dateRangeInvalid}
                className="w-full sm:w-auto"
              >
                {isSaving ? t("common.saving") : t("common.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.products.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.products.deleteDesc", {
                name: pick(deleteTarget?.nameBn, deleteTarget?.nameEn),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && removeProduct(deleteTarget.id)}
              className="bg-destructive text-white hover:bg-brand-red-dark"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(notifyPrompt)}
        onOpenChange={(o) => !o && setNotifyPrompt(null)}
      >
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <BellRing className="size-4 text-primary" />
              {t("admin.products.notifyPromptTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.products.notifyPromptDesc", {
                count: formatNumber(notifyPrompt?.count ?? 0),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setNotifyPrompt(null)}>
              {t("common.close")}
            </AlertDialogCancel>
            {notifyPrompt && (
              <AlertDialogAction asChild>
                <Link
                  href={`/admin/notify-requests?tab=requests&productId=${notifyPrompt.productId}&status=PENDING`}
                  onClick={() => setNotifyPrompt(null)}
                >
                  {t("admin.products.notifyPromptOpen")}
                </Link>
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} />}>
      <AdminProductsContent />
    </Suspense>
  );
}
