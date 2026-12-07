"use client";

import { hasTrackingConsent } from "./consent";

const FBC_STORAGE_KEY = "mishtibag_fbc_fallback";

export function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const cookies = document.cookie ? document.cookie.split("; ") : [];
  const prefix = `${name}=`;
  for (const part of cookies) {
    if (part.startsWith(prefix)) {
      const val = decodeURIComponent(part.slice(prefix.length)).trim();
      return val || undefined;
    }
  }
  return undefined;
}

/**
 * Builds Meta's `_fbc` value from `fbclid` URL query parameter if `_fbc` cookie is missing.
 * Format: `fb.1.<timestamp_ms>.<fbclid>`
 */
export function buildFbcFromFbclid(
  fbclid: string,
  timestampMs = Date.now(),
): string {
  return `fb.1.${timestampMs}.${fbclid.trim()}`;
}

export function getOrBuildFbc(): string | undefined {
  const existing = getCookie("_fbc");
  if (existing) return existing;
  if (typeof window === "undefined") return undefined;

  try {
    const params = new URLSearchParams(window.location.search);
    const fbclid = params.get("fbclid")?.trim();
    if (fbclid) {
      const built = buildFbcFromFbclid(fbclid);
      window.sessionStorage.setItem(FBC_STORAGE_KEY, built);
      return built;
    }
    return window.sessionStorage.getItem(FBC_STORAGE_KEY) || undefined;
  } catch {
    return undefined;
  }
}

export function generateEventId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getPurchaseEventId(orderNumber: string): string {
  return `purchase_${orderNumber.trim()}`;
}

export interface MetaBrowserContext {
  fbp?: string;
  fbc?: string;
  eventSourceUrl?: string;
  consentGiven: boolean;
}

export function getMetaBrowserContext(): MetaBrowserContext {
  const consentGiven = hasTrackingConsent();
  if (typeof window === "undefined") {
    return { consentGiven: false };
  }
  return {
    fbp: consentGiven ? getCookie("_fbp") : undefined,
    fbc: consentGiven ? getOrBuildFbc() : undefined,
    eventSourceUrl: window.location.href,
    consentGiven,
  };
}
