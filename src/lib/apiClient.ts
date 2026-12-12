import { ofetch } from "ofetch";

const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

const TOKEN_STORAGE_KEY = "mishtibag_access_token";
export const SITE_SUSPENDED_EVENT = "mishtibag:site-suspended";

export function setAccessToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

const apiClient = ofetch.create({
  baseURL: baseUrl,
  credentials: "include",
  onRequest({ options }) {
    const token = getAccessToken();
    if (token) {
      const headers = new Headers(options.headers);
      if (!headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      options.headers = headers;
    }
  },
  onResponseError({ response }) {
    if (typeof window === "undefined" || response.status !== 503) return;
    const body = response._data as
      | {
          code?: string;
          errorCode?: string;
          title?: string;
          titleEn?: string;
          message?: string;
          messageEn?: string;
        }
      | undefined;
    if (
      body &&
      (body.code === "SITE_SUSPENDED" || body.errorCode === "SITE_SUSPENDED")
    ) {
      window.dispatchEvent(
        new CustomEvent(SITE_SUSPENDED_EVENT, { detail: body }),
      );
    }
  },
});

export default apiClient;
