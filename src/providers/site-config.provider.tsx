"use client";

import { Eye, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import apiClient, { SITE_SUSPENDED_EVENT } from "@/lib/apiClient";
import { useTranslation } from "@/lib/i18n";
import {
  applyThemeToDocument,
  BRAND_PREVIEW_SESSION_KEY,
  DEFAULT_SITE_CONFIG,
  DEFAULT_SITE_STATUS,
  deriveThemeClient,
  type FeatureFlagKey,
  SITE_CONFIG_STORAGE_KEY,
  SITE_STATUS_STORAGE_KEY,
  SITE_STATUS_TTL_MS,
  type SiteConfig,
  type SiteStatus,
} from "@/lib/siteConfig";

interface SiteConfigContextValue {
  config: SiteConfig;
  siteStatus: SiteStatus;
  isLoading: boolean;
  isPreviewActive: boolean;
  refreshConfig: () => Promise<void>;
  refreshStatus: () => Promise<void>;
  activatePreview: (draft: SiteConfig) => void;
  exitPreview: () => void;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  config: DEFAULT_SITE_CONFIG,
  siteStatus: DEFAULT_SITE_STATUS,
  isLoading: false,
  isPreviewActive: false,
  refreshConfig: async () => {},
  refreshStatus: async () => {},
  activatePreview: () => {},
  exitPreview: () => {},
});

const STATUS_POLL_INTERVAL_MS = 60_000;
const STATUS_REQUEST_TIMEOUT_MS = 8_000;

function mergeSiteConfig(incoming?: Partial<SiteConfig> | null): SiteConfig {
  if (!incoming) return DEFAULT_SITE_CONFIG;
  const mergedTheme = {
    ...DEFAULT_SITE_CONFIG.theme,
    ...(incoming.theme || {}),
  };
  return {
    ...DEFAULT_SITE_CONFIG,
    ...incoming,
    theme: mergedTheme,
    derivedTheme: incoming.derivedTheme || deriveThemeClient(mergedTheme),
    features: {
      ...DEFAULT_SITE_CONFIG.features,
      ...(incoming.features || {}),
    },
  };
}

function writeStatusCache(status: SiteStatus) {
  if (typeof window === "undefined") return;
  try {
    document.documentElement.dataset.siteStatus = status.suspended
      ? "suspended"
      : "live";
    window.localStorage.setItem(
      SITE_STATUS_STORAGE_KEY,
      JSON.stringify({ ...status, cachedAt: Date.now() }),
    );
  } catch {
    // ignore storage quota errors
  }
}

