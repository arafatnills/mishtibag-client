"use client";

import {
  Gift,
  House,
  Menu,
  MessageCircle,
  PackageSearch,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useTranslation } from "@/lib/i18n";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";
import Logo from "../Logo";
import { fallbackCategoryLinks, moreNavLinks } from "./navLinks";

interface MobileMenuProps {
  phone: string;
  whatsappNumber?: string;
  categories?: Category[];
  hasPreOrderProducts?: boolean;
}

export function MobileMenu({
  phone,
  whatsappNumber,
  categories = [],
  hasPreOrderProducts = false,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const router = useRouter();
  const { t, pick, formatNumber } = useTranslation();

  // Close sheet cleanly whenever route changes
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      setOpen(false);
    }
  }, [pathname]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      trackMetaEvent("Search", { search_string: q });
    }
    setOpen(false);
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  const whatsappDigits = (whatsappNumber || phone || "").replace(/\D/g, "");
  const waHref = whatsappDigits
    ? `https://wa.me/${
        whatsappDigits.startsWith("88") ? whatsappDigits : `88${whatsappDigits}`
      }`
    : "";

  const plainRowClass = (active: boolean) =>
    cn(
      "flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-base leading-relaxed font-medium transition-colors",
      active
        ? "bg-brand-mint font-semibold text-primary"
        : "text-foreground hover:bg-brand-green-tint",
    );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="min-h-11 min-w-11 rounded-full md:hidden"
          aria-label="মেনু খুলুন"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="flex h-screen supports-[height:100dvh]:h-dvh max-h-screen supports-[height:100dvh]:max-h-dvh w-[min(88vw,22rem)] max-w-full flex-col gap-0 bg-white p-0"
      >
        <SheetHeader className="shrink-0 border-b border-border bg-brand-green-tint px-5 py-4">
          <SheetTitle className="text-left">
            <Logo size={40} />
          </SheetTitle>
          <SheetDescription className="sr-only">
            Mishtibag navigation menu
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
          {/* Top Search Field inside Sheet */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex items-center"
          >
            <Input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("nav.searchPlaceholder")}
              aria-label={t("nav.searchPlaceholder")}
              className="h-11 rounded-xl border-border bg-white pr-11 pl-3.5 text-base"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1.5 flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-brand-mint hover:text-primary"
            >
              <Search className="size-4" strokeWidth={1.75} />
            </button>
          </form>

          {/* Accordion Groups: Categories & More */}
          <Accordion type="multiple" className="w-full space-y-2">
            <AccordionItem
              value="categories"
              className="overflow-hidden rounded-xl border border-border bg-white px-3.5"
            >
              <AccordionTrigger className="min-h-11 py-2.5 text-base font-semibold text-foreground hover:text-primary hover:no-underline">
                {t("nav.categories")}
              </AccordionTrigger>
              <AccordionContent className="pb-2">
                <div className="flex flex-col gap-1">
                  {categories.length > 0
                    ? categories.map((cat) => {
                        const href = `/categories/${cat.slug}`;
                        return (
                          <Link
                            key={cat.id}
                            href={href}
                            onClick={() => setOpen(false)}
                            className={cn(
                              plainRowClass(pathname.startsWith(href)),
                              "justify-between",
                            )}
                          >
                            <span>{pick(cat.nameBn, cat.nameEn)}</span>
                            {cat._count && (
                              <span className="text-xs text-muted-foreground tabular-nums">
                                ({formatNumber(cat._count.products)})
                              </span>
                            )}
                          </Link>
                        );
                      })
                    : fallbackCategoryLinks.map((cat) => (
                        <Link
                          key={cat.href}
                          href={cat.href}
                          onClick={() => setOpen(false)}
                          className={plainRowClass(
                            pathname.startsWith(cat.href),
                          )}
                        >
                          {t(cat.labelKey)}
                        </Link>
                      ))}
                  {hasPreOrderProducts && (
                    <Link
                      href="/shop?availability=preorder"
                      onClick={() => setOpen(false)}
                      className="flex min-h-11 items-center gap-2 rounded-xl bg-[#FEF6E6]/80 px-3.5 py-2.5 text-base font-semibold text-[#9A6506]"
                    >
                      <Sparkles className="size-4" strokeWidth={1.75} />
                      {t("nav.preOrder")}
                    </Link>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="more"
              className="overflow-hidden rounded-xl border border-border bg-white px-3.5"
            >
              <AccordionTrigger className="min-h-11 py-2.5 text-base font-semibold text-foreground hover:text-primary hover:no-underline">
                {t("nav.more")}
              </AccordionTrigger>
              <AccordionContent className="pb-2">
                <div className="flex flex-col gap-1">
                  {moreNavLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={plainRowClass(pathname.startsWith(item.href))}
                    >
                      {t(item.labelKey)}
                    </Link>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* Plain Top-level Links: Home, All Products, Offers, Track Order */}
          <nav aria-label="Mobile menu" className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className={plainRowClass(pathname === "/")}
            >
              <House className="size-4 text-primary" strokeWidth={1.75} />
              {t("nav.home")}
            </Link>
            <Link
              href="/shop"
              onClick={() => setOpen(false)}
              className={plainRowClass(pathname === "/shop")}
            >
              <ShoppingBag className="size-4 text-primary" strokeWidth={1.75} />
              {t("nav.allProducts")}
            </Link>
            <Link
              href="/offers"
              onClick={() => setOpen(false)}
              className={plainRowClass(pathname.startsWith("/offers"))}
            >
              <Gift className="size-4 text-primary" strokeWidth={1.75} />
              {t("nav.offers")}
            </Link>
            <Link
              href="/track-order"
              onClick={() => setOpen(false)}
              className={plainRowClass(pathname.startsWith("/track-order"))}
            >
              <PackageSearch
                className="size-4 text-primary"
                strokeWidth={1.75}
              />
              {t("nav.trackOrder")}
            </Link>
          </nav>

          {/* Language Switch */}
          <div className="flex items-center justify-between rounded-xl border border-border bg-brand-green-tint px-3.5 py-2.5">
            <span className="text-sm font-medium text-foreground">
              Language / ভাষা
            </span>
            <LanguageToggle />
          </div>
        </div>

        {(phone || waHref) && (
          <div className="shrink-0 space-y-2 border-t border-border bg-brand-green-tint p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-2 gap-2">
              {phone && (
                <Button asChild variant="outline" size="default">
                  <a href={`tel:${phone}`}>
                    <Phone className="size-4" strokeWidth={1.75} />
                    {t("common.call")}
                  </a>
                </Button>
              )}
              {waHref && (
                <Button asChild variant="outline" size="default">
                  <a href={waHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" strokeWidth={1.75} />
                    {t("common.whatsapp")}
                  </a>
                </Button>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
