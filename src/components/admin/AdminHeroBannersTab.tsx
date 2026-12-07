"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarClock,
  Edit,
  ImageIcon,
  Monitor,
  Plus,
  Save,
  Search,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  createBanner,
  deleteBanner,
  getAdminBanners,
  getSiteSettings,
  reorderAdminBanners,
  updateBanner,
  updateBannerAutoplaySettings,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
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
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { toDateInputValue } from "@/lib/formHelpers";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import type { Banner } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

const MAX_BANNERS = 10;
const LARGE_IMAGE_BYTES = 1.5 * 1024 * 1024;
const STATUS_OPTS = [
  "all",
  "active",
  "inactive",
  "scheduled",
  "expired",
] as const;

type BannerStatusFilter = (typeof STATUS_OPTS)[number];

function getBannerScheduleBadge(
  banner: Banner,
): "live" | "scheduled" | "expired" | "inactive" {
  if (!banner.isActive) return "inactive";
  const now = Date.now();
  if (banner.startsAt && new Date(banner.startsAt).getTime() > now) {
    return "scheduled";
  }
  if (banner.endsAt && new Date(banner.endsAt).getTime() < now) {
    return "expired";
  }
  return "live";
}

export function AdminHeroBannersTab() {
  const qc = useQueryClient();
  const { t, pick, formatNumber, formatDate } = useTranslation();
  const { getParam, getEnumParam, getNumParam, setParams } = useUrlFilters();

  const urlSearch = getParam("bannerSearch", "");
  const statusFilter = getEnumParam<BannerStatusFilter>(
    "bannerStatus",
    STATUS_OPTS,
    "all",
  );
  const page = getNumParam("bannerPage", 1, 1, 100);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 350);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      setParams(
        { bannerSearch: debouncedSearch, bannerPage: undefined },
        { resetPage: false },
      );
    }
  }, [debouncedSearch, urlSearch, setParams]);

  const { data: settingsRes } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSiteSettings,
  });

  const { data: bannersRes, isLoading } = useQuery({
    queryKey: [
      "admin-banners",
      {
        page,
        limit: PAGINATION_LIMITS.ADMIN_BANNERS,
        search: urlSearch,
        status: statusFilter,
      },
    ],
    queryFn: () =>
      getAdminBanners({
        page,
        limit: PAGINATION_LIMITS.ADMIN_BANNERS,
        search: urlSearch.trim() || undefined,
        status: statusFilter,
      }),
    placeholderData: keepPreviousData,
  });

  const banners = bannersRes?.data || [];
  const meta = bannersRes?.meta;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ bannerPage: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  // Autoplay settings state
  const [autoplayEnabled, setAutoplayEnabled] = useState(true);
  const [autoplaySeconds, setAutoplaySeconds] = useState("3");

  useEffect(() => {
    if (settingsRes?.data) {
      setAutoplayEnabled(settingsRes.data.bannerAutoplayEnabled ?? true);
      setAutoplaySeconds(String(settingsRes.data.bannerAutoplaySeconds ?? 3));
    }
  }, [settingsRes]);

  const invalidateBanners = () => {
    qc.invalidateQueries({ queryKey: ["admin-banners"] });
    qc.invalidateQueries({ queryKey: ["public-banners"] });
    qc.invalidateQueries({ queryKey: ["site-settings"] });
  };

  const { mutate: saveAutoplay, isPending: isSavingAutoplay } = useMutation({
    mutationFn: () => {
      const parsed = Math.min(10, Math.max(2, Number(autoplaySeconds) || 3));
      return updateBannerAutoplaySettings({
        bannerAutoplayEnabled: autoplayEnabled,
        bannerAutoplaySeconds: parsed,
      });
    },
    onSuccess: () => {
      toast.success(t("common.save"));
      invalidateBanners();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  // Create / Edit Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Banner | null>(null);

  const [title, setTitle] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [subtitleEn, setSubtitleEn] = useState("");
  const [altText, setAltText] = useState("");
  const [altTextEn, setAltTextEn] = useState("");
  const [link, setLink] = useState("/shop");
  const [buttonText, setButtonText] = useState("অর্ডার করুন");
  const [buttonTextEn, setButtonTextEn] = useState("Order Now");
  const [isActive, setIsActive] = useState(true);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [desktopFile, setDesktopFile] = useState<File | null>(null);
  const [mobileFile, setMobileFile] = useState<File | null>(null);
  const [clearMobileImage, setClearMobileImage] = useState(false);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">(
    "desktop",
  );

  const desktopPreviewUrl = useMemo(() => {
    if (desktopFile) return URL.createObjectURL(desktopFile);
    return editing?.imageUrl || "";
  }, [desktopFile, editing]);

  const mobilePreviewUrl = useMemo(() => {
    if (mobileFile) return URL.createObjectURL(mobileFile);
    if (clearMobileImage) return "";
    return editing?.mobileImageUrl || "";
  }, [mobileFile, clearMobileImage, editing]);

  useEffect(() => {
    return () => {
      if (desktopFile && desktopPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(desktopPreviewUrl);
      }
    };
  }, [desktopFile, desktopPreviewUrl]);

  useEffect(() => {
    return () => {
      if (mobileFile && mobilePreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(mobilePreviewUrl);
      }
    };
  }, [mobileFile, mobilePreviewUrl]);

  const openCreateDialog = () => {
    setEditing(null);
    setTitle("");
    setTitleEn("");
    setSubtitle("");
    setSubtitleEn("");
    setAltText("");
    setAltTextEn("");
    setLink("/shop");
    setButtonText("অর্ডার করুন");
    setButtonTextEn("Order Now");
    setIsActive(true);
    setStartsAt("");
    setEndsAt("");
    setDesktopFile(null);
    setMobileFile(null);
    setClearMobileImage(false);
    setPreviewMode("desktop");
    setDialogOpen(true);
  };

  const openEditDialog = (banner: Banner) => {
    setEditing(banner);
    setTitle(banner.title || "");
    setTitleEn(banner.titleEn || "");
    setSubtitle(banner.subtitle || "");
    setSubtitleEn(banner.subtitleEn || "");
    setAltText(banner.altText || "");
    setAltTextEn(banner.altTextEn || "");
    setLink(banner.link || "");
    setButtonText(banner.buttonText || "");
    setButtonTextEn(banner.buttonTextEn || "");
    setIsActive(banner.isActive ?? true);
    setStartsAt(toDateInputValue(banner.startsAt));
    setEndsAt(toDateInputValue(banner.endsAt));
    setDesktopFile(null);
    setMobileFile(null);
    setClearMobileImage(false);
    setPreviewMode("desktop");
    setDialogOpen(true);
  };

  const { mutate: saveBanner, isPending: isSavingBanner } = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      const payload: Record<string, unknown> = {
        title: title.trim(),
        titleEn: titleEn.trim() || null,
        subtitle: subtitle.trim() || null,
        subtitleEn: subtitleEn.trim() || null,
        altText: altText.trim() || null,
        altTextEn: altTextEn.trim() || null,
        link: link.trim() || null,
        buttonText: buttonText.trim() || null,
        buttonTextEn: buttonTextEn.trim() || null,
        isActive,
        startsAt: startsAt ? `${startsAt}T00:00:00.000+06:00` : null,
        endsAt: endsAt ? `${endsAt}T23:59:59.999+06:00` : null,
      };
      if (editing && clearMobileImage && !mobileFile) {
        payload.mobileImageUrl = null;
      }
      fd.append("data", JSON.stringify(payload));
      if (desktopFile) fd.append("image", desktopFile);
      if (mobileFile) fd.append("mobileImage", mobileFile);

      return editing ? updateBanner(editing.id, fd) : createBanner(fd);
    },
    onSuccess: () => {
      toast.success(t("common.save"));
      invalidateBanners();
      setDialogOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: toggleActive } = useMutation({
    mutationFn: ({ id, nextActive }: { id: string; nextActive: boolean }) => {
      const fd = new FormData();
      fd.append("data", JSON.stringify({ isActive: nextActive }));
      return updateBanner(id, fd);
    },
    onSuccess: () => {
      toast.success(t("common.save"));
      invalidateBanners();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: reorder, isPending: isReordering } = useMutation({
    mutationFn: (orderedIds: string[]) => reorderAdminBanners(orderedIds),
    onSuccess: () => {
      toast.success(t("common.save"));
      invalidateBanners();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: confirmDelete, isPending: isDeleting } = useMutation({
    mutationFn: (id: string) => deleteBanner(id),
    onSuccess: () => {
      toast.success(t("common.delete"));
      setDeleteTarget(null);
      invalidateBanners();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const isFiltered = Boolean(urlSearch.trim()) || statusFilter !== "all";
  const canReorder = !isFiltered && (meta?.totalPages ?? 1) <= 1;
  const totalCount = meta?.total ?? banners.length;
  const atBannerLimit = !isFiltered && totalCount >= MAX_BANNERS;

  const moveBanner = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const nextOrder = [...banners];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    reorder(nextOrder.map((b) => b.id));
  };

  return (
    <div className="space-y-5 pt-3">
      {/* Slider Autoplay Card */}
      <Card className="rounded-card border-border bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold leading-[1.35]">
            {t("admin.banners.autoplayTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <Switch
                id="bannerAutoplayEnabledSwitch"
                checked={autoplayEnabled}
                onCheckedChange={setAutoplayEnabled}
              />
              <Label
                htmlFor="bannerAutoplayEnabledSwitch"
                className="cursor-pointer font-normal"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {t("admin.banners.autoplayEnabled")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("admin.banners.autoplayEnabledDesc")}
                  </p>
                </div>
              </Label>
            </div>

            <div className="w-full space-y-1 sm:w-52">
              <Label htmlFor="autoplaySeconds" className="text-xs">
                {t("admin.banners.autoplaySeconds")}
              </Label>
              <Input
                id="autoplaySeconds"
                type="number"
                min={2}
                max={10}
                value={autoplaySeconds}
                onChange={(e) => setAutoplaySeconds(e.target.value)}
                disabled={!autoplayEnabled}
              />
            </div>
          </div>

          <Button
            type="button"
            onClick={() => saveAutoplay()}
            disabled={isSavingAutoplay}
            className="w-full gap-2 sm:w-auto"
          >
            <Save className="size-4" />
            {isSavingAutoplay
              ? t("common.saving")
              : t("admin.banners.saveAutoplay")}
          </Button>
        </CardContent>
      </Card>

      {/* Banners Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("common.search")}
              className="pr-9"
            />
            <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) =>
              setParams(
                { bannerStatus: v, bannerPage: undefined },
                { defaults: { bannerStatus: "all" }, resetPage: false },
              )
            }
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              <SelectItem value="active">{t("common.active")}</SelectItem>
              <SelectItem value="inactive">{t("common.inactive")}</SelectItem>
              <SelectItem value="scheduled">
                {t("admin.banners.scheduledBadge")}
              </SelectItem>
              <SelectItem value="expired">
                {t("admin.banners.expiredBadge")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={openCreateDialog}
          disabled={atBannerLimit}
          className="w-full gap-2 sm:w-auto"
        >
          <Plus className="size-4" />
          {t("admin.banners.addBanner")}
        </Button>
      </div>

      {/* Banners Grid / List */}
      {isLoading ? (
        <AdminTableSkeleton rows={3} />
      ) : banners.length === 0 ? (
        <AdminEmptyState icon={ImageIcon} title={t("admin.banners.empty")} />
      ) : (
        <div className="space-y-3">
          {banners.map((b, idx) => {
            const sched = getBannerScheduleBadge(b);
            return (
              <div
                key={b.id}
                className="flex flex-col gap-4 rounded-card border border-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl border border-border bg-brand-green-tint sm:h-24 sm:w-44 sm:aspect-auto">
                    <img
                      src={optimizeImageUrl(b.imageUrl, 500)}
                      alt={
                        pick(b.altText, b.altTextEn) || pick(b.title, b.titleEn)
                      }
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded-md bg-white/95 px-2 py-0.5 text-xs font-bold text-[#1B2B1F] border border-border">
                      #
                      {formatNumber(
                        (page - 1) * PAGINATION_LIMITS.ADMIN_BANNERS + idx + 1,
                      )}
                    </span>
                    {b.mobileImageUrl && (
                      <span
                        title={t("admin.banners.mobileImage")}
                        className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[11px] font-medium text-[#0A7D35] border border-border"
                      >
                        <Smartphone className="size-3" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-base font-bold text-foreground">
                        {pick(b.title, b.titleEn)}
                      </p>
                      <Badge
                        variant={
                          sched === "live"
                            ? "default"
                            : sched === "expired"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {sched === "live"
                          ? t("admin.banners.liveNow")
                          : sched === "scheduled"
                            ? t("admin.banners.scheduledBadge")
                            : sched === "expired"
                              ? t("admin.banners.expiredBadge")
                              : t("common.inactive")}
                      </Badge>
                    </div>

                    {pick(b.subtitle, b.subtitleEn) && (
                      <p className="line-clamp-1 text-sm text-muted-foreground">
                        {pick(b.subtitle, b.subtitleEn)}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {b.link && <span className="font-mono">{b.link}</span>}
                      {(b.startsAt || b.endsAt) && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="size-3.5" />
                          {b.startsAt ? formatDate(b.startsAt) : "..."} →{" "}
                          {b.endsAt ? formatDate(b.endsAt) : "..."}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={Boolean(b.isActive)}
                      onCheckedChange={(checked) =>
                        toggleActive({ id: b.id, nextActive: checked })
                      }
                      aria-label={t("common.status")}
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canReorder && (
                      <>
                        <Button
                          size="icon-sm"
                          variant="outline"
                          disabled={idx === 0 || isReordering}
                          onClick={() => moveBanner(idx, -1)}
                          aria-label={t("admin.banners.moveUp")}
                          title={t("admin.banners.moveUp")}
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="outline"
                          disabled={idx === banners.length - 1 || isReordering}
                          onClick={() => moveBanner(idx, 1)}
                          aria-label={t("admin.banners.moveDown")}
                          title={t("admin.banners.moveDown")}
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                      </>
                    )}
                    <Button
                      size="icon-sm"
                      variant="outline"
                      onClick={() => openEditDialog(b)}
                      aria-label={t("common.edit")}
                      title={t("common.edit")}
                    >
                      <Edit className="size-3.5" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      onClick={() => setDeleteTarget(b)}
                      aria-label={t("common.delete")}
                      title={t("common.delete")}
                      className="text-destructive hover:bg-brand-red-tint"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          <PaginationNav
            page={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 0}
            pageParamKey="bannerPage"
          />
        </div>
      )}

      {/* Create / Edit Banner Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-white sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("admin.banners.editBanner")
                : t("admin.banners.addBanner")}
            </DialogTitle>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveBanner();
            }}
            className="space-y-4"
          >
            {/* Mini Preview */}
            {desktopPreviewUrl && (
              <div className="space-y-2 rounded-xl border border-border bg-brand-green-tint p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {t("admin.banners.preview")}
                  </span>
                  <div className="flex items-center gap-1 rounded-lg border border-border bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMode("desktop")}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
                        previewMode === "desktop"
                          ? "bg-[#0A7D35] text-white"
                          : "text-muted-foreground",
                      )}
                    >
                      <Monitor className="size-3.5" />
                      {t("admin.banners.desktopPreview")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode("mobile")}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
                        previewMode === "mobile"
                          ? "bg-[#0A7D35] text-white"
                          : "text-muted-foreground",
                      )}
                    >
                      <Smartphone className="size-3.5" />
                      {t("admin.banners.mobilePreview")}
                    </button>
                  </div>
                </div>

                {previewMode === "desktop" ? (
                  <div className="grid items-center gap-3 rounded-xl border border-border bg-white p-3 sm:grid-cols-12">
                    <div className="space-y-1.5 sm:col-span-6">
                      <p className="line-clamp-2 text-sm font-bold text-[#1B2B1F]">
                        {title || "ব্যানার শিরোনাম"}
                      </p>
                      {subtitle && (
                        <p className="line-clamp-2 text-xs text-[#5F6B62]">
                          {subtitle}
                        </p>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#0A7D35] px-2.5 py-1 text-[11px] font-semibold text-white">
                        {buttonText || "অর্ডার করুন"}
                        <ArrowRight className="size-3" />
                      </span>
                    </div>
                    <div className="aspect-[16/10] overflow-hidden rounded-lg border border-border sm:col-span-6">
                      <img
                        src={desktopPreviewUrl}
                        alt={altText || title || "Preview"}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto max-w-[230px] space-y-2 rounded-xl border border-border bg-white p-3">
                    <p className="line-clamp-2 text-xs font-bold text-[#1B2B1F]">
                      {title || "ব্যানার শিরোনাম"}
                    </p>
                    <div className="aspect-[16/10] overflow-hidden rounded-lg border border-border">
                      <img
                        src={mobilePreviewUrl || desktopPreviewUrl}
                        alt={altText || title || "Mobile preview"}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#0A7D35] px-2.5 py-1 text-[11px] font-semibold text-white">
                      {buttonText || "অর্ডার করুন"}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Title (Bn) *</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Title (En)</Label>
                <Input
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Subtitle (Bn)</Label>
                <Input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Subtitle (En)</Label>
                <Input
                  value={subtitleEn}
                  onChange={(e) => setSubtitleEn(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Link (/shop or https://...)</Label>
                <Input
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="/shop"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Button (Bn)</Label>
                <Input
                  value={buttonText}
                  onChange={(e) => setButtonText(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Button (En)</Label>
                <Input
                  value={buttonTextEn}
                  onChange={(e) => setButtonTextEn(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("admin.banners.altTextBn")}</Label>
                <Input
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.banners.altTextEn")}</Label>
                <Input
                  value={altTextEn}
                  onChange={(e) => setAltTextEn(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("admin.banners.startsAt")}</Label>
                <Input
                  type="date"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.banners.endsAt")}</Label>
                <Input
                  type="date"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>
                  {t("admin.banners.desktopImage")} {editing ? "" : "*"}
                </Label>
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setDesktopFile(e.target.files?.[0] || null)}
                  required={!editing}
                />
                {desktopFile && desktopFile.size > LARGE_IMAGE_BYTES && (
                  <p className="text-xs font-medium text-amber-700">
                    {t("admin.banners.imageSizeWarn")}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label>{t("admin.banners.mobileImage")}</Label>
                  {mobilePreviewUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileFile(null);
                        setClearMobileImage(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-destructive hover:underline"
                    >
                      <X className="size-3" />
                      {t("admin.banners.clearMobileImage")}
                    </button>
                  )}
                </div>
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setMobileFile(f);
                    if (f) setClearMobileImage(false);
                  }}
                />
                {mobileFile && mobileFile.size > LARGE_IMAGE_BYTES && (
                  <p className="text-xs font-medium text-amber-700">
                    {t("admin.banners.imageSizeWarn")}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Switch
                id="bannerIsActiveSwitch"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
              <Label
                htmlFor="bannerIsActiveSwitch"
                className="cursor-pointer text-sm font-medium"
              >
                {t("common.active")}
              </Label>
            </div>

            <Button type="submit" disabled={isSavingBanner} className="w-full">
              {isSavingBanner ? t("common.saving") : t("common.save")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.banners.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.banners.deleteDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && confirmDelete(deleteTarget.id)}
              disabled={isDeleting}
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
