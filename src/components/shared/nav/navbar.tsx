"use client";

import { ChevronDown, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  usePublicCategories,
  usePublicProducts,
  useSiteSettings,
} from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { cn } from "@/lib/utils";
import { useCartStore, useCartTotals } from "@/stores/cart.store";
import Logo from "../Logo";
import { MobileMenu } from "./MobileMenu";
import { fallbackCategoryLinks, moreNavLinks } from "./navLinks";

type ActiveMenu = "categories" | "more" | null;

export default function Navbar() {
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [tabletSearchOpen, setTabletSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [openMenu, setOpenMenu] = useState<ActiveMenu>(null);

  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { itemCount } = useCartTotals();
  const { t, pick, formatNumber } = useTranslation();
  const setCartOpen = useCartStore((s) => s.setOpen);

  const { data: settingsRes } = useSiteSettings();
  const {
    data: categoriesRes,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = usePublicCategories();
  const { data: preOrderRes } = usePublicProducts({
    availability: "preorder",
    limit: 1,
  });

  const phone = settingsRes?.data?.phone || "01700000000";
  const whatsappNumber = settingsRes?.data?.whatsapp || phone;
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
      setOpenMenu(null);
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

  const handleHoverEnter = (
    menu: Exclude<ActiveMenu, null>,
    pointerType?: string,
  ) => {
    if (pointerType && pointerType !== "mouse") return;
    clearHoverTimers();
    if (openMenu && openMenu !== menu) {
      setOpenMenu(menu);
      return;
    }
    openTimerRef.current = setTimeout(() => {
      setOpenMenu(menu);
    }, 90);
  };

  const handleHoverLeave = (
    menu: Exclude<ActiveMenu, null>,
    pointerType?: string,
  ) => {
    if (pointerType && pointerType !== "mouse") return;
    clearHoverTimers();
    closeTimerRef.current = setTimeout(() => {
      setOpenMenu((prev) => (prev === menu ? null : prev));
    }, 140);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    if (q) {
      trackMetaEvent("Search", { search_string: q });
    }
    setTabletSearchOpen(false);
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  const isCategoryRouteActive =
    pathname === "/shop" || pathname.startsWith("/categories");
  const isMoreRouteActive = moreNavLinks.some((item) =>
    pathname.startsWith(item.href),
  );

  const navLinkClass = (active: boolean) =>
    cn(
      "inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm leading-relaxed font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
      active
        ? "bg-brand-mint font-semibold text-primary"
        : "text-foreground/85 hover:bg-brand-green-tint hover:text-primary",
    );

  const searchForm = (compactDesktop = false) => (
    <form
      onSubmit={handleSearch}
      className={cn(
        "relative flex items-center",
        compactDesktop
          ? "w-44 transition-[width] duration-200 focus-within:w-60"
          : "w-full",
      )}
    >
      <Input
        type="search"
        inputMode="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t("nav.searchPlaceholder")}
        aria-label={t("nav.searchPlaceholder")}
        className="h-11 rounded-xl border-border bg-white pr-11 pl-3.5 text-base md:h-10 md:text-sm"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-1.5 flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-brand-mint hover:text-primary"
      >
        <Search className="size-4" strokeWidth={1.75} />
      </button>
    </form>
  );

  return (
    <header className="sticky top-0 z-(--z-sticky-header) w-full border-b border-border bg-white">
      <div className="container-page flex h-16 items-center gap-2 lg:h-18 lg:gap-3">
        <div className="flex shrink-0 items-center gap-1.5">
          <MobileMenu
            phone={phone}
            whatsappNumber={whatsappNumber}
            categories={categories}
            hasPreOrderProducts={hasPreOrderProducts}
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

          {/* Categories Dropdown */}
          <DropdownMenu
            modal={false}
            open={openMenu === "categories"}
            onOpenChange={(next) => {
              clearHoverTimers();
              setOpenMenu(next ? "categories" : null);
            }}
          >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                onPointerEnter={(e) =>
                  handleHoverEnter("categories", e.pointerType)
                }
                onPointerLeave={(e) =>
                  handleHoverLeave("categories", e.pointerType)
                }
                className={navLinkClass(
                  isCategoryRouteActive || openMenu === "categories",
                )}
              >
                <span>{t("nav.categories")}</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-150",
                    openMenu === "categories" && "rotate-180",
                  )}
                  strokeWidth={1.75}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              collisionPadding={8}
              onPointerEnter={(e) =>
                handleHoverEnter("categories", e.pointerType)
              }
              onPointerLeave={(e) =>
                handleHoverLeave("categories", e.pointerType)
              }
              className="w-auto min-w-56 max-h-[min(70dvh,28rem)]"
            >
              <DropdownMenuItem asChild>
                <Link
                  href="/shop"
                  onClick={() => setOpenMenu(null)}
                  className={cn(
                    "min-h-11 w-full cursor-pointer justify-between rounded-lg px-3 py-2 text-sm font-medium md:min-h-10",
                    pathname === "/shop" &&
                      "bg-brand-mint font-semibold text-primary",
                  )}
                >
                  <span>{t("nav.allProducts")}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />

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
                        onClick={() => setOpenMenu(null)}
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
                        onClick={() => setOpenMenu(null)}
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

              {hasPreOrderProducts && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link
                      href="/shop?availability=preorder"
                      onClick={() => setOpenMenu(null)}
                      className="min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg bg-[#FEF6E6]/70 px-3 py-2 text-sm font-semibold text-[#9A6506] hover:bg-[#FEF6E6] focus:bg-[#FEF6E6] md:min-h-10"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="size-3.5" strokeWidth={1.75} />
                        {t("nav.preOrder")}
                      </span>
                    </Link>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <Link
            href="/offers"
            aria-current={pathname.startsWith("/offers") ? "page" : undefined}
            className={navLinkClass(pathname.startsWith("/offers"))}
          >
            {t("nav.offers")}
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

          {/* More Dropdown */}
          <DropdownMenu
            modal={false}
            open={openMenu === "more"}
            onOpenChange={(next) => {
              clearHoverTimers();
              setOpenMenu(next ? "more" : null);
            }}
          >
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                onPointerEnter={(e) => handleHoverEnter("more", e.pointerType)}
                onPointerLeave={(e) => handleHoverLeave("more", e.pointerType)}
                className={navLinkClass(
                  isMoreRouteActive || openMenu === "more",
                )}
              >
                <span>{t("nav.more")}</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-150",
                    openMenu === "more" && "rotate-180",
                  )}
                  strokeWidth={1.75}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              collisionPadding={8}
              onPointerEnter={(e) => handleHoverEnter("more", e.pointerType)}
              onPointerLeave={(e) => handleHoverLeave("more", e.pointerType)}
              className="w-auto min-w-52 max-h-[min(70dvh,28rem)]"
            >
              {moreNavLinks.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <DropdownMenuItem key={item.href} asChild>
                    <Link
                      href={item.href}
                      onClick={() => setOpenMenu(null)}
                      className={cn(
                        "min-h-11 w-full cursor-pointer rounded-lg px-3 py-2 text-sm font-medium md:min-h-10",
                        active && "bg-brand-mint font-semibold text-primary",
                      )}
                    >
                      {t(item.labelKey)}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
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
