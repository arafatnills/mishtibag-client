"use client";

import { Phone, Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSiteSettings } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/bn";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { cn } from "@/lib/utils";
import { useCartStore, useCartTotals } from "@/stores/cart.store";
import Logo from "../Logo";
import { MobileMenu } from "./MobileMenu";
import { navLinks } from "./navLinks";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { itemCount } = useCartTotals();
  const { t, formatNumber } = useTranslation();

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

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const setCartOpen = useCartStore((s) => s.setOpen);
  const { data } = useSiteSettings();
  const phone = data?.data?.phone || "01700000000";

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    if (q) {
      trackMetaEvent("Search", { search_string: q });
    }
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  const searchForm = (
    <form onSubmit={handleSearch} className="relative flex w-full items-center">
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t("nav.searchPlaceholder")}
        aria-label={t("nav.searchPlaceholder")}
        className="h-10 rounded-full border-border bg-muted pr-11 pl-4 text-base shadow-none sm:h-10 sm:text-sm"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-1 flex size-8 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-brand-red-dark"
      >
        <Search className="size-4" />
      </button>
    </form>
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-all duration-200",
        scrolled
          ? "border-border bg-white/85 shadow-soft backdrop-blur-md"
          : "border-transparent bg-white",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-[88rem] items-center gap-3 px-4 sm:px-6 lg:h-[4.5rem] lg:px-8">
        <div className="flex items-center gap-1.5">
          <MobileMenu phone={phone} />
          <Logo size={42} showTagline={false} showWordmark={false} />
        </div>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary"
          className="hidden flex-1 items-center justify-center gap-1 xl:flex"
        >
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-2 text-sm leading-relaxed font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-brand-red-tint font-semibold text-primary"
                    : "text-foreground/80 hover:bg-muted hover:text-primary",
                )}
              >
                {navKeyByHref[item.href]
                  ? t(navKeyByHref[item.href])
                  : item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="hidden w-60 md:block xl:hidden 2xl:block">
            {searchForm}
          </div>
          <LanguageToggle className="hidden sm:inline-flex" />
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="hidden rounded-full xl:inline-flex 2xl:hidden"
          >
            <Link href="/shop" aria-label="Search products">
              <Search className="size-5" />
            </Link>
          </Button>

          <a
            href={`tel:${phone}`}
            title={phone}
            className="hidden items-center gap-2 rounded-full bg-brand-green-tint px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-secondary transition-colors hover:bg-secondary hover:text-white sm:inline-flex"
          >
            <Phone className="size-4 shrink-0" />
            <span className="hidden lg:inline xl:hidden 2xl:inline">
              {phone}
            </span>
          </a>

          <Button
            variant="outline"
            onClick={() => setCartOpen(true)}
            className="relative gap-2 rounded-full border-border px-3.5 sm:px-4"
            aria-label={t("nav.cart")}
          >
            <ShoppingBag className="size-5 text-primary" />
            <span className="hidden sm:inline">{t("nav.cart")}</span>
            {mounted && itemCount > 0 && (
              <Badge
                key={itemCount}
                className="animate-badge-pop absolute -top-1.5 -right-1.5 min-h-5 min-w-5 justify-center px-1.5 py-0 text-xs shadow-sm"
              >
                {formatNumber(itemCount)}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* Mobile search */}
      <div className="px-4 pb-3 sm:px-6 md:hidden">{searchForm}</div>
    </header>
  );
}
