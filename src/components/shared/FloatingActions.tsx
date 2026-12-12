"use client";

import { ArrowUp, MessageCircle, Phone } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSiteSettings } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useSiteConfig } from "@/providers/site-config.provider";

function formatWhatsappDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) {
    return `88${digits}`;
  }
  return digits || "8801700000000";
}

export default function FloatingActions() {
  const pathname = usePathname();
  const { lang } = useTranslation();
  const { data } = useSiteSettings();
  const { config } = useSiteConfig();
  const [showTop, setShowTop] = useState(false);
  const [hasOpenModal, setHasOpenModal] = useState(false);
  const [waHref, setWaHref] = useState(() => {
    const fallbackWa = formatWhatsappDigits(
      data?.data?.whatsapp ||
        config.whatsappNumber ||
        data?.data?.phone ||
        config.phone ||
        "8801700000000",
    );
    return `https://wa.me/${fallbackWa}`;
  });

  const phone = (data?.data?.phone || config.phone || "01700000000").trim();
  const whatsappDigits = formatWhatsappDigits(
    data?.data?.whatsapp ||
      config.whatsappNumber ||
      data?.data?.phone ||
      config.phone ||
      "8801700000000",
  );
  const shopNameBn = config.shopName || "মিষ্টিব্যাগ";
  const shopNameEn = config.shopNameEn || "Mishtibag";

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 360);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Hide floating buttons whenever a Radix Dialog, Sheet, or AlertDialog is open
  useEffect(() => {
    if (typeof document === "undefined") return;
    const checkModal = () => {
      const open =
        document.body.hasAttribute("data-scroll-locked") ||
        Boolean(
          document.querySelector(
            '[data-slot="dialog-content"], [data-slot="sheet-content"], [data-slot="alert-dialog-content"]',
          ),
        );
      setHasOpenModal(open);
    };
    checkModal();
    const observer = new MutationObserver(checkModal);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-scroll-locked"],
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, []);

  // Build prefilled WhatsApp message (includes product title + URL on product pages)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isProductPage = pathname.startsWith("/products/");
    const productHeading = isProductPage
      ? document.querySelector("h1")?.textContent?.trim()
      : "";
    const message =
      isProductPage && productHeading
        ? lang === "en"
          ? `Assalamu Alaikum, I would like to order "${productHeading}". Link: ${window.location.href}`
          : `আসসালামু আলাইকুম, আমি "${productHeading}" পণ্যটি সম্পর্কে জানতে / অর্ডার করতে চাই। লিংক: ${window.location.href}`
        : lang === "en"
          ? `Assalamu Alaikum, I want to know about ${shopNameEn} products.`
          : `আসসালামু আলাইকুম, আমি ${shopNameBn} এর পণ্য সম্পর্কে জানতে চাই।`;

    setWaHref(
      `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(message)}`,
    );
  }, [pathname, lang, whatsappDigits, shopNameEn, shopNameBn]);

  const hiddenByRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/checkout");

  if (hiddenByRoute || hasOpenModal) {
    return null;
  }

  const circleBase =
    "flex size-11 items-center justify-center rounded-full border border-border bg-white text-primary shadow-float transition-colors duration-150 hover:border-primary hover:bg-brand-green-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

  return (
    <div
      style={{
        bottom:
          "calc(var(--bottom-bar-height, 0px) + env(safe-area-inset-bottom, 0px) + 16px)",
      }}
      className="no-print fixed right-4 z-(--z-floating) flex flex-col items-end gap-2 lg:right-6"
    >
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={cn(
          circleBase,
          "hide-on-short-viewport text-foreground",
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none hidden",
        )}
        aria-label={lang === "en" ? "Back to top" : "উপরে ফিরে যান"}
        title={lang === "en" ? "Back to top" : "উপরে যান"}
      >
        <ArrowUp className="size-5" strokeWidth={1.75} />
      </button>
      <a
        href={`tel:${phone}`}
        className={circleBase}
        aria-label={lang === "en" ? "Call Mishtibag" : "মিষ্টিব্যাগে কল করুন"}
        title={lang === "en" ? "Call" : "কল করুন"}
      >
        <Phone className="size-5" strokeWidth={1.75} />
      </a>
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="flex size-11 items-center justify-center rounded-full bg-primary text-white shadow-float transition-colors duration-150 hover:bg-brand-green-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        aria-label={
          lang === "en" ? "Message on WhatsApp" : "হোয়াটসঅ্যাপে মেসেজ দিন"
        }
        title={lang === "en" ? "WhatsApp" : "WhatsApp-এ মেসেজ দিন"}
      >
        <MessageCircle className="size-5" strokeWidth={1.75} />
      </a>
    </div>
  );
}
