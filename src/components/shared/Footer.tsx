"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { useSiteSettings } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { openConsentPreferences } from "@/lib/meta/consent";
import { FacebookIcon } from "./BrandIcons";
import Logo from "./Logo";

const linkClass =
  "inline-block py-1 text-base leading-relaxed text-white/70 transition-colors hover:text-brand-mango";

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
    <footer className="relative mt-auto overflow-hidden bg-[#241B15] text-white">
      <div className="h-1 bg-linear-to-r from-primary via-brand-mango to-secondary" />
      <div className="pointer-events-none absolute inset-0 bg-honeycomb opacity-20" />
      <div className="container-page relative grid gap-10 py-12 md:grid-cols-2 md:py-16 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <div className="inline-block rounded-2xl bg-white p-3 shadow-soft">
            <Logo size={48} />
          </div>
          <p className="max-w-sm text-base leading-relaxed text-white/70">
            {footerText}
          </p>
          <a
            href={facebookUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[#1877F2]"
          >
            <FacebookIcon className="size-4" />
            Facebook পেজে যান
          </a>
        </div>

        <div className="lg:col-span-2">
          <h3 className="mb-3 text-base font-bold text-white">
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
          <h3 className="mb-3 text-base font-bold text-white">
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
          <h3 className="text-base font-bold text-white">{t("nav.contact")}</h3>
          <ul className="space-y-3 text-base leading-relaxed text-white/70">
            <li className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10">
                <Phone className="size-4 text-brand-mango" />
              </span>
              <a href={`tel:${phone}`} className="hover:text-brand-mango">
                {phone}
              </a>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10">
                <Mail className="size-4 text-brand-mango" />
              </span>
              <span className="break-all">{email}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10">
                <MapPin className="size-4 text-brand-mango" />
              </span>
              <span>{address}</span>
            </li>
          </ul>

          <div>
            <p className="mb-2 text-sm font-semibold text-white/80">
              গ্রহণযোগ্য পেমেন্ট:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#E2136E] px-3 py-1.5 text-sm font-bold text-white">
                bKash
              </span>
              <span className="rounded-lg bg-secondary px-3 py-1.5 text-sm font-bold text-white">
                Cash on Delivery
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-page py-5 text-center text-sm leading-relaxed text-white/60">
          © {new Date().getFullYear()} Mishtibag (মিষ্টিব্যাগ) — Pure Goodness,
          Naturally Yours. সর্বস্বত্ব সংরক্ষিত।
        </div>
      </div>
    </footer>
  );
}
