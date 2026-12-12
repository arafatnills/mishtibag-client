"use client";

import Image from "next/image";
import { useTranslation } from "@/lib/i18n";
import { useSiteConfig } from "@/providers/site-config.provider";

export function BrandNameText({ mode = "auto" }: { mode?: "auto" | "both" }) {
  const { pick } = useTranslation();
  const { config } = useSiteConfig();

  if (mode === "both") {
    return (
      <>
        {config.shopName} ({config.shopNameEn})
      </>
    );
  }
  return <>{pick(config.shopName, config.shopNameEn)}</>;
}

export function BrandTaglineText() {
  const { pick } = useTranslation();
  const { config } = useSiteConfig();
  return <>{pick(config.tagline, config.taglineEn)}</>;
}

export function BrandLogoImage({
  size = 200,
  className = "rounded-full border border-border bg-white",
}: {
  size?: number;
  className?: string;
}) {
  const { pick } = useTranslation();
  const { config } = useSiteConfig();
  const src = config.logoUrl || "/logo.png";
  const alt = pick(config.logoAlt, config.logoAltEn) || config.shopNameEn;
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      className={className}
    />
  );
}
