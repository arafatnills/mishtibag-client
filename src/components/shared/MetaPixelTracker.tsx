"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { useTrackingConsent } from "@/lib/meta/consent";
import { getOrBuildFbc } from "@/lib/meta/cookies";
import { initPixelWhenIdle, trackMetaEvent } from "@/lib/meta/pixel";
import {
  useFeatureFlag,
  useSiteConfig,
} from "@/providers/site-config.provider";

function MetaPixelRouteListener() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { status } = useTrackingConsent();
  const { siteStatus, config } = useSiteConfig();
  const metaEnabled = useFeatureFlag("metaTracking");
  const lastTrackedUrlRef = useRef<string>("");

  const search = searchParams.toString();
  const currentUrl = search ? `${pathname}?${search}` : pathname;

  useEffect(() => {
    if (!metaEnabled || siteStatus.suspended || !config.siteEnabled) return;
    if (pathname.startsWith("/admin")) return;
    if (status !== "accepted") return;

    // Persist fbclid -> _fbc early if present on landing URL
    getOrBuildFbc();
    initPixelWhenIdle();

    if (lastTrackedUrlRef.current === currentUrl) return;
    lastTrackedUrlRef.current = currentUrl;

    trackMetaEvent("PageView", undefined, { skipServerMirror: true });
  }, [
    pathname,
    currentUrl,
    status,
    metaEnabled,
    siteStatus.suspended,
    config.siteEnabled,
  ]);

  return null;
}

export default function MetaPixelTracker() {
  return (
    <Suspense fallback={null}>
      <MetaPixelRouteListener />
    </Suspense>
  );
}
