import { ofetch } from "ofetch";

const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

const SA_SESSION_STORAGE_KEY = "mishtibag_sa_session_v1";

export interface SuperAdminSessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  twoFactorEnabled?: boolean;
}

export interface SuperAdminSessionState {
  accessToken: string;
  refreshToken: string;
  enrollmentToken?: string;
  user: SuperAdminSessionUser;
}

// Memory copy primary, sessionStorage only for reload continuity (NEVER localStorage)
let memorySession: SuperAdminSessionState | null = null;
const sessionListeners = new Set<() => void>();

export function subscribeSuperAdminSession(listener: () => void): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

function notifySessionListeners() {
  for (const fn of sessionListeners) {
    fn();
  }
}

export function setSuperAdminSession(next: SuperAdminSessionState | null) {
  memorySession = next;
  if (typeof window !== "undefined") {
    try {
      if (next) {
        window.sessionStorage.setItem(
          SA_SESSION_STORAGE_KEY,
          JSON.stringify(next),
        );
      } else {
        window.sessionStorage.removeItem(SA_SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }
  notifySessionListeners();
}

export function getSuperAdminSession(): SuperAdminSessionState | null {
  if (memorySession) return memorySession;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SA_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SuperAdminSessionState;
    if (parsed && (parsed.accessToken || parsed.enrollmentToken)) {
      memorySession = parsed;
      return parsed;
    }
  } catch {
    // ignore malformed session storage
  }
  return null;
}

export function clearSuperAdminSession() {
  setSuperAdminSession(null);
}

let refreshPromise: Promise<string | null> | null = null;

async function attemptSuperAdminRefresh(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  const current = getSuperAdminSession();
  if (!current?.refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await ofetch<{
        success: boolean;
        data?: {
          accessToken: string;
          refreshToken: string;
          user: SuperAdminSessionUser;
        };
      }>("/super-admin/auth/refresh", {
        baseURL: baseUrl,
        method: "POST",
        credentials: "include",
        body: { refreshToken: current.refreshToken },
      });
      if (res?.data?.accessToken) {
        setSuperAdminSession({
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user || current.user,
        });
        return res.data.accessToken;
      }
    } catch {
      clearSuperAdminSession();
    } finally {
      refreshPromise = null;
    }
    return null;
  })();

  return refreshPromise;
}

export const superAdminApiClient = ofetch.create({
  baseURL: baseUrl,
  credentials: "include",
  onRequest({ options }) {
    const sess = getSuperAdminSession();
    const token = sess?.accessToken || sess?.enrollmentToken;
    if (token) {
      const headers = new Headers(options.headers);
      if (!headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      options.headers = headers;
    }
  },
});

export async function superAdminFetch<T>(
  path: string,
  options: Parameters<typeof superAdminApiClient<T>>[1] = {},
): Promise<T> {
  try {
    return await superAdminApiClient<T>(path, options);
  } catch (err) {
    const status =
      (err as { response?: { status?: number }; status?: number })?.response
        ?.status ?? (err as { status?: number })?.status;
    if (
      (status === 401 || status === 404) &&
      !path.includes("/auth/login") &&
      !path.includes("/auth/refresh")
    ) {
      const newToken = await attemptSuperAdminRefresh();
      if (newToken) {
        return superAdminApiClient<T>(path, {
          ...options,
          headers: {
            ...(options?.headers as Record<string, string> | undefined),
            Authorization: `Bearer ${newToken}`,
          },
        });
      }
      clearSuperAdminSession();
    }
    throw err;
  }
}
