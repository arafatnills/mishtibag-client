"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Eye,
  History,
  KeyRound,
  LogOut,
  Palette,
  Power,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sliders,
  Sparkles,
  Store,
  Upload,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  type BrandUpdatePayload,
  changeSuperAdminPassword,
  getSuperAdminAuditLogs,
  getSuperAdminBrandState,
  getSuperAdminMetaLogs,
  getSuperAdminMetaStatus,
  regenerateSuperAdminRecoveryCodes,
  resetSuperAdminBrandDefaults,
  restoreSuperAdminBrandVersion,
  saveOrPublishSuperAdminBrand,
  sendSuperAdminMetaTest,
  setSuperAdminSiteMode,
  superAdminLogout,
  triggerSuperAdminRebuild,
  updateSuperAdminMetaSettings,
  uploadSuperAdminBrandAsset,
} from "@/api/superAdmin.api";
import {
  MetaTrackingCard,
  type MetaTrackingEndpoints,
} from "@/components/admin/MetaTrackingCard";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { SiteSuspendedNotice } from "@/components/shared/SiteStatusGate";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import {
  type BrandButtonStyle,
  type BrandHeaderStyle,
  type BrandRadius,
  buildCssVarsMap,
  contrastRatio,
  DEFAULT_SITE_CONFIG,
  DEFAULT_SITE_STATUS,
  deriveThemeClient,
  isValidHexColor,
  type SiteConfig,
} from "@/lib/siteConfig";
import {
  getSuperAdminSession,
  subscribeSuperAdminSession,
} from "@/lib/superAdminAuth";
import { useSiteConfig } from "@/providers/site-config.provider";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { SuperAdminLoginCard } from "./SuperAdminLoginCard";
import { FEATURE_META, SA_COPY } from "./saCopy";

const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
const CONSOLE_TABS = [
  "brand",
  "theme",
  "features",
  "pixel",
  "versions",
] as const;
type ConsoleTab = (typeof CONSOLE_TABS)[number];

const META_ENDPOINTS: MetaTrackingEndpoints = {
  queryScope: "super_admin",
  getStatus: getSuperAdminMetaStatus,
  getLogs: getSuperAdminMetaLogs,
  updateSettings: updateSuperAdminMetaSettings,
  sendTest: sendSuperAdminMetaTest,
};

function toEditableDraft(src: SiteConfig): BrandUpdatePayload {
  return {
    mode: "publish",
    note: "",
    shopName: src.shopName,
    shopNameEn: src.shopNameEn,
    tagline: src.tagline,
    taglineEn: src.taglineEn,
    logoUrl: src.logoUrl,
    logoAlt: src.logoAlt,
    logoAltEn: src.logoAltEn,
    faviconUrl: src.faviconUrl,
    ogImageUrl: src.ogImageUrl,
    phone: src.phone,
    whatsappNumber: src.whatsappNumber,
    email: src.email,
    address: src.address,
    addressEn: src.addressEn,
    facebookUrl: src.facebookUrl,
    instagramUrl: src.instagramUrl,
    youtubeUrl: src.youtubeUrl,
    tiktokUrl: src.tiktokUrl,
    theme: { ...src.theme },
    radius: src.radius,
    buttonStyle: src.buttonStyle,
    headerStyle: src.headerStyle,
    features: { ...src.features },
  };
}

