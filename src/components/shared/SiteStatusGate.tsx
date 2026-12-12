"use client";

import { MessageCircle, Phone, Wrench } from "lucide-react";
import { useEffect, useRef } from "react";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { useTranslation } from "@/lib/i18n";
import { useSiteConfig } from "@/providers/site-config.provider";

export function SiteSuspendedNotice({
  title,
  titleEn,
  message,
  messageEn,
  shopName,
  shopNameEn,
  phone,
  whatsappNumber,
}: {
  title: string;
  titleEn: string;
  message: string;
  messageEn: string;
  shopName: string;
  shopNameEn: string;
  phone?: string;
  whatsappNumber?: string;
}) {
  const { pick } = useTranslation();
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const cleanWa = (whatsappNumber || "").replace(/[^0-9]/g, "");

  return (
    <main
      role="alert"
      aria-live="assertive"
      className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-brand-green-tint px-4 py-8 text-center"
    >
      <div className="w-full max-w-md space-y-5 rounded-card border border-border bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-primary">
            {pick(shopName, shopNameEn)}
          </span>
          <LanguageToggle />
        </div>

        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-mint text-primary">
          <Wrench className="size-7" strokeWidth={1.75} />
        </div>

        <div className="space-y-2.5">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-xl font-bold leading-snug text-foreground outline-none sm:text-2xl"
          >
            {pick(title, titleEn)}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground break-words">
            {pick(message, messageEn)}
          </p>
        </div>

        {(phone || cleanWa) && (
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {phone && (
              <a
                href={`tel:${phone}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-green-dark"
              >
                <Phone className="size-4 shrink-0" strokeWidth={1.75} />
                <span>{phone}</span>
              </a>
            )}
            {cleanWa && (
              <a
                href={`https://wa.me/${cleanWa}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-brand-green-tint"
              >
                <MessageCircle className="size-4 shrink-0" strokeWidth={1.75} />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export function SiteStatusGate({ children }: { children: React.ReactNode }) {
  const { config, siteStatus } = useSiteConfig();

  if (siteStatus.suspended) {
    return (
      <SiteSuspendedNotice
        title={siteStatus.title}
        titleEn={siteStatus.titleEn}
        message={siteStatus.message}
        messageEn={siteStatus.messageEn}
        shopName={siteStatus.shopName || config.shopName}
        shopNameEn={siteStatus.shopNameEn || config.shopNameEn}
        phone={siteStatus.contactPhone || config.phone}
        whatsappNumber={siteStatus.contactWhatsapp || config.whatsappNumber}
      />
    );
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="storefront-prepaint-notice fixed inset-0 z-50 min-h-[100dvh] w-full items-center justify-center bg-brand-green-tint px-4 text-center"
      >
        <div className="w-full max-w-md space-y-3 rounded-card border border-border bg-white p-8">
          <p className="text-lg font-bold text-foreground">
            {siteStatus.title}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {siteStatus.message}
          </p>
        </div>
      </div>
      <div className="storefront-shell flex min-h-screen flex-col bg-background">
        {children}
      </div>
    </>
  );
}
