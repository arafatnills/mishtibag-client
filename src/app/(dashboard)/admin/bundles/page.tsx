"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Boxes,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createAdminBundle,
  deleteAdminBundle,
  getAdminBundles,
  getAdminProducts,
  updateAdminBundle,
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
import { Textarea } from "@/components/ui/textarea";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { PublicBundle } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

interface DraftComponentRow {
  productId: string;
  variantId: string;
  quantity: string;
}

function AdminBundlesContent() {
  const { t, pick, formatPrice, formatNumber } = useTranslation();
  const qc = useQueryClient();
  const enabled = useFeatureFlag("bundlesFlashSales");
  const { getParam, getNumParam, setParams } = useUrlFilters();

  const page = getNumParam("page", 1, 1, 1000);
  const activeFilter =
    (getParam("isActive", "ALL") as "ALL" | "true" | "false") || "ALL";
  const searchFilter = getParam("search", "");
  const [searchInput, setSearchInput] = useState(searchFilter);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PublicBundle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PublicBundle | null>(null);

  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [descriptionBn, setDescriptionBn] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [bundlePrice, setBundlePrice] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [rows, setRows] = useState<DraftComponentRow[]>([
    { productId: "", variantId: "NONE", quantity: "1" },
  ]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(removeImage ? null : existingImageUrl);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile, existingImageUrl, removeImage]);

  const bundlesQuery = useQuery({
    queryKey: ["admin-bundles", page, activeFilter, searchFilter],
    queryFn: () =>
      getAdminBundles({
        page,
        limit: 15,
        isActive: activeFilter,
        search: searchFilter || undefined,
      }),
    enabled,
  });

  const productsQuery = useQuery({
    queryKey: ["admin-products-bundle-picker"],
    queryFn: () => getAdminProducts({ limit: 100 }),
    enabled: enabled && dialogOpen,
  });

  const products = productsQuery.data?.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setNameBn("");
    setNameEn("");
    setDescriptionBn("");
    setDescriptionEn("");
    setExistingImageUrl(null);
    setImageFile(null);
    setRemoveImage(false);
    setBundlePrice("");
    setIsActive(true);
    setIsFeatured(false);
    setRows([{ productId: "", variantId: "NONE", quantity: "1" }]);
    setDialogOpen(true);
  };

  const openEdit = (b: PublicBundle) => {
    setEditing(b);
    setNameBn(b.nameBn);
    setNameEn(b.nameEn);
    setDescriptionBn(b.descriptionBn ?? "");
    setDescriptionEn(b.descriptionEn ?? "");
    setExistingImageUrl(b.imageUrl ?? null);
    setImageFile(null);
    setRemoveImage(false);
    setBundlePrice(String(b.bundlePrice));
    setIsActive(b.isActive);
    setIsFeatured(b.isFeatured);
    setRows(
      b.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId || "NONE",
        quantity: String(item.quantity),
      })),
    );
    setDialogOpen(true);
  };

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-bundles"] });
    qc.invalidateQueries({ queryKey: ["public-bundles"] });
    qc.invalidateQueries({ queryKey: ["public-bundle"] });
    qc.invalidateQueries({ queryKey: ["public-flash-sales"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      const cleanedItems = rows
        .filter((r) => r.productId)
        .map((r) => ({
          productId: r.productId,
          variantId: r.variantId === "NONE" ? null : r.variantId,
          quantity: Math.max(1, Number.parseInt(r.quantity, 10) || 1),
        }));

      const payload = {
        nameBn: nameBn.trim(),
        nameEn: nameEn.trim(),
        descriptionBn: descriptionBn.trim() || null,
        descriptionEn: descriptionEn.trim() || null,
        ...(editing && removeImage && !imageFile ? { removeImage: true } : {}),
        bundlePrice: Number.parseInt(bundlePrice, 10),
        isActive,
        isFeatured,
        items: cleanedItems,
      };
      const fd = new FormData();
      fd.append("data", JSON.stringify(payload));
      if (imageFile) {
        fd.append("image", imageFile);
      }
      if (editing) {
        return updateAdminBundle(editing.id, fd);
      }
      return createAdminBundle(fd);
    },
    onSuccess: () => {
      toast.success(t("admin.bundles.saved"));
      setDialogOpen(false);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteAdminBundle(id),
    onSuccess: () => {
      toast.success(t("admin.bundles.deleted"));
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!enabled) {
    return (
      <div className="space-y-4">
        <AdminPageHeader
          title={t("admin.bundles.title")}
          description={t("admin.bundles.subtitle")}
        />
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            {t("common.featureDisabled")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const bundles = bundlesQuery.data?.data ?? [];
  const totalPages = bundlesQuery.data?.meta?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("admin.bundles.title")}
        description={t("admin.bundles.subtitle")}
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="min-h-11 gap-2 sm:min-h-10"
          >
            <Plus className="size-4" />
            <span>{t("admin.bundles.add")}</span>
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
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
              placeholder={pick("নাম লিখে খুঁজুন...", "Search by name...")}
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
              <SelectItem value="false">{t("admin.qa.inactiveTag")}</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {bundlesQuery.isLoading ? (
        <AdminTableSkeleton rows={4} />
      ) : bundles.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <Boxes className="size-8 text-muted-foreground/60" />
            <p>{t("admin.bundles.noItems")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {bundles.map((b) => {
            const thumb =
              b.imageUrl ||
              b.items?.[0]?.product?.images?.[0]?.url ||
              "/logo.png";
            return (
              <Card key={b.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-border bg-brand-green-tint">
                      <Image
                        src={thumb}
                        alt={pick(b.nameBn, b.nameEn)}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-foreground">
                          {pick(b.nameBn, b.nameEn)}
                        </span>
                        <Badge variant="success">
                          {formatPrice(b.bundlePrice)}
                        </Badge>
                        {b.regularTotal > b.bundlePrice && (
                          <span className="text-xs text-muted-foreground line-through">
                            {formatPrice(b.regularTotal)}
                          </span>
                        )}
                        {!b.isActive && (
                          <Badge variant="secondary">
                            {t("admin.qa.inactiveTag")}
                          </Badge>
                        )}
                        <Badge variant="outline">
                          {t("bundlesFlash.stockLeft", {
                            count: formatNumber(b.availableStock),
                          })}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {b.items
                          .map(
                            (i) =>
                              `${pick(i.product.nameBn, i.product.nameEn)}${i.variant ? ` (${pick(i.variant.nameBn, i.variant.nameEn)})` : ""} ×${i.quantity}`,
                          )
                          .join(" + ")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(b)}
                      className="min-h-11 gap-1.5 sm:min-h-9"
                    >
                      <Pencil className="size-4" />
                      <span>{t("common.edit")}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(b)}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("admin.bundles.edit") : t("admin.bundles.add")}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMut.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Name (Bangla) *</Label>
                <Input
                  required
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Name (English) *</Label>
                <Input
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bundle-price-input">
                  {t("admin.bundles.bundlePrice")} *
                </Label>
                <Input
                  id="bundle-price-input"
                  type="number"
                  min={1}
                  required
                  value={bundlePrice}
                  onChange={(e) => setBundlePrice(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bundle-image-file">
                  {t("admin.bundles.imageLabel")}
                </Label>
                <div className="flex items-center gap-3 rounded-xl border border-border bg-brand-green-tint/40 p-2.5">
                  <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white">
                    {imagePreview ? (
                      <Image
                        src={imagePreview}
                        alt={nameBn || "Bundle preview"}
                        fill
                        unoptimized
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : (
                      <ImagePlus className="size-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <Input
                      id="bundle-image-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setImageFile(file);
                        if (file) setRemoveImage(false);
                      }}
                      className="h-9 cursor-pointer bg-white text-xs file:mr-2 file:rounded-md file:border-0 file:bg-brand-mint file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-primary"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] text-muted-foreground">
                        {t("admin.bundles.imageHint")}
                      </span>
                      {imagePreview && (
                        <button
                          type="button"
                          onClick={() => {
                            setImageFile(null);
                            setRemoveImage(true);
                          }}
                          className="shrink-0 text-[11px] font-semibold text-destructive hover:underline"
                        >
                          {t("admin.bundles.removeImage")}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Description (Bangla)</Label>
                <Textarea
                  rows={2}
                  value={descriptionBn}
                  onChange={(e) => setDescriptionBn(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description (English)</Label>
                <Textarea
                  rows={2}
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border p-3">
              <div className="flex items-center justify-between">
                <Label className="font-bold">
                  {t("admin.bundles.components")}
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setRows((prev) => [
                      ...prev,
                      { productId: "", variantId: "NONE", quantity: "1" },
                    ])
                  }
                >
                  + {t("admin.bundles.addComponent")}
                </Button>
              </div>
              {rows.map((row, idx) => {
                const prod = products.find((p) => p.id === row.productId);
                return (
                  <div
                    key={`${idx}-${row.productId}`}
                    className="grid gap-2 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-5">
                      <Select
                        value={row.productId}
                        onValueChange={(val) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, productId: val, variantId: "NONE" }
                                : r,
                            ),
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Product" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {pick(p.nameBn, p.nameEn)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-4">
                      <Select
                        value={row.variantId}
                        onValueChange={(val) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, variantId: val } : r,
                            ),
                          )
                        }
                        disabled={!prod || prod.variants.length === 0}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Base</SelectItem>
                          {(prod?.variants ?? []).map((v) => (
                            <SelectItem key={v.id} value={v.id}>
                              {pick(v.nameBn, v.nameEn)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex gap-1.5 sm:col-span-3">
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        value={row.quantity}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, quantity: e.target.value }
                                : r,
                            ),
                          )
                        }
                      />
                      {rows.length > 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <X className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <Label>{t("admin.bulk.activeLabel")}</Label>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <Label>Featured</Label>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={saveMut.isPending}>
                {t("common.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.delete")}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? pick(deleteTarget.nameBn, deleteTarget.nameEn)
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

export default function AdminBundlesPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminBundlesContent />
    </Suspense>
  );
}
