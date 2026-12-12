"use client";

import { useEffect, useRef } from "react";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { CartItem } from "@/stores/cart.store";

const TOKEN_STORAGE_KEY = "mishtibag_abandoned_cart_token";
const UTM_STORAGE_KEY = "mishtibag_utm_source";
const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

function normalizePhone(val: string): string {
  const cleaned = val.replace(/[\s-]/g, "");
  if (cleaned.startsWith("+880") && cleaned.length === 14) {
    return cleaned.slice(3);
  }
  if (cleaned.startsWith("880") && cleaned.length === 13) {
    return cleaned.slice(2);
  }
  return cleaned;
}

function generateToken(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `ac_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function getOrCreateAbandonedCartToken(): string {
  if (typeof window === "undefined") return "";
  try {
    let token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || token.length < 8) {
      token = generateToken();
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
    return token;
  } catch {
    return "";
  }
}

export function getStoredAbandonedCartToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || undefined;
  } catch {
    return undefined;
  }
}

export function clearAbandonedCartToken() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function resolveUtmSource(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const params = new URLSearchParams(window.location.search);
    const utm =
      params.get("utm_source")?.trim() ||
      (params.get("fbclid") ? "meta_fbclid" : "");
    if (utm) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, utm.slice(0, 120));
      return utm.slice(0, 120);
    }
    return window.sessionStorage.getItem(UTM_STORAGE_KEY) || undefined;
  } catch {
    return undefined;
  }
}

interface CaptureInput {
  phone: string;
  customerName?: string;
  districtName?: string;
  thanaName?: string;
  items: CartItem[];
  language: "bn" | "en";
  enabled: boolean;
}

export function useAbandonedCartCapture(input: CaptureInput) {
  const abandonedCartEnabled = useFeatureFlag("abandonedCart");
  const lastSentSigRef = useRef<string>("");
  const pendingPayloadRef = useRef<{
    sig: string;
    body: Record<string, unknown>;
  } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!abandonedCartEnabled || !input.enabled || !API_BASE) {
      pendingPayloadRef.current = null;
      return;
    }
    if (window.location.pathname.startsWith("/admin")) {
      pendingPayloadRef.current = null;
      return;
    }
    if (!input.items || input.items.length === 0) {
      pendingPayloadRef.current = null;
      return;
    }

    const normalizedPhone = normalizePhone(input.phone.trim());
    if (!BD_PHONE_REGEX.test(normalizedPhone)) {
      pendingPayloadRef.current = null;
      return;
    }

    const clientToken = getOrCreateAbandonedCartToken();
    if (!clientToken) return;

    const cleanName = input.customerName?.trim();
    const body = {
      clientToken,
      phone: normalizedPhone,
      name:
        cleanName && cleanName.length >= 2
          ? cleanName.slice(0, 100)
          : undefined,
      districtName: input.districtName?.trim() || undefined,
      thanaName: input.thanaName?.trim() || undefined,
      language: input.language,
      utmSource: resolveUtmSource(),
      items: input.items.slice(0, 30).map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    };

    const sig = JSON.stringify(body);
    if (sig === lastSentSigRef.current) {
      pendingPayloadRef.current = null;
      return;
    }

    pendingPayloadRef.current = { sig, body };

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      const pending = pendingPayloadRef.current;
      if (!pending || pending.sig === lastSentSigRef.current) return;
      lastSentSigRef.current = pending.sig;
      pendingPayloadRef.current = null;
      void fetch(`${API_BASE}/abandoned-carts`, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pending.body),
      }).catch(() => {
        // Silent failure: never disrupt checkout
      });
    }, 2000);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [
    input.enabled,
    input.phone,
    input.customerName,
    input.districtName,
    input.thanaName,
    input.items,
    input.language,
    abandonedCartEnabled,
  ]);

  useEffect(() => {
    if (typeof window === "undefined" || !API_BASE) return;

    const flushOnHide = () => {
      const pending = pendingPayloadRef.current;
      if (!pending || pending.sig === lastSentSigRef.current) return;
      if (
        !abandonedCartEnabled ||
        !input.enabled ||
        window.location.pathname.startsWith("/admin")
      ) {
        return;
      }
      lastSentSigRef.current = pending.sig;
      pendingPayloadRef.current = null;

      const json = JSON.stringify(pending.body);
      try {
        if (typeof navigator !== "undefined" && navigator.sendBeacon) {
          const blob = new Blob([json], { type: "application/json" });
          if (navigator.sendBeacon(`${API_BASE}/abandoned-carts`, blob)) {
            return;
          }
        }
        void fetch(`${API_BASE}/abandoned-carts`, {
          method: "POST",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: json,
        }).catch(() => {});
      } catch {
        // ignore
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushOnHide();
    };

    window.addEventListener("pagehide", flushOnHide);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", flushOnHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [abandonedCartEnabled, input.enabled]);
}