function SuperAdminConsoleContent() {
  const qc = useQueryClient();
  const { t, pick, formatDate } = useTranslation();
  const { refreshConfig, refreshStatus, activatePreview } = useSiteConfig();
  const { getEnumParam, getNumParam, setParams } = useUrlFilters();
  const activeTab = getEnumParam<ConsoleTab>("tab", CONSOLE_TABS, "brand");
  const auditPage = getNumParam("auditPage", 1, 1, 1000);

  const [mounted, setMounted] = useState(false);
  const [hasActiveSession, setHasActiveSession] = useState(false);

  useEffect(() => {
    setMounted(true);
    const sync = () => {
      const sess = getSuperAdminSession();
      setHasActiveSession(Boolean(sess?.accessToken));
    };
    sync();
    return subscribeSuperAdminSession(sync);
  }, []);

  // Enforce inactivity auto-signout
  useEffect(() => {
    if (!hasActiveSession || typeof window === "undefined") return;
    let timerId = window.setTimeout(() => {
      void superAdminLogout();
      toast.info(
        pick("নিষ্ক্রিয়তার কারণে সাইন আউট হয়েছে", "Signed out due to inactivity"),
      );
    }, IDLE_TIMEOUT_MS);

    const resetIdle = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        void superAdminLogout();
        toast.info(
          pick("নিষ্ক্রিয়তার কারণে সাইন আউট হয়েছে", "Signed out due to inactivity"),
        );
      }, IDLE_TIMEOUT_MS);
    };

    const events = [
      "mousemove",
      "keydown",
      "click",
      "scroll",
      "touchstart",
    ] as const;
    for (const ev of events) {
      window.addEventListener(ev, resetIdle, { passive: true });
    }
    return () => {
      window.clearTimeout(timerId);
      for (const ev of events) {
        window.removeEventListener(ev, resetIdle);
      }
    };
  }, [hasActiveSession, pick]);

  const {
    data: stateRes,
    isLoading: isStateLoading,
    isError: isStateError,
  } = useQuery({
    queryKey: ["super-admin-brand"],
    queryFn: getSuperAdminBrandState,
    enabled: hasActiveSession,
    retry: false,
  });

  useEffect(() => {
    if (isStateError && hasActiveSession) {
      setHasActiveSession(Boolean(getSuperAdminSession()?.accessToken));
    }
  }, [isStateError, hasActiveSession]);

  const { data: auditRes } = useQuery({
    queryKey: ["super-admin-audit", auditPage],
    queryFn: () => getSuperAdminAuditLogs(auditPage, 15),
    enabled: hasActiveSession,
  });

  const [form, setForm] = useState<BrandUpdatePayload>(() =>
    toEditableDraft(DEFAULT_SITE_CONFIG),
  );
  const [siteModeDraft, setSiteModeDraft] = useState({
    title: DEFAULT_SITE_STATUS.title,
    titleEn: DEFAULT_SITE_STATUS.titleEn,
    message: DEFAULT_SITE_STATUS.message,
    messageEn: DEFAULT_SITE_STATUS.messageEn,
    internalReason: "",
  });
  const [initialized, setInitialized] = useState(false);

  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [siteOffConfirmOpen, setSiteOffConfirmOpen] = useState(false);
  const [suspendConfirmInput, setSuspendConfirmInput] = useState("");
  const [restoreVersionId, setRestoreVersionId] = useState<string | null>(null);
  const [uploadingKind, setUploadingKind] = useState<string | null>(null);

  // Security states
  const [regenTotpCode, setRegenTotpCode] = useState("");
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState<string[]>([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    if (stateRes?.data && !initialized) {
      const base = stateRes.data.draft ?? stateRes.data.published;
      setForm(
        toEditableDraft({
          ...DEFAULT_SITE_CONFIG,
          ...stateRes.data.published,
          ...base,
          theme: {
            ...DEFAULT_SITE_CONFIG.theme,
            ...(base.theme || {}),
          },
          features: {
            ...DEFAULT_SITE_CONFIG.features,
            ...(base.features || {}),
          },
        }),
      );
      if (stateRes.data.siteMode) {
        setSiteModeDraft({
          title: stateRes.data.siteMode.title,
          titleEn: stateRes.data.siteMode.titleEn,
          message: stateRes.data.siteMode.message,
          messageEn: stateRes.data.siteMode.messageEn,
          internalReason: stateRes.data.siteMode.internalReason || "",
        });
      }
      setInitialized(true);
    }
  }, [stateRes, initialized]);

  const contrastEvaluation = useMemo(() => {
    const tTheme = form.theme;
    const derived = deriveThemeClient(tTheme);
    const pairs = [
      {
        id: "primary-btn",
        label: "White on Primary",
        fg: "#FFFFFF",
        bg: tTheme.primary,
      },
      {
        id: "hover-btn",
        label: "White on Primary Hover",
        fg: "#FFFFFF",
        bg: derived.primaryHover,
      },
      {
        id: "text-bg",
        label: "Text on Background",
        fg: tTheme.textColor,
        bg: tTheme.background,
      },
      {
        id: "text-surf",
        label: "Text on Card Surface",
        fg: tTheme.textColor,
        bg: tTheme.surface,
      },
      {
        id: "muted-bg",
        label: "Muted on Background",
        fg: tTheme.mutedText,
        bg: tTheme.background,
      },
      {
        id: "muted-surf",
        label: "Muted on Surface",
        fg: tTheme.mutedText,
        bg: tTheme.surface,
      },
      {
        id: "danger-btn",
        label: "Danger on White",
        fg: tTheme.danger,
        bg: "#FFFFFF",
      },
    ];
    const checks = pairs.map((p) => {
      const hexOk = isValidHexColor(p.fg) && isValidHexColor(p.bg);
      const ratio = hexOk ? contrastRatio(p.fg, p.bg) : 1;
      return { ...p, ratio, passed: hexOk && ratio >= 4.5 };
    });
    return { valid: checks.every((c) => c.passed), checks };
  }, [form.theme]);

  const previewConfig: SiteConfig = useMemo(() => {
    const derived = deriveThemeClient(form.theme);
    return {
      ...DEFAULT_SITE_CONFIG,
      ...form,
      theme: { ...form.theme, primaryHover: derived.primaryHover },
      derivedTheme: derived,
      version: stateRes?.data?.published.version ?? 1,
      siteEnabled: stateRes?.data?.published.siteEnabled ?? true,
    };
  }, [form, stateRes]);

  const previewCssVars = useMemo(
    () => buildCssVarsMap(previewConfig) as React.CSSProperties,
    [previewConfig],
  );

  const { mutate: saveBrand, isPending: isSaving } = useMutation({
    mutationFn: (mode: "draft" | "publish") =>
      saveOrPublishSuperAdminBrand({ ...form, mode }),
    onSuccess: async (res, mode) => {
      toast.success(
        mode === "draft"
          ? pick("ড্রাফট সংরক্ষিত হয়েছে", "Draft saved")
          : pick("ব্র্যান্ড ও থিম পাবলিশ হয়েছে!", "Brand & theme published!"),
      );
      setPublishConfirmOpen(false);
      if (res?.data?.published) {
        const nextSrc = res.data.draft ?? res.data.published;
        setForm(toEditableDraft({ ...res.data.published, ...nextSrc }));
      }
      qc.invalidateQueries({ queryKey: ["super-admin-brand"] });
      qc.invalidateQueries({ queryKey: ["super-admin-audit"] });
      await Promise.all([refreshConfig(), refreshStatus()]);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: doResetDefaults, isPending: isResetting } = useMutation({
    mutationFn: resetSuperAdminBrandDefaults,
    onSuccess: async (res) => {
      setResetConfirmOpen(false);
      toast.success(pick("ডিফল্ট পুনরুদ্ধার হয়েছে", "Reset to defaults completed"));
      if (res?.data?.published) {
        setForm(toEditableDraft(res.data.published));
      }
      qc.invalidateQueries({ queryKey: ["super-admin-brand"] });
      qc.invalidateQueries({ queryKey: ["super-admin-audit"] });
      await Promise.all([refreshConfig(), refreshStatus()]);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: doRestoreVersion, isPending: isRestoring } = useMutation({
    mutationFn: (id: string) => restoreSuperAdminBrandVersion(id),
    onSuccess: async (res) => {
      setRestoreVersionId(null);
      toast.success(pick("ভার্সন পুনরুদ্ধার ও পাবলিশ হয়েছে", "Version restored"));
      if (res?.data?.published) {
        setForm(toEditableDraft(res.data.published));
      }
      qc.invalidateQueries({ queryKey: ["super-admin-brand"] });
      qc.invalidateQueries({ queryKey: ["super-admin-audit"] });
      await Promise.all([refreshConfig(), refreshStatus()]);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: doSetSiteMode, isPending: isTogglingSite } = useMutation({
    mutationFn: (payload: {
      mode: "LIVE" | "SUSPENDED";
      confirmText?: string;
    }) =>
      setSuperAdminSiteMode({
        ...payload,
        title: siteModeDraft.title,
        titleEn: siteModeDraft.titleEn,
        message: siteModeDraft.message,
        messageEn: siteModeDraft.messageEn,
        internalReason: siteModeDraft.internalReason,
      }),
    onSuccess: async (res) => {
      setSiteOffConfirmOpen(false);
      setSuspendConfirmInput("");
      toast.success(
        res.data?.mode === "LIVE"
          ? pick("সাইট LIVE করা হয়েছে", "Site mode set to LIVE")
          : pick("সাইট SUSPENDED করা হয়েছে", "Site mode set to SUSPENDED"),
      );
      qc.invalidateQueries({ queryKey: ["super-admin-brand"] });
      qc.invalidateQueries({ queryKey: ["super-admin-audit"] });
      await Promise.all([refreshConfig(), refreshStatus()]);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: doRebuild, isPending: isRebuilding } = useMutation({
    mutationFn: triggerSuperAdminRebuild,
    onSuccess: () => {
      toast.success(pick("রিবিল্ড শুরু হয়েছে", "Site rebuild triggered"));
      qc.invalidateQueries({ queryKey: ["super-admin-audit"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: doRegenRecovery, isPending: isRegenerating } = useMutation({
    mutationFn: () => regenerateSuperAdminRecoveryCodes(regenTotpCode.trim()),
    onSuccess: (res) => {
      setRegenTotpCode("");
      setFreshRecoveryCodes(res.data?.recoveryCodes || []);
      toast.success(
        pick("নতুন রিকভারি কোড তৈরি হয়েছে", "Recovery codes regenerated"),
      );
      qc.invalidateQueries({ queryKey: ["super-admin-audit"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: doChangePassword, isPending: isChangingPw } = useMutation({
    mutationFn: () =>
      changeSuperAdminPassword({ currentPassword, newPassword }),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      toast.success(pick("পাসওয়ার্ড পরিবর্তন হয়েছে", "Password changed"));
      qc.invalidateQueries({ queryKey: ["super-admin-audit"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleAssetUpload = async (
    kind: "logo" | "favicon" | "ogImage",
    file: File | undefined,
  ) => {
    if (!file) return;
    if (
      file.type === "image/svg+xml" ||
      file.name.toLowerCase().endsWith(".svg")
    ) {
      toast.error("SVG files are rejected. Upload PNG, JPG, or WebP only.");
      return;
    }
    try {
      setUploadingKind(kind);
      const resp = await uploadSuperAdminBrandAsset(kind, file);
      if (resp.data?.url) {
        setForm((prev) => ({
          ...prev,
          ...(kind === "logo" ? { logoUrl: resp.data.url } : {}),
          ...(kind === "favicon" ? { faviconUrl: resp.data.url } : {}),
          ...(kind === "ogImage" ? { ogImageUrl: resp.data.url } : {}),
        }));
        toast.success(`Uploaded (${resp.data.width}x${resp.data.height}px)`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingKind(null);
    }
  };

  if (!mounted) {
    return (
      <div className="container-page py-16">
        <Skeleton className="mx-auto h-64 max-w-3xl rounded-card" />
      </div>
    );
  }

  if (!hasActiveSession) {
    return (
      <SuperAdminLoginCard
        onAuthenticated={() => {
          setInitialized(false);
          setHasActiveSession(Boolean(getSuperAdminSession()?.accessToken));
          void qc.invalidateQueries({ queryKey: ["super-admin-brand"] });
        }}
      />
    );
  }

  const published = stateRes?.data?.published ?? DEFAULT_SITE_CONFIG;
  const currentSiteMode =
    stateRes?.data?.siteMode?.mode ??
    (published.siteEnabled ? "LIVE" : "SUSPENDED");
  const versions = stateRes?.data?.versions ?? [];
  const auditLogs = auditRes?.data ?? [];
  const auditMeta = auditRes?.meta;

  const updateThemeField = (key: keyof typeof form.theme, value: string) => {
    setForm((prev) => ({
      ...prev,
      theme: { ...prev.theme, [key]: value },
    }));
  };

  return (
    <div className="min-h-screen bg-muted/40 pb-24">
      <header className="sticky top-0 z-30 border-b border-border bg-white">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles
                className="size-5 shrink-0 text-primary"
                strokeWidth={1.75}
              />
              <h1 className="truncate text-base font-bold text-foreground sm:text-lg">
                {pick(SA_COPY.title.bn, SA_COPY.title.en)}
              </h1>
              <Badge variant="plain" className="bg-brand-mint text-primary">
                v{published.version}
              </Badge>
              <Badge
                variant="plain"
                className={
                  currentSiteMode === "LIVE"
                    ? "bg-brand-mint text-primary"
                    : "bg-brand-red-tint text-destructive"
                }
              >
                {currentSiteMode}
              </Badge>
            </div>
            <p className="hidden text-xs text-muted-foreground sm:block">
              {pick(SA_COPY.subtitle.bn, SA_COPY.subtitle.en)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle compactMobile />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                await superAdminLogout();
                setHasActiveSession(false);
                setInitialized(false);
              }}
              className="gap-1.5"
            >
              <LogOut className="size-4" strokeWidth={1.75} />
              {t("common.logout")}
            </Button>
          </div>
        </div>
      </header>

      <main className="container-page max-w-6xl space-y-5 py-6">
        {isStateLoading ? (
          <Skeleton className="h-96 w-full rounded-card" />
        ) : (
          <Tabs
            value={activeTab}
            onValueChange={(nextTab) =>
              setParams({ tab: nextTab }, { resetPage: false })
            }
            className="space-y-4"
          >
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl border border-border bg-white p-1.5">
              <TabsTrigger value="brand" className="gap-1.5">
                <Store className="size-4" strokeWidth={1.75} />
                {pick(SA_COPY.tabs.brand.bn, SA_COPY.tabs.brand.en)}
              </TabsTrigger>
              <TabsTrigger value="theme" className="gap-1.5">
                <Palette className="size-4" strokeWidth={1.75} />
                {pick(SA_COPY.tabs.theme.bn, SA_COPY.tabs.theme.en)}
              </TabsTrigger>
              <TabsTrigger value="features" className="gap-1.5">
                <Sliders className="size-4" strokeWidth={1.75} />
                {pick(SA_COPY.tabs.features.bn, SA_COPY.tabs.features.en)}
              </TabsTrigger>
              <TabsTrigger value="pixel" className="gap-1.5">
                <Activity className="size-4" strokeWidth={1.75} />
                {pick(SA_COPY.tabs.pixel.bn, SA_COPY.tabs.pixel.en)}
              </TabsTrigger>
              <TabsTrigger value="versions" className="gap-1.5">
                <History className="size-4" strokeWidth={1.75} />
                {pick(SA_COPY.tabs.versions.bn, SA_COPY.tabs.versions.en)}
              </TabsTrigger>
            </TabsList>

            {/* 1. BRAND TAB */}
            <TabsContent value="brand" className="space-y-5">
              <Card className="rounded-card border-border bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-bold">
                    {pick("দোকানের পরিচয় ও যোগাযোগ", "Store Identity & Contact")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Shop Name (Bangla) *</Label>
                    <Input
                      value={form.shopName}
                      onChange={(e) =>
                        setForm({ ...form, shopName: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Shop Name (English) *</Label>
                    <Input
                      value={form.shopNameEn}
                      onChange={(e) =>
                        setForm({ ...form, shopNameEn: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tagline (Bangla)</Label>
                    <Input
                      value={form.tagline}
                      onChange={(e) =>
                        setForm({ ...form, tagline: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tagline (English)</Label>
                    <Input
                      value={form.taglineEn}
                      onChange={(e) =>
                        setForm({ ...form, taglineEn: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Hotline Phone *</Label>
                    <Input
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>WhatsApp Number (8801...) *</Label>
                    <Input
                      value={form.whatsappNumber}
                      onChange={(e) =>
                        setForm({ ...form, whatsappNumber: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email *</Label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Facebook URL</Label>
                    <Input
                      value={form.facebookUrl}
                      onChange={(e) =>
                        setForm({ ...form, facebookUrl: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Address (Bangla)</Label>
                    <Input
                      value={form.address}
                      onChange={(e) =>
                        setForm({ ...form, address: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Address (English)</Label>
                    <Input
                      value={form.addressEn}
                      onChange={(e) =>
                        setForm({ ...form, addressEn: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Instagram URL</Label>
                    <Input
                      value={form.instagramUrl}
                      onChange={(e) =>
                        setForm({ ...form, instagramUrl: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>YouTube URL</Label>
                    <Input
                      value={form.youtubeUrl}
                      onChange={(e) =>
                        setForm({ ...form, youtubeUrl: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>TikTok URL</Label>
                    <Input
                      value={form.tiktokUrl}
                      onChange={(e) =>
                        setForm({ ...form, tiktokUrl: e.target.value })
                      }
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-card border-border bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-bold">
                    {pick(
                      "লোগো, ফ্যাভিকন ও OG ছবি (PNG/JPG/WebP)",
                      "Brand Assets (PNG/JPG/WebP only — SVG blocked)",
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {(
                      [
                        {
                          kind: "logo",
                          label: "Logo (max 1600x1600, 2MB)",
                          url: form.logoUrl,
                        },
                        {
                          kind: "favicon",
                          label: "Favicon (max 512x512, 512KB)",
                          url: form.faviconUrl,
                        },
                        {
                          kind: "ogImage",
                          label: "Open Graph (max 2400x1600, 3MB)",
                          url: form.ogImageUrl,
                        },
                      ] as const
                    ).map((asset) => (
                      <div
                        key={asset.kind}
                        className="space-y-2 rounded-xl border border-border p-3"
                      >
                        <Label className="text-xs font-semibold">
                          {asset.label}
                        </Label>
                        <div className="flex h-20 items-center justify-center rounded-lg border border-border bg-muted/40 p-2">
                          <Image
                            src={asset.url || "/logo.png"}
                            alt={asset.kind}
                            width={120}
                            height={64}
                            unoptimized
                            className="max-h-16 max-w-full object-contain"
                          />
                        </div>
                        <Input
                          value={asset.url}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              ...(asset.kind === "logo"
                                ? { logoUrl: e.target.value }
                                : {}),
                              ...(asset.kind === "favicon"
                                ? { faviconUrl: e.target.value }
                                : {}),
                              ...(asset.kind === "ogImage"
                                ? { ogImageUrl: e.target.value }
                                : {}),
                            }))
                          }
                          placeholder="/logo.png"
                        />
                        <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium hover:bg-muted/50">
                          <Upload className="size-3.5" strokeWidth={1.75} />
                          <span>
                            {uploadingKind === asset.kind
                              ? "Uploading..."
                              : "Upload Image"}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={Boolean(uploadingKind)}
                            onChange={(e) => {
                              handleAssetUpload(
                                asset.kind,
                                e.target.files?.[0],
                              );
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Logo Alt Text (Bangla) *</Label>
                      <Input
                        value={form.logoAlt}
                        onChange={(e) =>
                          setForm({ ...form, logoAlt: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Logo Alt Text (English) *</Label>
                      <Input
                        value={form.logoAltEn}
                        onChange={(e) =>
                          setForm({ ...form, logoAltEn: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 2. THEME TAB */}
            <TabsContent value="theme" className="space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <Card className="rounded-card border-border bg-white lg:col-span-7">
                  <CardHeader>
                    <CardTitle className="text-base font-bold">
                      {pick("রঙ ও কনট্রাস্ট প্যালেট", "Colors & Shape Tokens")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {(
                        [
                          ["primary", "Primary Color"],
                          ["primaryHover", "Primary Hover (auto if clear)"],
                          ["accent", "Accent (Offer / Badge)"],
                          ["background", "Page Background"],
                          ["surface", "Card Tint / Surface"],
                          ["border", "Border Hairline"],
                          ["textColor", "Primary Text"],
                          ["mutedText", "Muted Text"],
                          ["danger", "Danger / Sale Tag"],
                          ["success", "Success State"],
                        ] as const
                      ).map(([field, label]) => {
                        const val = form.theme[field] || "";
                        const fallbackHex =
                          DEFAULT_SITE_CONFIG.theme[field] || "#0A7D35";
                        const pickerVal = isValidHexColor(val)
                          ? val
                          : fallbackHex;
                        return (
                          <div key={field} className="space-y-1">
                            <Label className="text-xs">{label}</Label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                aria-label={label}
                                value={pickerVal}
                                onChange={(e) =>
                                  updateThemeField(
                                    field,
                                    e.target.value.toUpperCase(),
                                  )
                                }
                                className="h-11 w-12 shrink-0 cursor-pointer rounded-lg border border-border bg-white p-1"
                              />
                              <Input
                                value={val}
                                onChange={(e) =>
                                  updateThemeField(field, e.target.value)
                                }
                                placeholder={fallbackHex}
                                className="font-mono text-xs uppercase"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Corner Radius</Label>
                        <div className="grid grid-cols-4 gap-1">
                          {(["sm", "md", "lg", "xl"] as BrandRadius[]).map(
                            (r) => (
                              <Button
                                key={r}
                                type="button"
                                size="sm"
                                variant={
                                  form.radius === r ? "default" : "outline"
                                }
                                onClick={() => setForm({ ...form, radius: r })}
                                className="uppercase"
                              >
                                {r}
                              </Button>
                            ),
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs">Button Style</Label>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            ["solid", "outline", "soft"] as BrandButtonStyle[]
                          ).map((s) => (
                            <Button
                              key={s}
                              type="button"
                              size="sm"
                              variant={
                                form.buttonStyle === s ? "default" : "outline"
                              }
                              onClick={() =>
                                setForm({ ...form, buttonStyle: s })
                              }
                              className="capitalize"
                            >
                              {s}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs">Header Style</Label>
                        <div className="grid grid-cols-2 gap-1">
                          {(["white", "tinted"] as BrandHeaderStyle[]).map(
                            (h) => (
                              <Button
                                key={h}
                                type="button"
                                size="sm"
                                variant={
                                  form.headerStyle === h ? "default" : "outline"
                                }
                                onClick={() =>
                                  setForm({ ...form, headerStyle: h })
                                }
                                className="capitalize"
                              >
                                {h}
                              </Button>
                            ),
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3.5">
                      <p className="text-xs font-bold text-foreground">
                        {pick(
                          SA_COPY.contrastTitle.bn,
                          SA_COPY.contrastTitle.en,
                        )}
                      </p>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {contrastEvaluation.checks.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
                          >
                            <span className="truncate pr-2 text-muted-foreground">
                              {c.label}
                            </span>
                            <span
                              className={
                                c.passed
                                  ? "inline-flex items-center gap-1 font-bold text-primary"
                                  : "inline-flex items-center gap-1 font-bold text-destructive"
                              }
                            >
                              {c.passed ? (
                                <CheckCircle2 className="size-3.5 shrink-0" />
                              ) : (
                                <AlertTriangle className="size-3.5 shrink-0" />
                              )}
                              {c.ratio.toFixed(1)}:1
                            </span>
                          </div>
                        ))}
                      </div>
                      {!contrastEvaluation.valid && (
                        <p className="text-xs font-medium text-destructive">
                          {pick(
                            SA_COPY.contrastFailed.bn,
                            SA_COPY.contrastFailed.en,
                          )}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-card border-border bg-white lg:col-span-5">
                  <CardHeader>
                    <CardTitle className="text-base font-bold">
                      {pick(
                        SA_COPY.livePreviewTitle.bn,
                        SA_COPY.livePreviewTitle.en,
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div
                      style={previewCssVars}
                      data-button-style={form.buttonStyle}
                      data-header-style={form.headerStyle}
                      className="overflow-hidden rounded-card border border-(--border) bg-(--background) text-(--foreground)"
                    >
                      <div className="flex items-center justify-between border-b border-(--border) bg-[var(--background)] px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <Image
                            src={form.logoUrl || "/logo.png"}
                            alt="preview logo"
                            width={28}
                            height={28}
                            unoptimized
                            className="size-7 rounded-full border border-(--border) bg-white object-contain"
                          />
                          <span className="text-sm font-bold text-(--primary)">
                            {pick(form.shopName, form.shopNameEn)}
                          </span>
                        </div>
                        <span className="rounded-full bg-(--secondary) px-2 py-0.5 text-[11px] font-semibold text-(--primary)">
                          Shop
                        </span>
                      </div>

                      <div className="space-y-3 p-3.5">
                        <div className="rounded-xl border border-(--border) border-l-4 border-l-(--primary) bg-(--muted) px-3 py-2 text-xs">
                          <span className="mr-1.5 rounded-full bg-(--brand-honey-tint) px-2 py-0.5 font-semibold text-(--foreground)">
                            অফার
                          </span>
                          <span>{pick(form.tagline, form.taglineEn)}</span>
                        </div>

                        <div className="space-y-2 rounded-xl border border-(--border) bg-(--card) p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold">রাজশাহী আম</span>
                            <span className="rounded-full bg-(--brand-red-tint) px-2 py-0.5 text-[11px] font-bold text-(--destructive)">
                              -১০%
                            </span>
                          </div>
                          <p className="text-xs text-(--muted-foreground)">
                            ১ কেজি · স্টকে আছে
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button
                              type="button"
                              size="sm"
                              style={{ borderRadius: "var(--radius)" }}
                              className="bg-(--primary) text-white"
                            >
                              অর্ডার করুন
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              style={{
                                borderRadius: "var(--radius)",
                                borderColor: "var(--primary)",
                                color: "var(--primary)",
                              }}
                            >
                              বিস্তারিত
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-(--border) bg-(--muted) px-3 py-2 text-[11px] text-(--muted-foreground)">
                        © {new Date().getFullYear()}{" "}
                        {pick(form.shopName, form.shopNameEn)} · {form.phone}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* 3. FEATURES & SITE MODE TAB */}
            <TabsContent value="features" className="space-y-5">
              <Card className="rounded-card border-border bg-white">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <Power className="size-4 text-primary" strokeWidth={1.75} />
                    {pick(
                      SA_COPY.siteStatusTitle.bn,
                      SA_COPY.siteStatusTitle.en,
                    )}
                  </CardTitle>
                  <Badge
                    variant="plain"
                    className={
                      currentSiteMode === "LIVE"
                        ? "bg-brand-mint text-primary"
                        : "bg-brand-red-tint text-destructive"
                    }
                  >
                    {currentSiteMode}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {pick(SA_COPY.siteStatusDesc.bn, SA_COPY.siteStatusDesc.en)}
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>
                        {pick("বন্ধ শিরোনাম (বাংলা)", "Notice Title (Bangla)")}
                      </Label>
                      <Input
                        value={siteModeDraft.title}
                        onChange={(e) =>
                          setSiteModeDraft({
                            ...siteModeDraft,
                            title: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>
                        {pick("বন্ধ শিরোনাম (ইংরেজি)", "Notice Title (English)")}
                      </Label>
                      <Input
                        value={siteModeDraft.titleEn}
                        onChange={(e) =>
                          setSiteModeDraft({
                            ...siteModeDraft,
                            titleEn: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>
                        {pick("বন্ধ বার্তা (বাংলা)", "Notice Message (Bangla)")}
                      </Label>
                      <Textarea
                        rows={3}
                        value={siteModeDraft.message}
                        onChange={(e) =>
                          setSiteModeDraft({
                            ...siteModeDraft,
                            message: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>
                        {pick("বন্ধ বার্তা (ইংরেজি)", "Notice Message (English)")}
                      </Label>
                      <Textarea
                        rows={3}
                        value={siteModeDraft.messageEn}
                        onChange={(e) =>
                          setSiteModeDraft({
                            ...siteModeDraft,
                            messageEn: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>
                      {pick(
                        "অভ্যন্তরীণ কারণ (শুধুমাত্র অ্যাডমিন/অডিট লগে থাকবে — গ্রাহকদের দেখানো হবে না)",
                        "Internal Reason (Audit log only — never shown to visitors)",
                      )}
                    </Label>
                    <Input
                      value={siteModeDraft.internalReason}
                      onChange={(e) =>
                        setSiteModeDraft({
                          ...siteModeDraft,
                          internalReason: e.target.value,
                        })
                      }
                      placeholder={pick(
                        "যেমন: মৌসুম শেষ / স্টক আপডেট",
                        "e.g. Scheduled inventory upgrade",
                      )}
                    />
                  </div>

                  {/* Exact Visitor Notice Live Preview */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold">
                      {pick(
                        "গ্রাহকরা যা দেখবেন (সরাসরি প্রিভিউ)",
                        "Visitor Notice Preview (Exact)",
                      )}
                    </Label>
                    <div className="overflow-hidden rounded-card border border-border">
                      <div className="max-h-96 overflow-y-auto">
                        <SiteSuspendedNotice
                          title={siteModeDraft.title}
                          titleEn={siteModeDraft.titleEn}
                          message={siteModeDraft.message}
                          messageEn={siteModeDraft.messageEn}
                          shopName={form.shopName}
                          shopNameEn={form.shopNameEn}
                          phone={form.phone}
                          whatsappNumber={form.whatsappNumber}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    {currentSiteMode === "LIVE" ? (
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={isTogglingSite}
                        onClick={() => {
                          setSuspendConfirmInput("");
                          setSiteOffConfirmOpen(true);
                        }}
                      >
                        {pick("সাইট SUSPENDED করুন", "Suspend Storefront")}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled={isTogglingSite}
                        onClick={() => doSetSiteMode({ mode: "LIVE" })}
                      >
                        {pick("সাইট LIVE করুন", "Switch Site LIVE")}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-card border-border bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-bold">
                    {pick(
                      "ফিচার ফ্ল্যাগস (ক্লায়েন্ট + সার্ভার)",
                      "Feature Toggles (UI + Server Enforced)",
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {FEATURE_META.map((feat) => (
                    <div
                      key={feat.key}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-brand-green-tint/40 p-3.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Label
                            htmlFor={`feat-${feat.key}`}
                            className="cursor-pointer text-sm font-bold"
                          >
                            {pick(feat.titleBn, feat.titleEn)}
                          </Label>
                          {feat.warn && (
                            <AlertTriangle className="size-3.5 text-brand-honey" />
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {pick(feat.descBn, feat.descEn)}
                        </p>
                      </div>
                      <Switch
                        id={`feat-${feat.key}`}
                        checked={form.features[feat.key]}
                        onCheckedChange={(checked) =>
                          setForm((prev) => ({
                            ...prev,
                            features: { ...prev.features, [feat.key]: checked },
                          }))
                        }
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            {/* 4. FACEBOOK PIXEL & CAPI TAB */}
            <TabsContent value="pixel" className="space-y-5">
              <MetaTrackingCard endpoints={META_ENDPOINTS} />
            </TabsContent>

            {/* 5. VERSIONS, REBUILD & SECURITY TAB */}
            <TabsContent value="versions" className="space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <Card className="rounded-card border-border bg-white">
                  <CardHeader>
                    <CardTitle className="text-base font-bold">
                      {pick(SA_COPY.rebuildSite.bn, SA_COPY.rebuildSite.en)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {pick(SA_COPY.rebuildNote.bn, SA_COPY.rebuildNote.en)}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={
                          isRebuilding || !stateRes?.data?.rebuildHookConfigured
                        }
                        onClick={() => doRebuild()}
                        className="gap-1.5"
                      >
                        <RefreshCw className="size-4" strokeWidth={1.75} />
                        {pick(SA_COPY.rebuildSite.bn, SA_COPY.rebuildSite.en)}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => setResetConfirmOpen(true)}
                        className="gap-1.5"
                      >
                        <RotateCcw className="size-4" strokeWidth={1.75} />
                        {pick(
                          SA_COPY.resetDefaults.bn,
                          SA_COPY.resetDefaults.en,
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Security: 2FA Status + Regenerate Recovery Codes + Password */}
                <Card className="rounded-card border-border bg-white">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between text-base font-bold">
                      <span className="flex items-center gap-2">
                        <ShieldCheck
                          className="size-4 text-primary"
                          strokeWidth={1.75}
                        />
                        {pick("নিরাপত্তা ও রিকভারি কোড", "2FA & Recovery Security")}
                      </span>
                      <Badge
                        variant="plain"
                        className="bg-brand-mint text-primary"
                      >
                        {pick("২FA সক্রিয়", "2FA Active")}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
                      <Label className="text-xs font-semibold">
                        {pick(
                          "নতুন রিকভারি কোড তৈরি করুন (পুরনো কোড বাতিল হবে)",
                          "Regenerate Single-Use Recovery Codes",
                        )}
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-digit TOTP code"
                          value={regenTotpCode}
                          onChange={(e) => setRegenTotpCode(e.target.value)}
                          className="font-mono"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={
                            isRegenerating || regenTotpCode.trim().length !== 6
                          }
                          onClick={() => doRegenRecovery()}
                          className="gap-1.5"
                        >
                          <KeyRound className="size-4" strokeWidth={1.75} />
                          {pick("তৈরি করুন", "Regenerate")}
                        </Button>
                      </div>
                      {freshRecoveryCodes.length > 0 && (
                        <div className="space-y-2 pt-2">
                          <div className="grid grid-cols-2 gap-1.5 font-mono text-xs font-bold">
                            {freshRecoveryCodes.map((c) => (
                              <div
                                key={c}
                                className="rounded border border-border bg-white px-2 py-1 text-center"
                              >
                                {c}
                              </div>
                            ))}
                          </div>
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              void navigator.clipboard?.writeText(
                                freshRecoveryCodes.join("\n"),
                              );
                              toast.success("Copied");
                            }}
                            className="gap-1"
                          >
                            <Copy className="size-3.5" />
                            {pick("সব কপি করুন", "Copy All")}
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 border-t border-border pt-3">
                      <Label className="text-xs font-semibold">
                        {pick(
                          "পাসওয়ার্ড পরিবর্তন (ন্যূনতম ১২ অক্ষর)",
                          "Change Password (min 12 chars)",
                        )}
                      </Label>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Input
                          type="password"
                          placeholder={pick("বর্তমান পাসওয়ার্ড", "Current password")}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                        />
                        <Input
                          type="password"
                          placeholder={pick(
                            "নতুন শক্তিশালী পাসওয়ার্ড",
                            "New strong password",
                          )}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                        />
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={
                          isChangingPw ||
                          !currentPassword ||
                          newPassword.length < 12
                        }
                        onClick={() => doChangePassword()}
                      >
                        {pick("পাসওয়ার্ড আপডেট করুন", "Update Password")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Version History */}
              <Card className="rounded-card border-border bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-bold">
                    {pick(
                      "সংরক্ষিত ভার্সন ইতিহাস (সর্বশেষ ২০টি)",
                      "Saved Version History (Last 20)",
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {versions.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {pick("কোনো সংরক্ষিত ভার্সন নেই।", "No saved versions yet.")}
                    </p>
                  ) : (
                    versions.map((ver) => (
                      <div
                        key={ver.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2.5 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="plain"
                              className="bg-brand-mint text-primary"
                            >
                              v{ver.version}
                            </Badge>
                            <span className="font-semibold">{ver.action}</span>
                            <span className="text-muted-foreground">
                              {formatDate(ver.createdAt, true)}
                            </span>
                          </div>
                          {ver.createdByEmail && (
                            <p className="text-muted-foreground">
                              {ver.createdByEmail}{" "}
                              {ver.note ? `· ${ver.note}` : ""}
                            </p>
                          )}
                        </div>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => setRestoreVersionId(ver.id)}
                        >
                          {pick("পুনরুদ্ধার", "Restore")}
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Audit Logs with Numbered URL Pagination */}
              <Card className="rounded-card border-border bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-bold">
                    {pick(
                      "নিরাপত্তা ও পরিবর্তন অডিট লগ",
                      "Security & Action Audit Log",
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-primary">
                          {log.action}
                        </span>{" "}
                        · {log.resource}
                        <p className="truncate text-muted-foreground">
                          {log.actorEmail || log.actorRole} ·{" "}
                          {formatDate(log.createdAt, true)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {auditMeta && auditMeta.totalPages > 1 && (
                    <PaginationNav
                      page={auditPage}
                      totalPages={auditMeta.totalPages}
                      pageParamKey="auditPage"
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* Fixed Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 backdrop-blur">
        <div className="container-page flex max-w-6xl flex-wrap items-center justify-between gap-2 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                activatePreview(previewConfig);
                toast.success(
                  pick(
                    "আপনার ব্রাউজারে প্রিভিউ মোড চালু হয়েছে",
                    "Device preview activated in this browser",
                  ),
                );
              }}
              className="gap-1.5"
            >
              <Eye className="size-4" strokeWidth={1.75} />
              {pick(SA_COPY.previewDevice.bn, SA_COPY.previewDevice.en)}
            </Button>
            <Button asChild type="button" size="sm" variant="ghost">
              <Link href="/">{pick("স্টোর দেখুন", "View Store")}</Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSaving || !contrastEvaluation.valid}
              onClick={() => saveBrand("draft")}
              className="gap-1.5"
            >
              <Save className="size-4" strokeWidth={1.75} />
              {pick(SA_COPY.saveDraft.bn, SA_COPY.saveDraft.en)}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSaving || !contrastEvaluation.valid}
              onClick={() => setPublishConfirmOpen(true)}
              className="gap-1.5"
            >
              <CheckCircle2 className="size-4" strokeWidth={1.75} />
              {pick(SA_COPY.publish.bn, SA_COPY.publish.en)}
            </Button>
          </div>
        </div>
      </div>

      {/* Confirm Publish */}
      <AlertDialog
        open={publishConfirmOpen}
        onOpenChange={setPublishConfirmOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pick(
                "লাইভ ব্র্যান্ড ও ফিচার পাবলিশ করবেন?",
                "Publish Brand & Features?",
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pick(
                "পাবলিশ করলে সব ভিজিটরের জন্য নতুন ব্র্যান্ড, রঙ ও ফিচার ফ্ল্যাগ সক্রিয় হবে।",
                "Publishing updates the live brand identity, theme tokens, and feature flags for all visitors.",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSaving}
              onClick={(e) => {
                e.preventDefault();
                saveBrand("publish");
              }}
            >
              {pick(SA_COPY.publish.bn, SA_COPY.publish.en)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Reset Defaults */}
      <AlertDialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pick(SA_COPY.resetDefaults.bn, SA_COPY.resetDefaults.en)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pick(
                "এটি ব্র্যান্ড নাম, রঙ, বাটন স্টাইল ও ফিচার ফ্ল্যাগস মূল Mishtibag ডিফল্টে ফিরিয়ে আনবে।",
                "This restores the original Mishtibag default theme, brand text, and feature flags.",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isResetting}
              onClick={(e) => {
                e.preventDefault();
                doResetDefaults();
              }}
            >
              {pick(SA_COPY.resetDefaults.bn, SA_COPY.resetDefaults.en)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Restore Version */}
      <AlertDialog
        open={Boolean(restoreVersionId)}
        onOpenChange={(o) => !o && setRestoreVersionId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pick("সংরক্ষিত ভার্সন পুনরুদ্ধার করবেন?", "Restore Saved Version?")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pick(
                "নির্বাচিত স্ন্যাপশটটি তাৎক্ষণিকভাবে লাইভ কনফিগ হয়ে যাবে।",
                "The selected snapshot will immediately become the active published configuration.",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isRestoring || !restoreVersionId}
              onClick={(e) => {
                e.preventDefault();
                if (restoreVersionId) doRestoreVersion(restoreVersionId);
              }}
            >
              {pick("পুনরুদ্ধার করুন", "Restore")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Site SUSPENDED (Requires typing SUSPEND) */}
      <AlertDialog
        open={siteOffConfirmOpen}
        onOpenChange={setSiteOffConfirmOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pick(
                "স্টোরফ্রন্ট সাময়িকভাবে বন্ধ করবেন?",
                "Suspend Public Storefront?",
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pick(
                'নিশ্চিত করতে নিচে ইংরেজিতে "SUSPEND" লিখুন। শপ অ্যাডমিন প্যানেল ও লগইন চালু থাকবে।',
                'Type "SUSPEND" below to confirm taking the public storefront offline. The shop admin panel will keep working.',
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5 py-2">
            <Label htmlFor="suspend-confirm-input">Confirmation</Label>
            <Input
              id="suspend-confirm-input"
              placeholder="SUSPEND"
              value={suspendConfirmInput}
              onChange={(e) => setSuspendConfirmInput(e.target.value)}
              className="font-mono uppercase"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={
                isTogglingSite || suspendConfirmInput.trim() !== "SUSPEND"
              }
              onClick={(e) => {
                e.preventDefault();
                doSetSiteMode({
                  mode: "SUSPENDED",
                  confirmText: suspendConfirmInput.trim(),
                });
              }}
            >
              {pick("SUSPEND নিশ্চিত করুন", "Confirm SUSPEND")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function HiddenSuperAdminPage() {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-64 rounded-card" />}>
      <SuperAdminConsoleContent />
    </Suspense>
  );
}
