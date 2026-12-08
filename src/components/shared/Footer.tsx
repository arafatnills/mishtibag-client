"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { useSiteSettings } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { openConsentPreferences } from "@/lib/meta/consent";
import { FacebookIcon } from "./BrandIcons";
import Logo from "./Logo";

const linkClass =
  "inline-block py-1.5 text-base leading-relaxed text-muted-foreground transition-colors hover:text-primary";

export default function Footer() {
  const { t, pick } = useTranslation();
  const { data } = useSiteSettings();
  const s = data?.data;

  const phone = s?.phone || "01700000000";
  const email = s?.email || "hello@mishtibag.com";
  const address = pick(s?.address, s?.addressEn) || "রাজশাহী ও ঢাকা, বাংলাদেশ";
  const facebookUrl = s?.facebookUrl || "https://www.facebook.com/mishtibag";
  const footerText =
    pick(s?.footerText, s?.footerTextEn) ||
    "সরাসরি বাগান ও উৎস থেকে সংগ্রহকৃত ১০০% খাঁটি ও ভেজালমুক্ত আম, খেজুরের গুড় ও প্রাকৃতিক মধু।";

  return (
    <footer className="mt-auto border-t border-border bg-brand-green-tint pb-[calc(var(--bottom-bar-height,0px)+1rem)] text-foreground">
      <div className="container-page grid gap-8 py-12 md:grid-cols-2 md:py-14 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <Logo size={44} />
          <p className="max-w-sm text-base leading-relaxed text-muted-foreground">
            {footerText}
          </p>
          <a
            href={facebookUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <FacebookIcon className="size-4 text-primary" />
            Facebook পেজে যান
          </a>
        </div>

        <div className="lg:col-span-2">
          <h3 className="mb-3 text-base font-bold text-foreground">
            {t("nav.quickLinks")}
          </h3>
          <ul>
            {[
              { href: "/shop", label: t("nav.shop") },
              { href: "/offers", label: t("nav.offers") },
              { href: "/track-order", label: t("nav.trackOrder") },
              { href: "/about", label: t("nav.about") },
              { href: "/contact", label: t("nav.contact") },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="mb-3 text-base font-bold text-foreground">
            {t("nav.policies")}
          </h3>
          <ul>
            {[
              { href: "/delivery-policy", label: t("nav.deliveryPolicy") },
              { href: "/return-policy", label: t("nav.returnPolicy") },
              { href: "/terms", label: t("nav.terms") },
              { href: "/privacy", label: t("nav.privacy") },
              { href: "/admin", label: t("admin.title") },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={openConsentPreferences}
                className={linkClass}
              >
                {t("consent.cookieSettings")}
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-4 lg:col-span-3">
          <h3 className="text-base font-bold text-foreground">
            {t("nav.contact")}
          </h3>
          <ul className="space-y-2.5 text-base leading-relaxed text-muted-foreground">
            <li className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-white text-primary">
                <Phone className="size-4" strokeWidth={1.75} />
              </span>
              <a href={`tel:${phone}`} className="hover:text-primary">
                {phone}
              </a>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-white text-primary">
                <Mail className="size-4" strokeWidth={1.75} />
              </span>
              <span className="break-all">{email}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-white text-primary">
                <MapPin className="size-4" strokeWidth={1.75} />
              </span>
              <span>{address}</span>
            </li>
          </ul>

          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">
              গ্রহণযোগ্য পেমেন্ট:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-border bg-white px-3 py-1 text-sm font-semibold text-foreground">
                Cash on Delivery
              </span>
              <span className="rounded-lg border border-border bg-white px-3 py-1 text-sm font-semibold text-foreground">
                bKash
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border bg-white">
        <div className="container-page py-4 text-center text-sm leading-relaxed text-muted-foreground">
          © {new Date().getFullYear()} Mishtibag (মিষ্টিব্যাগ) — Pure Goodness,
          Naturally Yours. সর্বস্বত্ব সংরক্ষিত।
        </div>
      </div>
    </footer>
  );
}
