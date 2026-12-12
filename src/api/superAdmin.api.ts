import type {
  BrandButtonStyle,
  BrandHeaderStyle,
  BrandRadius,
  SiteConfig,
  SiteFeatures,
  SiteThemeInput,
} from "@/lib/siteConfig";
import {
  clearSuperAdminSession,
  getSuperAdminSession,
  type SuperAdminSessionUser,
  setSuperAdminSession,
  superAdminFetch,
} from "@/lib/superAdminAuth";
import type {
  ApiResponse,
  MetaTrackingLog,
  MetaTrackingStatusResponse,
  MetaTrackingTestResult,
} from "@/types";

export interface BrandVersionItem {
  id: string;
  version: number;
  snapshot: Partial<SiteConfig>;
  action: string;
  note?: string | null;
  createdByEmail?: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  actorEmail?: string | null;
  actorRole: string;
  action: string;
  resource: string;
  details?: Record<string, unknown> | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface ContrastCheckItem {
  id: string;
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  passed: boolean;
  suggestedFix?: string;
}

export interface SiteModeState {
  mode: "LIVE" | "SUSPENDED";
  title: string;
  titleEn: string;
  message: string;
  messageEn: string;
  internalReason: string;
  updatedAt?: string | null;
}

export interface SuperAdminBrandState {
  published: SiteConfig;
  siteMode: SiteModeState;
  draft: Omit<SiteConfig, "version" | "siteEnabled" | "derivedTheme"> | null;
  versions: BrandVersionItem[];
  contrast: {
    valid: boolean;
    checks: ContrastCheckItem[];
    failures: ContrastCheckItem[];
  };
  twoFactorEnabled: boolean;
  rebuildHookConfigured: boolean;
}

export interface BrandUpdatePayload {
  mode: "draft" | "publish";
  note?: string;
  shopName: string;
  shopNameEn: string;
  tagline: string;
  taglineEn: string;
  logoUrl: string;
  logoAlt: string;
  logoAltEn: string;
  faviconUrl: string;
  ogImageUrl: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  addressEn: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  theme: SiteThemeInput;
  radius: BrandRadius;
  buttonStyle: BrandButtonStyle;
  headerStyle: BrandHeaderStyle;
  features: SiteFeatures;
}

export type SuperAdminLoginResult =
  | {
      requires2fa: true;
    }
  | {
      requires2faEnrollment: true;
      enrollmentToken: string;
      user: SuperAdminSessionUser;
    }
  | {
      accessToken: string;
      refreshToken: string;
      user: SuperAdminSessionUser;
    };

export async function superAdminLogin(payload: {
  email: string;
  password: string;
  totpCode?: string;
  recoveryCode?: string;
}) {
  const res = await superAdminFetch<ApiResponse<SuperAdminLoginResult>>(
    "/super-admin/auth/login",
    { method: "POST", body: payload },
  );
  const d = res.data;
  if ("requires2faEnrollment" in d && d.requires2faEnrollment) {
    setSuperAdminSession({
      accessToken: "",
      refreshToken: "",
      enrollmentToken: d.enrollmentToken,
      user: d.user,
    });
  } else if ("accessToken" in d && d.accessToken) {
    setSuperAdminSession({
      accessToken: d.accessToken,
      refreshToken: d.refreshToken,
      user: d.user,
    });
  }
  return res;
}

export async function superAdminLogout() {
  try {
    await superAdminFetch<ApiResponse<null>>("/super-admin/auth/logout", {
      method: "POST",
    });
  } finally {
    clearSuperAdminSession();
  }
}

export function getSuperAdminBrandState() {
  return superAdminFetch<ApiResponse<SuperAdminBrandState>>(
    "/super-admin/brand",
  );
}

export function saveOrPublishSuperAdminBrand(payload: BrandUpdatePayload) {
  return superAdminFetch<ApiResponse<SuperAdminBrandState>>(
    "/super-admin/brand",
    {
      method: "PUT",
      body: payload,
    },
  );
}

export function restoreSuperAdminBrandVersion(versionId: string) {
  return superAdminFetch<ApiResponse<SuperAdminBrandState>>(
    `/super-admin/brand/versions/${versionId}/restore`,
    { method: "POST" },
  );
}

export function resetSuperAdminBrandDefaults() {
  return superAdminFetch<ApiResponse<SuperAdminBrandState>>(
    "/super-admin/brand/reset-defaults",
    {
      method: "POST",
      body: { confirm: true },
    },
  );
}

export function uploadSuperAdminBrandAsset(
  kind: "logo" | "favicon" | "ogImage",
  file: File,
) {
  const fd = new FormData();
  fd.append("kind", kind);
  fd.append("file", file);
  return superAdminFetch<
    ApiResponse<{
      url: string;
      width: number;
      height: number;
      format: string;
      sizeBytes: number;
    }>
  >("/super-admin/brand/upload", {
    method: "POST",
    body: fd,
  });
}

export function triggerSuperAdminRebuild() {
  return superAdminFetch<
    ApiResponse<{ triggered: boolean; triggeredAt: string }>
  >("/super-admin/brand/rebuild", { method: "POST" });
}

export function setSuperAdminSiteMode(payload: {
  mode: "LIVE" | "SUSPENDED";
  confirmText?: string;
  title?: string;
  titleEn?: string;
  message?: string;
  messageEn?: string;
  internalReason?: string;
}) {
  return superAdminFetch<ApiResponse<SiteModeState & { siteEnabled: boolean }>>(
    "/super-admin/site/mode",
    {
      method: "PUT",
      body: payload,
    },
  );
}

export function getSuperAdminAuditLogs(page = 1, limit = 15) {
  return superAdminFetch<ApiResponse<AuditLogItem[]>>(
    "/super-admin/audit-logs",
    { query: { page, limit } },
  );
}

export function setupSuperAdmin2FA() {
  return superAdminFetch<ApiResponse<{ secret: string; otpAuthUri: string }>>(
    "/super-admin/auth/2fa/setup",
    { method: "POST" },
  );
}

export async function enableSuperAdmin2FA(code: string) {
  return superAdminFetch<
    ApiResponse<{
      twoFactorEnabled: boolean;
      recoveryCodes: string[];
      accessToken: string;
      refreshToken: string;
      user: SuperAdminSessionUser;
    }>
  >("/super-admin/auth/2fa/enable", { method: "POST", body: { code } });
}

export function regenerateSuperAdminRecoveryCodes(code: string) {
  return superAdminFetch<ApiResponse<{ recoveryCodes: string[] }>>(
    "/super-admin/auth/2fa/regenerate-recovery-codes",
    { method: "POST", body: { code } },
  );
}

export async function changeSuperAdminPassword(payload: {
  currentPassword: string;
  newPassword: string;
}) {
  const res = await superAdminFetch<
    ApiResponse<{ accessToken: string; refreshToken: string }>
  >("/super-admin/auth/change-password", {
    method: "POST",
    body: payload,
  });
  const cur = getSuperAdminSession();
  if (res.data?.accessToken && cur) {
    setSuperAdminSession({
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      user: cur.user,
    });
  }
  return res;
}

export function getSuperAdminMetaStatus() {
  return superAdminFetch<ApiResponse<MetaTrackingStatusResponse>>(
    "/admin/tracking/meta/status",
  );
}

export function getSuperAdminMetaLogs(
  params: { page?: number; limit?: number } = {},
) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return superAdminFetch<ApiResponse<MetaTrackingLog[]>>(
    "/admin/tracking/meta/logs",
    { query },
  );
}

export function updateSuperAdminMetaSettings(metaTrackingEnabled: boolean) {
  return superAdminFetch<ApiResponse<MetaTrackingStatusResponse>>(
    "/admin/tracking/meta/settings",
    { method: "PATCH", body: { metaTrackingEnabled } },
  );
}

export function sendSuperAdminMetaTest() {
  return superAdminFetch<ApiResponse<MetaTrackingTestResult>>(
    "/admin/tracking/meta/test",
    { method: "POST" },
  );
}
