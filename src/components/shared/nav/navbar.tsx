"use client";

import { ChevronDown, Search, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { SearchAutocomplete } from "@/components/shared/SearchAutocomplete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  usePublicCategories,
  usePublicProducts,
  useSiteSettings,
} from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  useFeatureFlag,
  useSiteConfig,
} from "@/providers/site-config.provider";
import { useCartStore, useCartTotals } from "@/stores/cart.store";
import Logo from "../Logo";
import { MobileMenu } from "./MobileMenu";
import { fallbackCategoryLinks } from "./navLinks";

export default function Navbar() {
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const [tabletSearchOpen, setTabletSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { itemCount } = useCartTotals();
  const { t, pick, formatNumber } = useTranslation();
  const setCartOpen = useCartStore((s) => s.setOpen);

  const { data: settingsRes } = useSiteSettings();
  const { config: siteConfig } = useSiteConfig();
  const offersEnabled = useFeatureFlag("offers");
  const preOrderEnabled = useFeatureFlag("preOrder");
  const {
    data: categoriesRes,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = usePublicCategories();
  const { data: preOrderRes } = usePublicProducts({
    availability: "preorder",
    limit: 1,
  });

  const phone = settingsRes?.data?.phone || siteConfig.phone || "01700000000";
  const whatsappNumber =
    settingsRes?.data?.whatsapp || siteConfig.whatsappNumber || phone;
  const categories = categoriesRes?.data || [];
  const hasPreOrderProducts =
    (preOrderRes?.data?.length ?? 0) > 0 || (preOrderRes?.meta?.total ?? 0) > 0;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close menus cleanly on navigation
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      setCategoriesOpen(false);
      setTabletSearchOpen(false);
    }
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const clearHoverTimers = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleHoverEnter = (pointerType?: string) => {
    if (pointerType && pointerType !== "mouse") return;
    clearHoverTimers();
    openTimerRef.current = setTimeout(() => {
      setCategoriesOpen(true);
    }, 90);
  };

  const handleHoverLeave = (pointerType?: string) => {
    if (pointerType && pointerType !== "mouse") return;
    clearHoverTimers();
    closeTimerRef.current = setTimeout(() => {
      setCategoriesOpen(false);
    }, 140);
  };

  const isCategoryRouteActive = pathname.startsWith("/categories");

  const navLinkClass = (active: boolean) =>
    cn(
      "inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-sm leading-relaxed font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:px-3",
      active
        ? "bg-brand-mint font-semibold text-primary"
        : "text-foreground/85 hover:bg-brand-green-tint hover:text-primary",
    );

  const searchForm = (compactDesktop = false) => (
    <SearchAutocomplete
      compactDesktop={compactDesktop}
      onNavigate={() => setTabletSearchOpen(false)}
    />
  );

  return (
    <header
      data-slot="site-header"
      className="sticky top-0 z-(--z-sticky-header) w-full border-b border-border bg-white"
    >
      <div className="container-page flex h-16 items-center gap-2 lg:h-18 lg:gap-3">
        <div className="flex shrink-0 items-center gap-1.5">
          <MobileMenu
            phone={phone}
            whatsappNumber={whatsappNumber}
            categories={categories}
            hasPreOrderProducts={preOrderEnabled && hasPreOrderProducts}
          />
          <Logo size={38} showTagline={false} />
        </div>

        {/* Desktop & Tablet Primary Navigation (md and up) */}
        <nav
          aria-label="Primary"
          className="hidden flex-1 items-center justify-center gap-0.5 md:flex lg:gap-1"
        >
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={navLinkClass(pathname === "/")}
          >
            {t("nav.home")}
          </Link>

          <Link
            href="/shop"
            aria-current={pathname === "/shop" ? "page" : undefined}
            className={navLinkClass(pathname === "/shop")}
          >
            {t("nav.allProducts")}
          </Link>

          {/* Categories Dropdown (only dropdown in navbar) */}
          <DropdownMenu
            modal={false}
            open={categoriesOpen}
            onOpenChange={(next) => {
              clearHoverTimers();
              setCategoriesOpen(next);
            }}
          >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                onPointerEnter={(e) => handleHoverEnter(e.pointerType)}
                onPointerLeave={(e) => handleHoverLeave(e.pointerType)}
                className={navLinkClass(
                  isCategoryRouteActive || categoriesOpen,
                )}
              >
                <span>{t("nav.categories")}</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-150",
                    categoriesOpen && "rotate-180",
                  )}
                  strokeWidth={1.75}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              collisionPadding={8}
              onPointerEnter={(e) => handleHoverEnter(e.pointerType)}
              onPointerLeave={(e) => handleHoverLeave(e.pointerType)}
              className="w-auto min-w-56 max-h-[min(70dvh,28rem)]"
            >
              {isCategoriesLoading && categories.length === 0 ? (
                <div className="space-y-1.5 p-2">
                  <Skeleton className="h-8 w-full rounded-md" />
                  <Skeleton className="h-8 w-full rounded-md" />
                  <Skeleton className="h-8 w-4/5 rounded-md" />
                </div>
              ) : categories.length > 0 && !isCategoriesError ? (
                categories.map((cat) => {
                  const href = `/categories/${cat.slug}`;
                  const active = pathname.startsWith(href);
                  return (
                    <DropdownMenuItem key={cat.id} asChild>
                      <Link
                        href={href}
                        onClick={() => setCategoriesOpen(false)}
                        className={cn(
                          "min-h-11 w-full cursor-pointer justify-between gap-4 rounded-lg px-3 py-2 text-sm font-medium md:min-h-10",
                          active && "bg-brand-mint font-semibold text-primary",
                        )}
                      >
                        <span>{pick(cat.nameBn, cat.nameEn)}</span>
                        {cat._count && (
                          <span className="text-xs text-muted-foreground tabular-nums">
                            ({formatNumber(cat._count.products)})
                          </span>
                        )}
                      </Link>
                    </DropdownMenuItem>
                  );
                })
              ) : (
                fallbackCategoryLinks.map((cat) => {
                  const active = pathname.startsWith(cat.href);
                  return (
                    <DropdownMenuItem key={cat.href} asChild>
                      <Link
                        href={cat.href}
                        onClick={() => setCategoriesOpen(false)}
                        className={cn(
                          "min-h-11 w-full cursor-pointer rounded-lg px-3 py-2 text-sm font-medium md:min-h-10",
                          active && "bg-brand-mint font-semibold text-primary",
                        )}
                      >
                        {t(cat.labelKey)}
                      </Link>
                    </DropdownMenuItem>
                  );
                })
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {offersEnabled && (
            <Link
              href="/offers"
              aria-current={pathname.startsWith("/offers") ? "page" : undefined}
              className={navLinkClass(pathname.startsWith("/offers"))}
            >
              {t("nav.offers")}
            </Link>
          )}

          <Link
            href="/contact"
            aria-current={pathname.startsWith("/contact") ? "page" : undefined}
            className={navLinkClass(pathname.startsWith("/contact"))}
          >
            {t("nav.contact")}
          </Link>

          <Link
            href="/track-order"
            aria-current={
              pathname.startsWith("/track-order") ? "page" : undefined
            }
            className={navLinkClass(pathname.startsWith("/track-order"))}
          >
            {t("nav.trackOrder")}
          </Link>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Desktop compact expandable search */}
          <div className="hidden lg:block">{searchForm(true)}</div>

          {/* Tablet search icon toggle (md..lg) */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setTabletSearchOpen((v) => !v)}
            className="hidden min-h-10 min-w-10 rounded-xl md:inline-flex lg:hidden"
            aria-label="Search products"
            aria-expanded={tabletSearchOpen}
          >
            {tabletSearchOpen ? (
              <X className="size-5" strokeWidth={1.75} />
            ) : (
              <Search className="size-5" strokeWidth={1.75} />
            )}
          </Button>

          <LanguageToggle className="hidden sm:inline-flex" />

          <Button
            variant="outline"
            onClick={() => setCartOpen(true)}
            className="relative min-h-11 gap-2 rounded-xl border-border px-3 text-foreground hover:border-primary hover:bg-brand-green-tint hover:text-primary sm:px-3.5"
            aria-label={t("nav.cart")}
          >
            <ShoppingBag className="size-5 text-primary" strokeWidth={1.75} />
            <span className="hidden text-sm font-semibold xl:inline">
              {t("nav.cart")}
            </span>
            {mounted && itemCount > 0 && (
              <Badge
                key={itemCount}
                className="animate-badge-pop absolute -top-1.5 -right-1.5 min-h-5 min-w-5 justify-center px-1.5 py-0 text-xs"
              >
                {formatNumber(itemCount)}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* Tablet expandable search strip */}
      {tabletSearchOpen && (
        <div className="hidden border-t border-border/60 bg-white px-6 py-2.5 md:block lg:hidden">
          <div className="mx-auto max-w-md">{searchForm(false)}</div>
        </div>
      )}

      {/* Mobile inline search bar (keeps search reachable immediately below md) */}
      <div className="border-t border-border/60 px-4 py-2.5 sm:px-6 md:hidden">
        {searchForm(false)}
      </div>
    </header>
  );
}
