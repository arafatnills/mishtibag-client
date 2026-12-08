"use client";

import { Search, ShoppingBag } from "lucide-react";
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
      <div className="container-page flex h-16 items-center gap-3 lg:h-18">
        <div className="flex items-center gap-1.5">
          <MobileMenu phone={phone} />
          <Logo size={38} showTagline={false} />
        </div>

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
                  "shrink-0 rounded-full px-3 py-1.5 text-sm leading-relaxed font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-brand-mint font-semibold text-primary"
                    : "text-foreground/80 hover:bg-brand-green-tint hover:text-primary",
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
          <div className="hidden w-52 md:block xl:hidden 2xl:block">
            {searchForm}
          </div>
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="hidden rounded-xl xl:inline-flex 2xl:hidden"
          >
            <Link href="/shop" aria-label="Search products">
              <Search className="size-5" strokeWidth={1.75} />
            </Link>
          </Button>

          <LanguageToggle className="hidden sm:inline-flex" />

          <Button
            variant="outline"
            onClick={() => setCartOpen(true)}
            className="relative min-h-11 gap-2 rounded-xl border-border px-3 text-foreground hover:border-primary hover:bg-brand-green-tint hover:text-primary sm:px-3.5"
            aria-label={t("nav.cart")}
          >
            <ShoppingBag className="size-5 text-primary" strokeWidth={1.75} />
            <span className="hidden text-sm font-semibold sm:inline">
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

      <div className="border-t border-border/60 px-4 py-2.5 sm:px-6 md:hidden">
        {searchForm}
      </div>
    </header>
  );
}
