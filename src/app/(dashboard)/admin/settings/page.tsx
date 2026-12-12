"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Bell, PackageCheck, RefreshCw, Save } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { getSiteSettings, triggerSiteRebuild, updateSiteSettings } from "@/api";
import { AdminHeroBannersTab } from "@/components/admin/AdminHeroBannersTab";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { DatabaseBackupCard } from "@/components/admin/DatabaseBackupCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { useFeatureFlag } from "@/providers/site-config.provider";
import { getErrorMessage } from "@/utils/getErrorMessage";

const TAB_OPTS = ["settings", "banners"] as const;

function AdminSettingsContent() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const { getEnumParam, setParams } = useUrlFilters();
  const heroBannersEnabled = useFeatureFlag("heroBanners");
  const giftOptionEnabled = useFeatureFlag("giftOption");
  const tab = getEnumParam<"settings" | "banners">("tab", TAB_OPTS, "settings");
  const activeTab = heroBannersEnabled ? tab : "settings";

  const { data: settingsRes } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSiteSettings,
  });

  const [form, setForm] = useState<SiteSettingFormValues>(() =>
    siteSettingToFormValues(),
  );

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
            className="w-full gap-2 sm:w-auto"
          >
            <RefreshCw className="size-4" />
            {t("admin.settings.rebuild")}
          </Button>
        }
      />

      <Tabs
        value={activeTab}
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
          {heroBannersEnabled && (
            <TabsTrigger
              value="banners"
              className="min-h-10 flex-1 sm:flex-none"
            >
              {t("admin.settings.tabBanners")}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="settings" className="space-y-5 pt-3">
          <Card className="rounded-card border-border bg-white">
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

                {giftOptionEnabled && (
                  <div className="space-y-4 rounded-xl border border-border bg-brand-green-tint/40 p-4">
                    <p className="text-sm font-bold text-foreground">
                      {t("admin.settings.giftTitle")}
                    </p>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={form.giftWrapEnabled}
                        onCheckedChange={(v) =>
                          setForm({ ...form, giftWrapEnabled: v })
                        }
                      />
                      <Label>{t("admin.settings.giftWrapEnabled")}</Label>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label>{t("admin.settings.giftWrapFee")}</Label>
                        <Input
                          type="number"
                          min={0}
                          value={form.giftWrapFee}
                          onChange={(e) =>
                            setForm({ ...form, giftWrapFee: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("admin.settings.giftWrapLabelBn")}</Label>
                        <Input
                          value={form.giftWrapLabelBn}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              giftWrapLabelBn: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("admin.settings.giftWrapLabelEn")}</Label>
                        <Input
                          value={form.giftWrapLabelEn}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              giftWrapLabelEn: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}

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

          <Card className="rounded-card border-border bg-white">
            <CardContent className="space-y-3 pt-5">
              <p className="text-xs font-medium text-muted-foreground">
                {t("admin.settings.dedicatedPagesNote")}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Button
                  asChild
                  variant="outline"
                  className="justify-start gap-2"
                >
                  <Link href="/admin/courier">
                    <PackageCheck className="size-4 text-primary" />
                    <span>{t("admin.nav.courier")}</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="justify-start gap-2"
                >
                  <Link href="/admin/alerts">
                    <Bell className="size-4 text-primary" />
                    <span>{t("admin.nav.alerts")}</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="justify-start gap-2"
                >
                  <Link href="/admin/pixel">
                    <Activity className="size-4 text-primary" />
                    <span>{t("admin.nav.pixel")}</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <DatabaseBackupCard />
        </TabsContent>

        <TabsContent value="banners">
          <AdminHeroBannersTab />
        </TabsContent>
      </Tabs>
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
