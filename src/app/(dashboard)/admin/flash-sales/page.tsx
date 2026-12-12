"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Flame,
  Pencil,
  Plus,
  Save,
  Search,
  Settings2,
  Trash2,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createAdminFlashSale,
  deleteAdminFlashSale,
  getAdminBundles,
  getAdminFlashSales,
  getAdminFlashStackingSettings,
  getAdminProducts,
  updateAdminFlashSale,
  updateAdminFlashStackingSettings,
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { AdminFlashSaleRow, FlashDiscountType } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

function toLocalDatetimeInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function AdminFlashSalesContent() {
  const { t, pick, formatNumber } = useTranslation();
  const qc = useQueryClient();
  const enabled = useFeatureFlag("bundlesFlashSales");
  const { getParam, getNumParam, setParams } = useUrlFilters();

  const page = getNumParam("page", 1, 1, 1000);
  const statusFilter =
    (getParam("status", "all") as "all" | "active" | "scheduled" | "ended") ||
    "all";
  const searchFilter = getParam("search", "");
  const [searchInput, setSearchInput] = useState(searchFilter);

  const [allowFlashCoupon, setAllowFlashCoupon] = useState(false);
  const [allowFlashTier, setAllowFlashTier] = useState(false);
  const [allowFlashOffer, setAllowFlashOffer] = useState(false);
  const [allowBundleCoupon, setAllowBundleCoupon] = useState(false);
  const [stackLoaded, setStackLoaded] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminFlashSaleRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminFlashSaleRow | null>(
    null,
  );

  const [titleBn, setTitleBn] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [badgeTextBn, setBadgeTextBn] = useState("");
  const [targetType, setTargetType] = useState<"product" | "bundle">("product");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("ALL");
  const [bundleId, setBundleId] = useState("");
  const [discountType, setDiscountType] =
    useState<FlashDiscountType>("PERCENT");
  const [discountValue, setDiscountValue] = useState("15");
  const [maxQuantity, setMaxQuantity] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [isActive, setIsActive] = useState(true);

  const flashQuery = useQuery({
    queryKey: ["admin-flash-sales", page, statusFilter, searchFilter],
    queryFn: () =>
      getAdminFlashSales({
        page,
        limit: 15,
        status: statusFilter,
        search: searchFilter || undefined,
      }),
    enabled,
  });

  const stackingQuery = useQuery({
    queryKey: ["admin-flash-stacking"],
    queryFn: getAdminFlashStackingSettings,
    enabled,
  });

  useEffect(() => {
    const s = stackingQuery.data?.data;
    if (s && !stackLoaded) {
      setAllowFlashCoupon(s.allowFlashSaleWithCoupon);
      setAllowFlashTier(s.allowFlashSaleWithTier);
      setAllowFlashOffer(s.allowFlashSaleWithOffer);
      setAllowBundleCoupon(s.allowBundleWithCoupon);
      setStackLoaded(true);
    }
  }, [stackingQuery.data, stackLoaded]);

  const productsQuery = useQuery({
    queryKey: ["admin-products-flash-picker"],
    queryFn: () => getAdminProducts({ limit: 100 }),
    enabled: enabled && dialogOpen && !editing && targetType === "product",
  });

  const bundlesQuery = useQuery({
    queryKey: ["admin-bundles-flash-picker"],
    queryFn: () => getAdminBundles({ limit: 50 }),
    enabled: enabled && dialogOpen && !editing && targetType === "bundle",
  });

  const products = productsQuery.data?.data ?? [];
  const selectedProd = products.find((p) => p.id === productId);
  const bundles = bundlesQuery.data?.data ?? [];

  const openCreate = () => {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000);
    setEditing(null);
    setTitleBn("");
    setTitleEn("");
    setBadgeTextBn("ফ্ল্যাশ সেল");
    setTargetType("product");
    setProductId("");
    setVariantId("ALL");
    setBundleId("");
    setDiscountType("PERCENT");
    setDiscountValue("15");
    setMaxQuantity("");
    setStartsAt(toLocalDatetimeInput(now.toISOString()));
    setEndsAt(toLocalDatetimeInput(tomorrow.toISOString()));
    setIsActive(true);
    setDialogOpen(true);
  };

  const openEdit = (row: AdminFlashSaleRow) => {
    setEditing(row);
    setTitleBn(row.titleBn);
    setTitleEn(row.titleEn ?? "");
    setBadgeTextBn(row.badgeTextBn ?? "");
    setTargetType(row.bundleId ? "bundle" : "product");
    setProductId(row.productId ?? "");
    setVariantId(row.variantId ?? "ALL");
    setBundleId(row.bundleId ?? "");
    setDiscountType(row.discountType);
    setDiscountValue(String(row.discountValue));
    setMaxQuantity(
      row.maxQuantity !== null && row.maxQuantity !== undefined
        ? String(row.maxQuantity)
        : "",
    );
    setStartsAt(toLocalDatetimeInput(row.startsAt));
    setEndsAt(toLocalDatetimeInput(row.endsAt));
    setIsActive(row.isActive);
    setDialogOpen(true);
  };

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-flash-sales"] });
    qc.invalidateQueries({ queryKey: ["public-flash-sales"] });
    qc.invalidateQueries({ queryKey: ["public-bundles"] });
    qc.invalidateQueries({ queryKey: ["public-bundle"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
  };

  const saveStackMut = useMutation({
    mutationFn: () =>
      updateAdminFlashStackingSettings({
        allowFlashSaleWithCoupon: allowFlashCoupon,
        allowFlashSaleWithTier: allowFlashTier,
        allowFlashSaleWithOffer: allowFlashOffer,
        allowBundleWithCoupon: allowBundleCoupon,
      }),
    onSuccess: () => {
      toast.success(t("admin.flashSales.stackSaved"));
      qc.invalidateQueries({ queryKey: ["admin-flash-stacking"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveMut = useMutation({
    mutationFn: async () => {
      const startIso = new Date(startsAt).toISOString();
      const endIso = new Date(endsAt).toISOString();
      const parsedVal = Number.parseInt(discountValue, 10);
      const parsedMax = maxQuantity.trim()
        ? Number.parseInt(maxQuantity, 10)
        : null;

      if (editing) {
        return updateAdminFlashSale(editing.id, {
          titleBn: titleBn.trim(),
          titleEn: titleEn.trim() || null,
          badgeTextBn: badgeTextBn.trim() || null,
          discountType,
          discountValue: parsedVal,
          maxQuantity: parsedMax,
          startsAt: startIso,
          endsAt: endIso,
          isActive,
        });
      }

      return createAdminFlashSale({
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim() || null,
        badgeTextBn: badgeTextBn.trim() || null,
        productId: targetType === "product" ? productId : null,
        variantId:
          targetType === "product" && variantId !== "ALL" ? variantId : null,
        bundleId: targetType === "bundle" ? bundleId : null,
        discountType,
        discountValue: parsedVal,
        maxQuantity: parsedMax,
        startsAt: startIso,
        endsAt: endIso,
        isActive,
      });
    },
    onSuccess: () => {
      toast.success(t("admin.flashSales.saved"));
      setDialogOpen(false);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteAdminFlashSale(id),
    onSuccess: () => {
      toast.success(t("admin.flashSales.deleted"));
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!enabled) {
    return (
      <div className="space-y-4">
        <AdminPageHeader
          title={t("admin.flashSales.title")}
          description={t("admin.flashSales.subtitle")}
        />
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            {t("common.featureDisabled")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const items = flashQuery.data?.data?.items ?? [];
  const totalPages = flashQuery.data?.meta?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("admin.flashSales.title")}
        description={t("admin.flashSales.subtitle")}
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="min-h-11 gap-2 sm:min-h-10"
          >
            <Plus className="size-4" />
            <span>{t("admin.flashSales.add")}</span>
          </Button>
        }
      />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings2 className="size-4 text-primary" />
            <span>{t("admin.flashSales.stackingTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
              <Label className="text-sm">
                {t("admin.flashSales.stackCoupon")}
              </Label>
              <Switch
                checked={allowFlashCoupon}
                onCheckedChange={setAllowFlashCoupon}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
              <Label className="text-sm">
                {t("admin.flashSales.stackTier")}
              </Label>
              <Switch
                checked={allowFlashTier}
                onCheckedChange={setAllowFlashTier}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
              <Label className="text-sm">
                {t("admin.flashSales.stackOffer")}
              </Label>
              <Switch
                checked={allowFlashOffer}
                onCheckedChange={setAllowFlashOffer}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
              <Label className="text-sm">
                {t("admin.flashSales.stackBundleCoupon")}
              </Label>
              <Switch
                checked={allowBundleCoupon}
                onCheckedChange={setAllowBundleCoupon}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => saveStackMut.mutate()}
              disabled={saveStackMut.isPending}
              className="min-h-11 gap-2 sm:min-h-10"
            >
              <Save className="size-4" />
              <span>{t("common.save")}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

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
              placeholder={pick("নাম লিখে খুঁজুন...", "Search by title...")}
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
            value={statusFilter}
            onValueChange={(val) => setParams({ status: val, page: 1 })}
          >
            <SelectTrigger className="min-h-11 w-full sm:min-h-10 sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="ended">Ended / Inactive</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {flashQuery.isLoading ? (
        <AdminTableSkeleton rows={4} />
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <Flame className="size-8 text-muted-foreground/60" />
            <p>{t("admin.flashSales.noItems")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((fs) => {
            const targetName = fs.bundle
              ? pick(fs.bundle.nameBn, fs.bundle.nameEn)
              : fs.product
                ? `${pick(fs.product.nameBn, fs.product.nameEn)}${fs.variant ? ` (${pick(fs.variant.nameBn, fs.variant.nameEn)})` : ""}`
                : "-";
            return (
              <Card key={fs.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-foreground">
                        {pick(fs.titleBn, fs.titleEn ?? fs.titleBn)}
                      </span>
                      <Badge variant="destructive">
                        {fs.discountType === "PERCENT"
                          ? `-${formatNumber(fs.discountValue)}%`
                          : fs.discountType === "FIXED_AMOUNT"
                            ? `-৳${formatNumber(fs.discountValue)}`
                            : `৳${formatNumber(fs.discountValue)}`}
                      </Badge>
                      {!fs.isActive && (
                        <Badge variant="secondary">
                          {t("admin.qa.inactiveTag")}
                        </Badge>
                      )}
                      {fs.maxQuantity !== null &&
                        fs.maxQuantity !== undefined && (
                          <Badge variant="outline">
                            {formatNumber(fs.soldQuantity)} /{" "}
                            {formatNumber(fs.maxQuantity)}
                          </Badge>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {targetName} •{" "}
                      {new Date(fs.startsAt).toLocaleString("en-GB", {
                        timeZone: "Asia/Dhaka",
                      })}{" "}
                      →{" "}
                      {new Date(fs.endsAt).toLocaleString("en-GB", {
                        timeZone: "Asia/Dhaka",
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(fs)}
                      className="min-h-11 gap-1.5 sm:min-h-9"
                    >
                      <Pencil className="size-4" />
                      <span>{t("common.edit")}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(fs)}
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("admin.flashSales.edit") : t("admin.flashSales.add")}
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
                <Label>Title (Bangla) *</Label>
                <Input
                  required
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Title (English)</Label>
                <Input
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Badge Text (Bangla)</Label>
              <Input
                value={badgeTextBn}
                onChange={(e) => setBadgeTextBn(e.target.value)}
              />
            </div>

            {!editing && (
              <>
                <div className="space-y-1.5">
                  <Label>Target Type</Label>
                  <Select
                    value={targetType}
                    onValueChange={(val) =>
                      setTargetType(val as "product" | "bundle")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="product">Product / Variant</SelectItem>
                      <SelectItem value="bundle">Combo Bundle</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {targetType === "product" ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Product *</Label>
                      <Select
                        value={productId}
                        onValueChange={(val) => {
                          setProductId(val);
                          setVariantId("ALL");
                        }}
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
                    {selectedProd && selectedProd.variants.length > 0 && (
                      <div className="space-y-1.5">
                        <Label>Variant (Optional)</Label>
                        <Select value={variantId} onValueChange={setVariantId}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ALL">
                              All / Product-wide
                            </SelectItem>
                            {selectedProd.variants.map((v) => (
                              <SelectItem key={v.id} value={v.id}>
                                {pick(v.nameBn, v.nameEn)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label>Combo Bundle *</Label>
                    <Select value={bundleId} onValueChange={setBundleId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Bundle" />
                      </SelectTrigger>
                      <SelectContent>
                        {bundles.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {pick(b.nameBn, b.nameEn)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Discount Type</Label>
                <Select
                  value={discountType}
                  onValueChange={(val) =>
                    setDiscountType(val as FlashDiscountType)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENT">Percent (%)</SelectItem>
                    <SelectItem value="FIXED_AMOUNT">Fixed Off (৳)</SelectItem>
                    <SelectItem value="FIXED_PRICE">Fixed Price (৳)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Value *</Label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max Qty Cap (Optional)</Label>
                <Input
                  type="number"
                  min={1}
                  value={maxQuantity}
                  onChange={(e) => setMaxQuantity(e.target.value)}
                  placeholder="Unlimited"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Starts At *</Label>
                <Input
                  type="datetime-local"
                  required
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ends At *</Label>
                <Input
                  type="datetime-local"
                  required
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <Label>{t("admin.bulk.activeLabel")}</Label>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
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
              {deleteTarget ? deleteTarget.titleBn : ""}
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

export default function AdminFlashSalesPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminFlashSalesContent />
    </Suspense>
  );
}
