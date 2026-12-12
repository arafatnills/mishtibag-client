"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Pin,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  deleteAdminRecommendation,
  getAdminProducts,
  getAdminRecommendations,
  recalculateAdminRecommendations,
  updateAdminRecommendationSettings,
  upsertAdminRecommendationPin,
} from "@/api/admin.api";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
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
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { AdminRecommendationProductRow } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

function formatShortDate(iso?: string | null) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("bn-BD", {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

function AdminRecommendationsContent() {
  const { t, pick, formatNumber } = useTranslation();
  const qc = useQueryClient();
  const enabled = useFeatureFlag("recommendations");
  const { getParam, getNumParam, setParams } = useUrlFilters();

  const page = getNumParam("page", 1, 1, 1000);
  const searchFilter = getParam("search", "");
  const [searchInput, setSearchInput] = useState(searchFilter);

  const [lookbackDays, setLookbackDays] = useState("180");
  const [maxItems, setMaxItems] = useState("4");

  const [pinTarget, setPinTarget] =
    useState<AdminRecommendationProductRow | null>(null);
  const [relatedProductId, setRelatedProductId] = useState("");
  const [pinAction, setPinAction] = useState<"PIN" | "EXCLUDE">("PIN");
  const [sortOrder, setSortOrder] = useState("0");

  const recQuery = useQuery({
    queryKey: ["admin-recommendations", page, searchFilter],
    queryFn: () =>
      getAdminRecommendations({
        page,
        limit: 15,
        search: searchFilter || undefined,
      }),
    enabled,
  });

  const allProductsQuery = useQuery({
    queryKey: ["admin-products-picker"],
    queryFn: () => getAdminProducts({ limit: 100, status: "active" }),
    enabled: enabled && Boolean(pinTarget),
  });

  useEffect(() => {
    const s = recQuery.data?.data?.settings;
    if (s) {
      setLookbackDays(String(s.fbtLookbackDays));
      setMaxItems(String(s.fbtMaxItems));
    }
  }, [recQuery.data?.data?.settings]);

  const recalcMutation = useMutation({
    mutationFn: recalculateAdminRecommendations,
    onSuccess: (res) => {
      const d = res.data;
      toast.success(
        t("admin.recommendations.recalculateDone", {
          orders: formatNumber(d?.ordersScanned ?? 0),
          pairs: formatNumber(d?.pairsUpdated ?? 0),
        }),
      );
      qc.invalidateQueries({ queryKey: ["admin-recommendations"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveSettingsMutation = useMutation({
    mutationFn: () =>
      updateAdminRecommendationSettings({
        fbtLookbackDays: Number(lookbackDays) || 180,
        fbtMaxItems: Number(maxItems) || 4,
      }),
    onSuccess: () => {
      toast.success(t("admin.recommendations.settingsSaved"));
      qc.invalidateQueries({ queryKey: ["admin-recommendations"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const savePinMutation = useMutation({
    mutationFn: () => {
      if (!pinTarget || !relatedProductId) {
        throw new Error("Select a product");
      }
      return upsertAdminRecommendationPin({
        productId: pinTarget.id,
        relatedProductId,
        isPinned: pinAction === "PIN",
        isExcluded: pinAction === "EXCLUDE",
        sortOrder: Number(sortOrder) || 0,
      });
    },
    onSuccess: () => {
      toast.success(t("admin.recommendations.savedPin"));
      setPinTarget(null);
      setRelatedProductId("");
      qc.invalidateQueries({ queryKey: ["admin-recommendations"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deletePinMutation = useMutation({
    mutationFn: deleteAdminRecommendation,
    onSuccess: () => {
      toast.success(t("admin.recommendations.deletedPin"));
      qc.invalidateQueries({ queryKey: ["admin-recommendations"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!enabled) {
    return (
      <div className="space-y-4">
        <AdminPageHeader
          title={t("admin.recommendations.title")}
          description={t("admin.recommendations.subtitle")}
        />
        <Card className="rounded-card border-border bg-white p-6 text-center text-sm text-muted-foreground">
          {t("common.featureDisabled")}
        </Card>
      </div>
    );
  }

  const rows = recQuery.data?.data?.items ?? [];
  const settings = recQuery.data?.data?.settings;
  const meta = recQuery.data?.meta;
  const pickerProducts = (allProductsQuery.data?.data ?? []).filter(
    (p) => p.id !== pinTarget?.id,
  );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.recommendations.title")}
        description={t("admin.recommendations.subtitle")}
        actions={
          <Button
            onClick={() => recalcMutation.mutate()}
            disabled={recalcMutation.isPending}
            className="min-h-11 w-full gap-2 sm:w-auto"
          >
            <RefreshCw
              className={`size-4 ${recalcMutation.isPending ? "animate-spin" : ""}`}
            />
            {recalcMutation.isPending
              ? t("admin.recommendations.recalculating")
              : t("admin.recommendations.recalculate")}
          </Button>
        }
      />

      {/* Settings & Last Computed Card */}
      <Card className="rounded-card border-border bg-white">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <Sparkles className="size-4 text-primary" />
              {t("admin.recommendations.lastComputed")}
            </CardTitle>
            <span className="text-xs font-medium text-muted-foreground">
              {settings?.fbtLastComputedAt
                ? formatShortDate(settings.fbtLastComputedAt)
                : t("admin.recommendations.neverComputed")}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveSettingsMutation.mutate();
            }}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="fbt-lookback">
                {t("admin.recommendations.lookbackDays")}
              </Label>
              <Input
                id="fbt-lookback"
                type="number"
                min={7}
                max={730}
                value={lookbackDays}
                onChange={(e) => setLookbackDays(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fbt-max">
                {t("admin.recommendations.maxItems")}
              </Label>
              <Input
                id="fbt-max"
                type="number"
                min={2}
                max={8}
                value={maxItems}
                onChange={(e) => setMaxItems(e.target.value)}
                className="min-h-11"
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              disabled={saveSettingsMutation.isPending}
              className="min-h-11 gap-2"
            >
              <Save className="size-4" />
              {t("admin.recommendations.saveSettings")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setParams({ search: searchInput.trim(), page: "1" });
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t("admin.recommendations.searchPlaceholder")}
            className="min-h-11 pl-9"
          />
        </div>
        <Button type="submit" variant="outline" className="min-h-11">
          {t("common.search")}
        </Button>
      </form>

      {/* Product FBT List */}
      {recQuery.isLoading ? (
        <AdminTableSkeleton rows={5} />
      ) : (
        <div className="space-y-3">
          {rows.map((prod) => (
            <Card key={prod.id} className="rounded-card border-border bg-white">
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      {pick(prod.nameBn, prod.nameEn)}
                    </h3>
                    <p className="text-xs text-muted-foreground">{prod.slug}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setPinTarget(prod);
                      setRelatedProductId("");
                      setPinAction("PIN");
                      setSortOrder("0");
                    }}
                    className="min-h-10 gap-1.5"
                  >
                    <Plus className="size-4" />
                    {t("admin.recommendations.pinAdd")}
                  </Button>
                </div>

                {prod.coPurchasesAsSource.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {t("admin.recommendations.noPairs")}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {prod.coPurchasesAsSource.map((pair) => (
                      <div
                        key={pair.id}
                        className="flex items-center gap-2 rounded-xl border border-border bg-brand-green-tint/40 px-3 py-1.5 text-xs"
                      >
                        <span className="font-semibold text-foreground">
                          {pick(
                            pair.relatedProduct.nameBn,
                            pair.relatedProduct.nameEn,
                          )}
                        </span>
                        {pair.isPinned && (
                          <Badge className="gap-1 bg-primary text-[10px]">
                            <Pin className="size-2.5" />
                            {t("admin.recommendations.pinnedBadge")}
                          </Badge>
                        )}
                        {pair.isExcluded && (
                          <Badge
                            variant="destructive"
                            className="gap-1 text-[10px]"
                          >
                            <Ban className="size-2.5" />
                            {t("admin.recommendations.excludedBadge")}
                          </Badge>
                        )}
                        {!pair.isPinned && !pair.isExcluded && (
                          <Badge variant="outline" className="text-[10px]">
                            {t("admin.recommendations.autoBadge", {
                              count: formatNumber(pair.coOrderCount),
                            })}
                          </Badge>
                        )}
                        <button
                          type="button"
                          onClick={() => deletePinMutation.mutate(pair.id)}
                          aria-label={t("common.delete")}
                          className="ml-1 rounded p-1 text-muted-foreground hover:bg-brand-red-tint hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <PaginationNav page={meta.page} totalPages={meta.totalPages} />
      )}

      {/* Pin / Exclude Modal */}
      <Dialog
        open={Boolean(pinTarget)}
        onOpenChange={(v) => {
          if (!v) setPinTarget(null);
        }}
      >
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("admin.recommendations.modalTitle")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {pinTarget && (
              <p className="text-sm font-semibold text-primary">
                {pick(pinTarget.nameBn, pinTarget.nameEn)}
              </p>
            )}
            <div className="space-y-1.5">
              <Label>{t("admin.recommendations.targetProduct")}</Label>
              <Select
                value={relatedProductId}
                onValueChange={setRelatedProductId}
              >
                <SelectTrigger className="min-h-11">
                  <SelectValue
                    placeholder={t("admin.recommendations.targetProduct")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {pickerProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {pick(p.nameBn, p.nameEn)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.recommendations.actionLabel")}</Label>
              <Select
                value={pinAction}
                onValueChange={(v) => setPinAction(v as "PIN" | "EXCLUDE")}
              >
                <SelectTrigger className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PIN">
                    {t("admin.recommendations.actionPin")}
                  </SelectItem>
                  <SelectItem value="EXCLUDE">
                    {t("admin.recommendations.actionExclude")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {pinAction === "PIN" && (
              <div className="space-y-1.5">
                <Label>{t("admin.recommendations.sortOrder")}</Label>
                <Input
                  type="number"
                  min={0}
                  max={1000}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="min-h-11"
                />
              </div>
            )}

            <Button
              type="button"
              disabled={!relatedProductId || savePinMutation.isPending}
              onClick={() => savePinMutation.mutate()}
              className="min-h-11 w-full"
            >
              {t("common.save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminRecommendationsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={5} />}>
      <AdminRecommendationsContent />
    </Suspense>
  );
}
