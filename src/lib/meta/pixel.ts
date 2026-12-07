"use client";

import { hasTrackingConsent } from "./consent";
import { generateEventId, getMetaBrowserContext } from "./cookies";

export type MetaStandardEventName =
  | "PageView"
  | "ViewContent"
  | "Search"
  | "AddToCart"
  | "InitiateCheckout"
  | "AddPaymentInfo"
  | "Purchase";

export type MetaServerMirroredEventName =
  | "ViewContent"
  | "Search"
  | "AddToCart"
  | "InitiateCheckout"
  | "AddPaymentInfo";

export interface MetaContentItem {
  id: string;
  quantity: number;
  item_price?: number;
}

export interface MetaEventParams {
  content_ids?: string[];
  content_type?: "product";
  content_name?: string;
  contents?: MetaContentItem[];
  currency?: "BDT";
  value?: number;
  num_items?: number;
  search_string?: string;
  order_id?: string;
}

type FbqFn = ((
  command: string,
  eventName: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string },
) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: FbqFn;
  loaded?: boolean;
  version?: string;
};

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
    __mishtibagPixelInitialized?: boolean;
    __mishtibagPixelScheduled?: boolean;
  }
}

const PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || "").trim();
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

const MIRRORED_EVENTS = new Set<MetaStandardEventName>([
  "ViewContent",
  "Search",
  "AddToCart",
  "InitiateCheckout",
  "AddPaymentInfo",
]);

function isAdminRoute(): boolean {
  if (typeof window === "undefined") return true;
  return window.location.pathname.startsWith("/admin");
}

function canTrack(): boolean {
  if (typeof window === "undefined") return false;
  if (isAdminRoute()) return false;
  return hasTrackingConsent();
}

function ensureFbqShim(): FbqFn | null {
  if (typeof window === "undefined" || !PIXEL_ID) return null;
  if (window.fbq) return window.fbq;

  const fbq: FbqFn = ((...args: unknown[]) => {
    if (fbq.callMethod) {
      fbq.callMethod(...args);
    } else {
      fbq.queue?.push(args);
    }
  }) as FbqFn;

  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.push = fbq;

  window.fbq = fbq;
  if (!window._fbq) window._fbq = fbq;
  return fbq;
}

function injectFbeventsScript() {
  if (typeof document === "undefined" || !PIXEL_ID) return;
  if (window.__mishtibagPixelInitialized) return;
  if (!canTrack()) return;

  const fbq = ensureFbqShim();
  if (!fbq) return;

  window.__mishtibagPixelInitialized = true;
  fbq("init", PIXEL_ID, {});

  if (!document.getElementById("meta-pixel-script")) {
    const script = document.createElement("script");
    script.id = "meta-pixel-script";
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
}

/**
 * Schedules Meta Pixel script injection after page load & idle time
 * so initial rendering on low-end devices is never delayed.
 * Does NOT fire PageView — PageView is handled by MetaPixelTracker.
 */
export function initPixelWhenIdle() {
  if (typeof window === "undefined" || !PIXEL_ID) return;
  if (!canTrack()) return;
  if (window.__mishtibagPixelInitialized || window.__mishtibagPixelScheduled) {
    return;
  }

  window.__mishtibagPixelScheduled = true;

  const scheduleIdle = () => {
    const ric = (
      window as Window & {
        requestIdleCallback?: (
          cb: () => void,
          opts?: { timeout: number },
        ) => void;
      }
    ).requestIdleCallback;

    if (typeof ric === "function") {
      ric(() => injectFbeventsScript(), { timeout: 2000 });
    } else {
      window.setTimeout(injectFbeventsScript, 800);
    }
  };

  if (document.readyState === "complete") {
    scheduleIdle();
  } else {
    window.addEventListener("load", scheduleIdle, { once: true });
  }
}

function mirrorToServer(
  eventName: MetaServerMirroredEventName,
  eventId: string,
  params?: MetaEventParams,
) {
  if (!API_BASE) return;
  try {
    const ctx = getMetaBrowserContext();
    if (!ctx.consentGiven) return;

    void fetch(`${API_BASE}/track/event`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventName,
        eventId,
        eventSourceUrl: ctx.eventSourceUrl,
        fbp: ctx.fbp,
        fbc: ctx.fbc,
        consentGiven: ctx.consentGiven,
        customData: params,
      }),
    }).catch(() => {
      // Fire-and-forget: never surface tracking network errors
    });
  } catch {
    // ignore
  }
}

/**
 * Fires a Meta Pixel browser event and (for non-PageView/non-Purchase events)
 * mirrors it to the server Conversions API with the same `eventId` for deduplication.
 * Safe no-op when Pixel ID is unset, ad-blocked, on `/admin`, or consent is declined.
 */
export function trackMetaEvent(
  eventName: MetaStandardEventName,
  params?: MetaEventParams,
  options?: { eventId?: string; skipServerMirror?: boolean },
): string | null {
  if (!canTrack()) return null;

  const eventId = options?.eventId || generateEventId();

  try {
    if (PIXEL_ID) {
      initPixelWhenIdle();
      const fbq = ensureFbqShim();
      if (fbq) {
        fbq("track", eventName, (params ?? {}) as Record<string, unknown>, {
          eventID: eventId,
        });
      }
    }
  } catch {
    // Safe no-op if ad-blocked or fbq throws
  }

  if (!options?.skipServerMirror && MIRRORED_EVENTS.has(eventName)) {
    mirrorToServer(eventName as MetaServerMirroredEventName, eventId, params);
  }

  return eventId;
}
