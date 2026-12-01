"use client";

import { ArrowUp, MessageCircle, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { useSiteSettings } from "@/hooks";

export default function FloatingActions() {
  const { data } = useSiteSettings();
  const [showTop, setShowTop] = useState(false);

  const phone = data?.data?.phone || "01700000000";
  const whatsapp = (data?.data?.whatsapp || "8801700000000").replace(/\D/g, "");

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 360);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const base =
    "flex size-12 items-center justify-center rounded-full text-white shadow-lift transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0";

  return (
    <div className="no-print fixed right-4 bottom-20 z-30 flex flex-col items-end gap-3 lg:right-6 lg:bottom-6">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`flex size-11 items-center justify-center rounded-full border border-border bg-white text-foreground shadow-soft transition-all duration-200 hover:bg-muted ${
          showTop
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0"
        }`}
        aria-label="Back to top"
        tabIndex={showTop ? 0 : -1}
      >
        <ArrowUp className="size-5" />
      </button>
      <a
        href={`tel:${phone}`}
        className={`${base} bg-primary hover:bg-brand-red-dark`}
        aria-label="Call Mishtibag"
        title="কল করুন"
      >
        <Phone className="size-5" />
      </a>
      <a
        href={`https://wa.me/${whatsapp}`}
        target="_blank"
        rel="noreferrer"
        className={`${base} size-14 bg-[#128C4A] hover:bg-[#0E7A40]`}
        aria-label="WhatsApp Mishtibag"
        title="WhatsApp-এ মেসেজ দিন"
      >
        <MessageCircle className="size-6" />
      </a>
    </div>
  );
}
