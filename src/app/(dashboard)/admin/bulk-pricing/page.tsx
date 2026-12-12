"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Layers, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import {
  createAdminBulkTier,
  deleteAdminBulkTier,
  getAdminBulkTiers,
  getAdminProducts,
  updateAdminBulkTier,
} from "@/api/admin.api";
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
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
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
import { Switch } from "@/components/ui/switch";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { AdminBulkTierRow } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

function AdminBulkPricingContent() {
  const { t, pick, formatPrice, formatNumber } = useTranslation();
  const qc = useQueryClient();
  const enabled = useFeatureFlag("bulkPricing");
  const { getParam, getNumParam, setParams } = useUrlFilters();

  const page = getNumParam("page", 1, 1, 1000);
  const activeFilter =
    (getParam("isActive", "ALL") as "ALL" | "true" | "false") || "ALL";
  const searchFilter = getParam("search", "");
  const [searchInput, setSearchInput] = useState(searchFilter);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<AdminBulkTierRow | null>(null);
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState<string>("BASE");
  const [minQty, setMinQty] = useState("5");
  const [unitPrice, setUnitPrice] = useState("");
  const [labelBn, setLabelBn] = useState("");
  const [labelEn, setLabelEn] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminBulkTierRow | null>(
    null,
  );

  const tiersQuery = useQuery({
    queryKey: ["admin-bulk-tiers", page, activeFilter, searchFilter],
    queryFn: () =>
      getAdminBulkTiers({
        page,
        limit: 20,
        isActive: activeFilter,
        search: searchFilter || undefined,
      }),
    enabled,
  });

  const productsQuery = useQuery({
    queryKey: ["admin-products-picker-all"],
    queryFn: () => getAdminProducts({ limit: 100 }),
    enabled: enabled && dialogOpen && !editingRow,
  });

  const products = productsQuery.data?.data ?? [];
  const selectedProduct = products.find((p) => p.id === productId);

  const openCreate = () => {
    setEditingRow(null);
    setProductId("");
    setVariantId("BASE");
    setMinQty("5");
    setUnitPrice("");
    setLabelBn("");
    setLabelEn("");
    setIsActive(true);
    setDialogOpen(true);
  };

  const openEdit = (row: AdminBulkTierRow) => {
    setEditingRow(row);
    setProductId(row.productId);
    setVariantId(row.variantId || "BASE");
    setMinQty(String(row.minQty));
    setUnitPrice(String(row.unitPrice));
    setLabelBn(row.labelBn ?? "");
    setLabelEn(row.labelEn ?? "");
    setIsActive(row.isActive);
    setDialogOpen(true);
  };

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["admin-bulk-tiers"] });
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      const parsedMin = Number.parseInt(minQty, 10);
      const parsedPrice = Number.parseInt(unitPrice, 10);
      if (editingRow) {
        return updateAdminBulkTier(editingRow.id, {
          minQty: parsedMin,
          unitPrice: parsedPrice,
          labelBn: labelBn.trim() || null,
          labelEn: labelEn.trim() || null,
          isActive,
        });
      }
      return createAdminBulkTier({
        productId,
        variantId: variantId === "BASE" ? null : variantId,
        minQty: parsedMin,
        unitPrice: parsedPrice,
        labelBn: labelBn.trim() || null,
        labelEn: labelEn.trim() || null,
        isActive,
      });
    },
    onSuccess: () => {
      toast.success(t("admin.bulk.saved"));
      setDialogOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteAdminBulkTier(id),
    onSuccess: () => {
      toast.success(t("admin.bulk.deleted"));
      setDeleteTarget(null);
      invalidateAll();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!enabled) {
    return (
      <div className="space-y-4">
        <AdminPageHeader
          title={t("admin.bulk.title")}
          description={t("admin.bulk.subtitle")}
        />
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            {t("common.featureDisabled")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const items = tiersQuery.data?.data ?? [];
  const totalPages = tiersQuery.data?.meta?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("admin.bulk.title")}
        description={t("admin.bulk.subtitle")}
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="min-h-11 gap-2 sm:min-h-10"
          >
            <Plus className="size-4" />
            <span>{t("admin.bulk.addTier")}</span>
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setParams({ search: searchInput.trim() || null, page: 1 });
              }}
              className="flex flex-1 gap-2"
            >
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t("admin.bulk.searchPlaceholder")}
                className="min-h-11 sm:min-h-10"
              />
              <Button
                type="submit"
                variant="outline"
                className="min-h-11 shrink-0 px-3 sm:min-h-10"
              >
                <Search className="size-4" />
              </Button>
            </form>

            <Select
              value={activeFilter}
              onValueChange={(val) =>
                setParams({ isActive: val === "ALL" ? null : val, page: 1 })
              }
            >
              <SelectTrigger className="min-h-11 w-full sm:min-h-10 sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("common.all")}</SelectItem>
                <SelectItem value="true">
                  {t("admin.bulk.activeLabel")}
                </SelectItem>
                <SelectItem value="false">
                  {t("admin.qa.inactiveTag")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {tiersQuery.isLoading ? (
        <AdminTableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <Layers className="size-8 text-muted-foreground/60" />
            <p>{t("admin.bulk.noItems")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((row) => {
            const regularPrice = row.variant
              ? (row.variant.salePrice ?? row.variant.price)
              : (row.product.salePrice ?? row.product.basePrice);
            return (
              <Card key={row.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-foreground">
                        {pick(row.product.nameBn, row.product.nameEn)}
                      </span>
                      {row.variant && (
                        <Badge variant="outline">
                          {pick(row.variant.nameBn, row.variant.nameEn)}
                        </Badge>
                      )}
                      {!row.isActive && (
                        <Badge variant="secondary">
                          {t("admin.qa.inactiveTag")}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <span className="font-semibold text-primary">
                        {formatNumber(row.minQty)}+ →{" "}
                        {formatPrice(row.unitPrice)}
                      </span>
                      <span className="text-xs line-through">
                        ({formatPrice(regularPrice)})
                      </span>
                      {(row.labelBn || row.labelEn) && (
                        <Badge variant="success">
                          {pick(row.labelBn, row.labelEn)}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(row)}
                      className="min-h-11 gap-1.5 sm:min-h-9"
                    >
                      <Pencil className="size-4" />
                      <span>{t("common.edit")}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(row)}
                      className="min-h-11 text-destructive hover:bg-brand-red-tint hover:text-destructive sm:min-h-9"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {totalPages > 1 && <PaginationNav page={page} totalPages={totalPages} />}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingRow ? t("admin.bulk.editTier") : t("admin.bulk.addTier")}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMut.mutate();
            }}
            className="space-y-4"
          >
            {!editingRow && (
              <>
                <div className="space-y-1.5">
                  <Label>{t("admin.bulk.productLabel")} *</Label>
                  <Select
                    value={productId}
                    onValueChange={(val) => {
                      setProductId(val);
                      setVariantId("BASE");
                    }}
                  >
                    <SelectTrigger className="min-h-11 sm:min-h-10">
                      <SelectValue placeholder={t("admin.bulk.productLabel")} />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {pick(p.nameBn, p.nameEn)} (
                          {formatPrice(p.salePrice ?? p.basePrice)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedProduct && selectedProduct.variants.length > 0 && (
                  <div className="space-y-1.5">
                    <Label>{t("admin.bulk.variantLabel")}</Label>
                    <Select value={variantId} onValueChange={setVariantId}>
                      <SelectTrigger className="min-h-11 sm:min-h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BASE">
                          {t("admin.bulk.baseProductOption")}
                        </SelectItem>
                        {selectedProduct.variants.map((v) => (
                          <SelectItem key={v.id} value={v.id}>
                            {pick(v.nameBn, v.nameEn)} (
                            {formatPrice(v.salePrice ?? v.price)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bulk-min-qty">
                  {t("admin.bulk.minQtyLabel")} *
                </Label>
                <Input
                  id="bulk-min-qty"
                  type="number"
                  min={2}
                  max={100000}
                  required
                  value={minQty}
                  onChange={(e) => setMinQty(e.target.value)}
                  className="min-h-11 sm:min-h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bulk-unit-price">
                  {t("admin.bulk.unitPriceLabel")} *
                </Label>
                <Input
                  id="bulk-unit-price"
                  type="number"
                  min={1}
                  required
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  className="min-h-11 sm:min-h-10"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bulk-label-bn">{t("admin.bulk.labelBn")}</Label>
                <Input
                  id="bulk-label-bn"
                  maxLength={80}
                  value={labelBn}
                  onChange={(e) => setLabelBn(e.target.value)}
                  className="min-h-11 sm:min-h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bulk-label-en">{t("admin.bulk.labelEn")}</Label>
                <Input
                  id="bulk-label-en"
                  maxLength={80}
                  value={labelEn}
                  onChange={(e) => setLabelEn(e.target.value)}
                  className="min-h-11 sm:min-h-10"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <Label htmlFor="bulk-is-active" className="cursor-pointer">
                {t("admin.bulk.activeLabel")}
              </Label>
              <Switch
                id="bulk-is-active"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="min-h-11 sm:min-h-10"
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={saveMut.isPending || (!editingRow && !productId)}
                className="min-h-11 sm:min-h-10"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.delete")}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `${pick(deleteTarget.product.nameBn, deleteTarget.product.nameEn)} (${formatNumber(deleteTarget.minQty)}+)`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function AdminBulkPricingPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={5} />}>
      <AdminBulkPricingContent />
    </Suspense>
  );
}
