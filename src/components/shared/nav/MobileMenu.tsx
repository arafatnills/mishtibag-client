"use client";

import {
  Gift,
  House,
  Mail,
  Menu,
  PackageSearch,
  Phone,
  Store,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useTranslation } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/bn";
import { cn } from "@/lib/utils";
import Logo from "../Logo";
import { navLinks } from "./navLinks";

const iconFor = (href: string) => {
  if (href === "/") return House;
  if (href === "/shop") return Store;
  if (href === "/offers") return Gift;
  if (href === "/track-order") return PackageSearch;
  if (href === "/contact") return Mail;
  return Tag;
};

export function MobileMenu({ phone }: { phone: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useTranslation();

  const navKeyByHref: Record<string, TranslationKey> = {
    "/": "nav.home",
    "/shop": "nav.shop",
    "/categories/mango": "nav.mango",
    "/categories/khejur-gur": "nav.gur",
    "/categories/modhu": "nav.honey",
    "/offers": "nav.offers",
    "/track-order": "nav.trackOrder",
    "/contact": "nav.contact",
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full xl:hidden"
          aria-label="মেনু খুলুন"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[85%] max-w-sm gap-0 bg-white p-0">
        <SheetHeader className="border-b border-border bg-brand-green-tint p-5">
          <SheetTitle className="text-left">
            <Logo size={44} />
          </SheetTitle>
          <SheetDescription className="sr-only">
            Mishtibag navigation menu
          </SheetDescription>
        </SheetHeader>
        <nav
          aria-label="Mobile menu"
          className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
        >
          {navLinks.map((item) => {
            const Icon = iconFor(item.href);
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-3 text-base leading-relaxed font-medium transition-colors",
                  active
                    ? "bg-brand-mint font-semibold text-primary"
                    : "text-foreground hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-lg border border-border/60",
                    active
                      ? "bg-white text-primary"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <Icon className="size-[1.125rem]" strokeWidth={1.75} />
                </span>
                {navKeyByHref[item.href]
                  ? t(navKeyByHref[item.href])
                  : item.label}
              </Link>
            );
          })}
          <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-muted/50 px-3.5 py-2.5">
            <span className="text-sm font-medium">Language</span>
            <LanguageToggle />
          </div>
        </nav>
        {phone && (
          <div className="border-t border-border bg-brand-green-tint p-4">
            <Button asChild variant="outline" size="lg" className="w-full">
              <a href={`tel:${phone}`}>
                <Phone strokeWidth={1.75} />
                {t("common.call")}: {phone}
              </a>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
