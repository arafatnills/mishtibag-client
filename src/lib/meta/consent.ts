"use client";

import { useCallback, useEffect, useState } from "react";

export type ConsentStatus = "accepted" | "declined" | "unset";

const CONSENT_STORAGE_KEY = "mishtibag_cookie_consent";
const CONSENT_EVENT = "mishtibag-consent-change";

export function getStoredConsent(): ConsentStatus {
  if (typeof window === "undefined") return "unset";
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === "accepted" || val === "declined") return val;
    return "unset";
  } catch {
    return "unset";
  }
}

export function hasTrackingConsent(): boolean {
  return getStoredConsent() === "accepted";
}

function setStoredConsent(status: "accepted" | "declined") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, status);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: status }));
}

export function openConsentPreferences() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("mishtibag-open-consent"));
}

export function useTrackingConsent() {
  const [status, setStatus] = useState<ConsentStatus>("unset");
  const [isBannerOpen, setIsBannerOpen] = useState(false);

  useEffect(() => {
    const initial = getStoredConsent();
    setStatus(initial);
    setIsBannerOpen(initial === "unset");

    const onConsentChange = () => {
      setStatus(getStoredConsent());
    };
    const onOpenConsent = () => {
      setIsBannerOpen(true);
    };

    window.addEventListener(CONSENT_EVENT, onConsentChange);
    window.addEventListener("storage", onConsentChange);
    window.addEventListener("mishtibag-open-consent", onOpenConsent);
    return () => {
      window.removeEventListener(CONSENT_EVENT, onConsentChange);
      window.removeEventListener("storage", onConsentChange);
      window.removeEventListener("mishtibag-open-consent", onOpenConsent);
    };
  }, []);

  const accept = useCallback(() => {
    setStoredConsent("accepted");
    setStatus("accepted");
    setIsBannerOpen(false);
  }, []);

  const decline = useCallback(() => {
    setStoredConsent("declined");
    setStatus("declined");
    setIsBannerOpen(false);
  }, []);

  const openBanner = useCallback(() => setIsBannerOpen(true), []);
  const closeBanner = useCallback(() => setIsBannerOpen(false), []);

  return {
    status,
    isBannerOpen,
    accept,
    decline,
    openBanner,
    closeBanner,
  };
}
