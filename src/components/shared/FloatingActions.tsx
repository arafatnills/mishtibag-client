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
    "flex size-11 items-center justify-center rounded-full border border-border bg-white text-primary shadow-float transition-colors duration-200 hover:border-primary hover:bg-brand-green-tint";

  return (
    <div className="no-print fixed right-4 bottom-5 z-30 flex flex-col items-end gap-2.5 lg:right-6 lg:bottom-6">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`${base} text-foreground ${
          showTop
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0"
        }`}
        aria-label="Back to top"
        tabIndex={showTop ? 0 : -1}
      >
        <ArrowUp className="size-5" strokeWidth={1.75} />
      </button>
      <a
        href={`tel:${phone}`}
        className={base}
        aria-label="Call Mishtibag"
        title="কল করুন"
      >
        <Phone className="size-5" strokeWidth={1.75} />
      </a>
      <a
        href={`https://wa.me/${whatsapp}`}
        target="_blank"
        rel="noreferrer"
        className="flex size-12 items-center justify-center rounded-full bg-primary text-white shadow-float transition-colors duration-200 hover:bg-brand-green-dark"
        aria-label="WhatsApp Mishtibag"
        title="WhatsApp-এ মেসেজ দিন"
      >
        <MessageCircle className="size-5" strokeWidth={1.75} />
      </a>
    </div>
  );
}
