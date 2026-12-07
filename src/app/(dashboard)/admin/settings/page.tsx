"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageIcon, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import Image from "next/image";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createBanner,
  deleteBanner,
  getAdminBanners,
  getSiteSettings,
  triggerSiteRebuild,
  updateSiteSettings,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { MetaTrackingCard } from "@/components/admin/MetaTrackingCard";
import { WhatsAppAlertsCard } from "@/components/admin/WhatsAppAlertsCard";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import {
  type SiteSettingFormValues,
  siteSettingToApiPayload,
  siteSettingToFormValues,
} from "@/lib/formHelpers";
import { useTranslation } from "@/lib/i18n";
import { getErrorMessage } from "@/utils/getErrorMessage";

const TAB_OPTS = ["settings", "banners"] as const;

function AdminSettingsContent() {
  const qc = useQueryClient();
  const { t, pick } = useTranslation();
  const { getEnumParam, setParams } = useUrlFilters();
  const tab = getEnumParam<"settings" | "banners">("tab", TAB_OPTS, "settings");

  const { data: settingsRes } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSiteSettings,
  });
  const { data: bannersRes } = useQuery({
    queryKey: ["admin-banners"],
    queryFn: getAdminBanners,
  });

  const [form, setForm] = useState<SiteSettingFormValues>(() =>
    siteSettingToFormValues(),
  );
  const [bannerOpen, setBannerOpen] = useState(false);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerTitleEn, setBannerTitleEn] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerSubtitleEn, setBannerSubtitleEn] = useState("");
  const [bannerLink, setBannerLink] = useState("/shop");
  const [bannerBtn, setBannerBtn] = useState("অর্ডার করুন");
  const [bannerBtnEn, setBannerBtnEn] = useState("Order Now");
  const [bannerFile, setBannerFile] = useState<File | null>(null);

  useEffect(() => {
    if (settingsRes?.data) {
      setForm(siteSettingToFormValues(settingsRes.data));
    }
  }, [settingsRes]);

  const { mutate: saveSettings, isPending: isSaving } = useMutation({
    mutationFn: () => updateSiteSettings(siteSettingToApiPayload(form)),
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["site-settings"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: rebuild, isPending: isRebuilding } = useMutation({
    mutationFn: triggerSiteRebuild,
    onSuccess: () => toast.success("Rebuild triggered!"),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: addBanner, isPending: isAddingBanner } = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append(
        "data",
        JSON.stringify({
          title: bannerTitle,
          titleEn: bannerTitleEn.trim() || undefined,
          subtitle: bannerSubtitle || undefined,
          subtitleEn: bannerSubtitleEn.trim() || undefined,
          link: bannerLink || undefined,
          buttonText: bannerBtn || undefined,
          buttonTextEn: bannerBtnEn.trim() || undefined,
          isActive: true,
        }),
      );
      if (bannerFile) fd.append("image", bannerFile);
      return createBanner(fd);
    },
    onSuccess: () => {
      toast.success(t("common.create"));
      qc.invalidateQueries({ queryKey: ["admin-banners"] });
      setBannerOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeBanner } = useMutation({
    mutationFn: deleteBanner,
    onSuccess: () => {
      toast.success(t("common.delete"));
      qc.invalidateQueries({ queryKey: ["admin-banners"] });
    },
  });

  const banners = bannersRes?.data || [];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.settings.title")}
        description={t("admin.settings.subtitle")}
        actions={
          <Button
            variant="outline"
            disabled={isRebuilding}
            onClick={() => rebuild()}
            className="w-full gap-2 border-[#2D620B] text-secondary sm:w-auto"
          >
            <RefreshCw className="size-4" />
            {t("admin.settings.rebuild")}
          </Button>
        }
      />

      <Tabs
        value={tab}
        onValueChange={(v) =>
          setParams({ tab: v }, { defaults: { tab: "settings" } })
        }
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl p-1 sm:w-auto">
          <TabsTrigger
            value="settings"
            className="min-h-10 flex-1 sm:flex-none"
          >
            {t("admin.settings.tabSettings")}
          </TabsTrigger>
          <TabsTrigger value="banners" className="min-h-10 flex-1 sm:flex-none">
            {t("admin.settings.tabBanners")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-5 pt-3">
          <Card className="rounded-2xl border-border/80 bg-white shadow-soft">
            <CardHeader>
              <CardTitle className="text-base font-bold leading-[1.35]">
                {t("admin.settings.tabSettings")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveSettings();
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Shop Name (Bn)</Label>
                    <Input
                      value={form.shopName || ""}
                      onChange={(e) =>
                        setForm({ ...form, shopName: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Shop Name (En)</Label>
                    <Input
                      value={form.shopNameEn || ""}
                      onChange={(e) =>
                        setForm({ ...form, shopNameEn: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tagline (Bn)</Label>
                    <Input
                      value={form.tagline || ""}
                      onChange={(e) =>
                        setForm({ ...form, tagline: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tagline (En)</Label>
                    <Input
                      value={form.taglineEn || ""}
                      onChange={(e) =>
                        setForm({ ...form, taglineEn: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input
                      value={form.phone || ""}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>WhatsApp (880...)</Label>
                    <Input
                      value={form.whatsapp || ""}
                      onChange={(e) =>
                        setForm({ ...form, whatsapp: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input
                      value={form.email || ""}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Facebook URL</Label>
                    <Input
                      value={form.facebookUrl || ""}
                      onChange={(e) =>
                        setForm({ ...form, facebookUrl: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>bKash Number *</Label>
                    <Input
                      value={form.bkashNumber || ""}
                      onChange={(e) =>
                        setForm({ ...form, bkashNumber: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>bKash Type</Label>
                    <Select
                      value={form.bkashAccountType}
                      onValueChange={(v) =>
                        setForm({
                          ...form,
                          bkashAccountType: v as
                            | "Personal"
                            | "Merchant"
                            | "Agent",
                        })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Personal">Personal</SelectItem>
                        <SelectItem value="Merchant">Merchant</SelectItem>
                        <SelectItem value="Agent">Agent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Free Delivery Threshold (৳)</Label>
                    <Input
                      type="number"
                      value={form.freeDeliveryThreshold}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          freeDeliveryThreshold: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>bKash Instructions (Bn)</Label>
                    <Textarea
                      rows={3}
                      value={form.bkashInstructions || ""}
                      onChange={(e) =>
                        setForm({ ...form, bkashInstructions: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>bKash Instructions (En)</Label>
                    <Textarea
                      rows={3}
                      value={form.bkashInstructionsEn || ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          bkashInstructionsEn: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Announcement Bar (Bn)</Label>
                    <Input
                      value={form.announcementText || ""}
                      onChange={(e) =>
                        setForm({ ...form, announcementText: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Announcement Bar (En)</Label>
                    <Input
                      value={form.announcementTextEn || ""}
                      onChange={(e) =>
                        setForm({ ...form, announcementTextEn: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={Boolean(form.announcementActive)}
                    onCheckedChange={(v) =>
                      setForm({ ...form, announcementActive: v })
                    }
                  />
                  <Label>Announcement Active</Label>
                </div>

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="w-full gap-2 sm:w-auto"
                >
                  <Save className="size-4" />
                  {isSaving
                    ? t("common.saving")
                    : t("admin.settings.saveSettings")}
                </Button>
              </form>
            </CardContent>
          </Card>

          <WhatsAppAlertsCard />
          <MetaTrackingCard />
        </TabsContent>

        <TabsContent value="banners" className="space-y-4 pt-3">
          <div className="flex justify-end">
            <Button
              onClick={() => setBannerOpen(true)}
              className="w-full gap-2 sm:w-auto"
            >
              <Plus className="size-4" />
              {t("common.add")}
            </Button>
          </div>

          {banners.length === 0 ? (
            <AdminEmptyState icon={ImageIcon} title={t("common.noData")} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-xs"
                >
                  <div className="relative h-44 w-full bg-muted">
                    <Image
                      src={b.imageUrl}
                      alt={pick(b.title, b.titleEn)}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">
                        {pick(b.title, b.titleEn)}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {pick(b.subtitle, b.subtitleEn)}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={t("common.delete")}
                      onClick={() => removeBanner(b.id)}
                      className="shrink-0 text-primary hover:bg-brand-red-tint"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={bannerOpen} onOpenChange={setBannerOpen}>
        <DialogContent className="bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("admin.settings.tabBanners")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addBanner();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Title (Bn) *</Label>
                <Input
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Title (En)</Label>
                <Input
                  value={bannerTitleEn}
                  onChange={(e) => setBannerTitleEn(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Subtitle (Bn)</Label>
                <Input
                  value={bannerSubtitle}
                  onChange={(e) => setBannerSubtitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Subtitle (En)</Label>
                <Input
                  value={bannerSubtitleEn}
                  onChange={(e) => setBannerSubtitleEn(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Link</Label>
                <Input
                  value={bannerLink}
                  onChange={(e) => setBannerLink(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Button (Bn)</Label>
                <Input
                  value={bannerBtn}
                  onChange={(e) => setBannerBtn(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Button (En)</Label>
                <Input
                  value={bannerBtnEn}
                  onChange={(e) => setBannerBtnEn(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Image *</Label>
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <Button type="submit" disabled={isAddingBanner} className="w-full">
              {isAddingBanner ? t("common.saving") : t("common.add")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminSettingsContent />
    </Suspense>
  );
}
