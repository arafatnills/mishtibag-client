"use client";

import { type RefObject, useEffect } from "react";

type BottomBarKey = "sticky-bottom-bar" | "consent-banner";

const barHeights = new Map<BottomBarKey, number>();

function syncBottomBarCssVars() {
  if (typeof document === "undefined") return;
  const sticky = barHeights.get("sticky-bottom-bar") ?? 0;
  const consent = barHeights.get("consent-banner") ?? 0;
  const total = sticky + consent;
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--sticky-bar-height", `${sticky}px`);
  rootStyle.setProperty("--consent-bar-height", `${consent}px`);
  rootStyle.setProperty("--bottom-bar-height", `${total}px`);
}

/**
 * Measures an active fixed bottom bar using ResizeObserver and publishes
 * cumulative height tokens to documentElement (--sticky-bar-height,
 * --consent-bar-height, --bottom-bar-height), resetting cleanly on unmount.
 */
export function usePublishBottomBarHeight(
  key: BottomBarKey,
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  extraGapPx = 0,
) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const el = ref.current;
    if (!active || !el) {
      barHeights.delete(key);
      syncBottomBarCssVars();
      return;
    }

    const update = () => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const visible =
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.height > 0;
      barHeights.set(key, visible ? Math.ceil(rect.height) + extraGapPx : 0);
      syncBottomBarCssVars();
    };

    update();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    window.addEventListener("resize", update, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", update);
      barHeights.delete(key);
      syncBottomBarCssVars();
    };
  }, [key, ref, active, extraGapPx]);
}