export function SiteConfigProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { pick } = useTranslation();
  const [publishedConfig, setPublishedConfig] =
    useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [previewConfig, setPreviewConfig] = useState<SiteConfig | null>(null);
  const [siteStatus, setSiteStatus] = useState<SiteStatus>(DEFAULT_SITE_STATUS);
  const [isLoading, setIsLoading] = useState(true);
  const suspendedByApiErrorRef = useRef(false);

  const loadStatus = useCallback(async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => controller.abort(),
      STATUS_REQUEST_TIMEOUT_MS,
    );
    try {
      const res = await apiClient<{ success: boolean; data?: SiteStatus }>(
        "/site/status",
        { signal: controller.signal },
      );
      if (res?.data) {
        const nextStatus: SiteStatus = {
          ...DEFAULT_SITE_STATUS,
          ...res.data,
          suspended: Boolean(
            res.data.suspended || res.data.mode === "SUSPENDED",
          ),
        };
        suspendedByApiErrorRef.current = nextStatus.suspended;
        setSiteStatus(nextStatus);
        writeStatusCache(nextStatus);
      }
    } catch {
      // Fail-open if /site/status fails or times out (unless a live API call just returned 503 SITE_SUSPENDED)
      if (!suspendedByApiErrorRef.current) {
        const liveStatus: SiteStatus = {
          ...DEFAULT_SITE_STATUS,
          mode: "LIVE",
          suspended: false,
        };
        setSiteStatus(liveStatus);
        if (typeof document !== "undefined") {
          document.documentElement.dataset.siteStatus = "live";
        }
      }
    } finally {
      window.clearTimeout(timer);
    }
  }, []);

  const loadPublished = useCallback(async () => {
    try {
      const res = await apiClient<{ success: boolean; data?: SiteConfig }>(
        "/site/config",
        { cache: "no-store" },
      );
      if (res?.data) {
        const merged = mergeSiteConfig(res.data);
        setPublishedConfig(merged);
        try {
          window.localStorage.setItem(
            SITE_CONFIG_STORAGE_KEY,
            JSON.stringify(merged),
          );
        } catch {
          // ignore storage quota failures
        }
        const derivedStatus: SiteStatus = {
          mode: merged.siteEnabled ? "LIVE" : "SUSPENDED",
          suspended: !merged.siteEnabled,
          title: merged.suspendedTitle || DEFAULT_SITE_STATUS.title,
          titleEn: merged.suspendedTitleEn || DEFAULT_SITE_STATUS.titleEn,
          message: merged.suspendedMessage || DEFAULT_SITE_STATUS.message,
          messageEn: merged.suspendedMessageEn || DEFAULT_SITE_STATUS.messageEn,
          contactPhone: merged.phone || DEFAULT_SITE_STATUS.contactPhone,
          contactWhatsapp:
            merged.whatsappNumber || DEFAULT_SITE_STATUS.contactWhatsapp,
          shopName: merged.shopName || DEFAULT_SITE_STATUS.shopName,
          shopNameEn: merged.shopNameEn || DEFAULT_SITE_STATUS.shopNameEn,
          updatedAt: merged.suspendedUpdatedAt || merged.publishedAt,
        };
        suspendedByApiErrorRef.current = derivedStatus.suspended;
        setSiteStatus(derivedStatus);
        writeStatusCache(derivedStatus);
      }
    } catch {
      // Fail-safe fallback to cached theme (config only)
      try {
        const cachedRaw = window.localStorage.getItem(SITE_CONFIG_STORAGE_KEY);
        if (cachedRaw) {
          setPublishedConfig(mergeSiteConfig(JSON.parse(cachedRaw)));
        }
      } catch {
        // use built-in defaults
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const cachedRaw = window.localStorage.getItem(SITE_CONFIG_STORAGE_KEY);
      if (cachedRaw) {
        setPublishedConfig(mergeSiteConfig(JSON.parse(cachedRaw)));
      }
      const statusRaw = window.localStorage.getItem(SITE_STATUS_STORAGE_KEY);
      if (statusRaw) {
        const parsed = JSON.parse(statusRaw) as SiteStatus & {
          cachedAt?: number;
        };
        if (
          parsed &&
          typeof parsed.cachedAt === "number" &&
          Date.now() - parsed.cachedAt < SITE_STATUS_TTL_MS
        ) {
          setSiteStatus({ ...DEFAULT_SITE_STATUS, ...parsed });
        } else {
          window.localStorage.removeItem(SITE_STATUS_STORAGE_KEY);
        }
      }
      const previewRaw = window.sessionStorage.getItem(
        BRAND_PREVIEW_SESSION_KEY,
      );
      if (previewRaw) {
        setPreviewConfig(mergeSiteConfig(JSON.parse(previewRaw)));
      }
    } catch {
      // ignore storage read errors
    }

    void loadPublished();
    void loadStatus();
  }, [loadPublished, loadStatus]);

  // Single 60s status poller + focus/online listeners + immediate 503 SITE_SUSPENDED event listener
  useEffect(() => {
    if (typeof window === "undefined") return;

    const onFocusOrOnline = () => {
      void loadPublished();
      void loadStatus();
    };
    const onApiSuspended = (evt: Event) => {
      const detail = (evt as CustomEvent<Partial<SiteStatus>>).detail;
      suspendedByApiErrorRef.current = true;
      setSiteStatus((prev) => {
        const next: SiteStatus = {
          ...prev,
          mode: "SUSPENDED",
          suspended: true,
          title: detail?.title || prev.title,
          titleEn: detail?.titleEn || prev.titleEn,
          message: detail?.message || prev.message,
          messageEn: detail?.messageEn || prev.messageEn,
        };
        writeStatusCache(next);
        return next;
      });
    };

    const intervalId = window.setInterval(() => {
      void loadPublished();
      void loadStatus();
    }, STATUS_POLL_INTERVAL_MS);

    window.addEventListener("focus", onFocusOrOnline);
    window.addEventListener("online", onFocusOrOnline);
    window.addEventListener(SITE_SUSPENDED_EVENT, onApiSuspended);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocusOrOnline);
      window.removeEventListener("online", onFocusOrOnline);
      window.removeEventListener(SITE_SUSPENDED_EVENT, onApiSuspended);
    };
  }, [loadPublished, loadStatus]);

  const activeConfig = previewConfig ?? publishedConfig;

  useEffect(() => {
    applyThemeToDocument(activeConfig);
  }, [activeConfig]);

  const activatePreview = useCallback((draft: SiteConfig) => {
    const merged = mergeSiteConfig(draft);
    setPreviewConfig(merged);
    try {
      window.sessionStorage.setItem(
        BRAND_PREVIEW_SESSION_KEY,
        JSON.stringify(merged),
      );
    } catch {
      // ignore storage errors
    }
    applyThemeToDocument(merged);
  }, []);

  const exitPreview = useCallback(() => {
    setPreviewConfig(null);
    try {
      window.sessionStorage.removeItem(BRAND_PREVIEW_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
    applyThemeToDocument(publishedConfig);
  }, [publishedConfig]);

  const value = useMemo<SiteConfigContextValue>(
    () => ({
      config: activeConfig,
      siteStatus,
      isLoading,
      isPreviewActive: Boolean(previewConfig),
      refreshConfig: loadPublished,
      refreshStatus: loadStatus,
      activatePreview,
      exitPreview,
    }),
    [
      activeConfig,
      siteStatus,
      isLoading,
      previewConfig,
      loadPublished,
      loadStatus,
      activatePreview,
      exitPreview,
    ],
  );

  return (
    <SiteConfigContext.Provider value={value}>
      {previewConfig && (
        <output className="no-print sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-primary/20 bg-brand-mint px-4 py-2 text-xs font-semibold text-primary">
          <span className="inline-flex items-center gap-1.5">
            <Eye className="size-4 shrink-0" strokeWidth={1.75} />
            {pick(
              "প্রিভিউ মোড চালু আছে — ড্রাফট ব্র্যান্ড ও থিম শুধুমাত্র আপনার ব্রাউজারে দেখা যাচ্ছে",
              "Preview mode active — Draft branding & theme visible only in your session",
            )}
          </span>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={exitPreview}
            className="gap-1 bg-white"
          >
            <X className="size-3.5" strokeWidth={1.75} />
            {pick("প্রিভিউ বন্ধ করুন", "Exit preview")}
          </Button>
        </output>
      )}
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}

export function useFeatureFlag(flag: FeatureFlagKey): boolean {
  const { config } = useSiteConfig();
  return config.features[flag] ?? true;
}
