"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslation } from "@/lib/i18n";
import { useSiteConfig } from "@/providers/site-config.provider";

interface LogoProps {
  showWordmark?: boolean;
  showTagline?: boolean;
  size?: number;
  href?: string;
}

const Logo = ({
  showWordmark = true,
  showTagline = true,
  size = 44,
  href = "/",
}: LogoProps) => {
  const { pick } = useTranslation();
  const { config } = useSiteConfig();

  const logoSrc = config.logoUrl || "/logo.png";
  const logoAlt =
    pick(config.logoAlt, config.logoAltEn) ||
    `${config.shopNameEn || "Mishtibag"} Logo`;
  const isDefaultMishtibag = (config.shopNameEn || "Mishtibag") === "Mishtibag";
  const displayName = pick(config.shopName, config.shopNameEn) || "Mishtibag";
  const tagline =
    config.taglineEn || config.tagline || "Pure Goodness, Naturally Yours";

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 shrink-0">
      <Image
        src={logoSrc}
        alt={logoAlt}
        width={size}
        height={size}
        unoptimized={logoSrc.startsWith("http")}
        className="rounded-full border border-border bg-white object-contain"
      />
      {showWordmark && (
        <div className="leading-tight">
          {isDefaultMishtibag ? (
            <span className="font-heading text-xl font-bold">
              <span className="text-brand-red">Mishti</span>
              <span className="text-primary">bag</span>
            </span>
          ) : (
            <span className="font-heading text-xl font-bold text-primary">
              {displayName}
            </span>
          )}
          {showTagline && tagline && (
            <p className="hidden text-[0.6875rem] font-medium leading-snug text-muted-foreground sm:block">
              {tagline}
            </p>
          )}
        </div>
      )}
    </Link>
  );
};

export default Logo;
