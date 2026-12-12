"use client";

import { Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { useSearchSuggestions } from "@/hooks/catalog.hook";
import { useDebouncedValue } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { cn } from "@/lib/utils";
import { useFeatureFlag } from "@/providers/site-config.provider";

export function SearchAutocomplete({
  compactDesktop = false,
  onNavigate,
  inputClassName,
  enterKeyHint,
}: {
  compactDesktop?: boolean;
  onNavigate?: () => void;
  inputClassName?: string;
  enterKeyHint?:
    | "search"
    | "enter"
    | "done"
    | "go"
    | "next"
    | "previous"
    | "send";
}) {
  const router = useRouter();
  const { t, pick, formatPrice } = useTranslation();
  const recommendationsEnabled = useFeatureFlag("recommendations");

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const debouncedQuery = useDebouncedValue(query, 250);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const shouldFetch =
    recommendationsEnabled && debouncedQuery.trim().length >= 1;
  const { data: suggestRes, isFetching } = useSearchSuggestions(
    debouncedQuery,
    shouldFetch,
    8,
  );
  const suggestions = suggestRes?.data ?? [];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      trackMetaEvent("Search", { search_string: q });
    }
    setOpen(false);
    onNavigate?.();
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  const showDropdown =
    recommendationsEnabled && open && query.trim().length >= 1;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative",
        compactDesktop
          ? "w-44 transition-[width] duration-200 focus-within:w-64"
          : "w-full",
      )}
    >
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Input
          type="search"
          inputMode="search"
          enterKeyHint={enterKeyHint}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (recommendationsEnabled) setOpen(true);
          }}
          onFocus={() => {
            if (recommendationsEnabled && query.trim().length >= 1) {
              setOpen(true);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={t("nav.searchPlaceholder")}
          aria-label={t("nav.searchPlaceholder")}
          aria-expanded={showDropdown}
          autoComplete="off"
          className={cn(
            "h-11 rounded-xl border-border bg-white pr-11 pl-3.5 text-base md:h-10 md:text-sm",
            inputClassName,
          )}
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-1.5 flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-brand-mint hover:text-primary"
        >
          <Search className="size-4" strokeWidth={1.75} />
        </button>
      </form>

      {showDropdown && (
        <div
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1.5 max-h-80 overflow-y-auto rounded-xl border border-border bg-white shadow-lg"
        >
          {isFetching && suggestions.length === 0 ? (
            <div className="px-3.5 py-3 text-sm text-muted-foreground">
              {t("common.loading")}
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-3.5 py-3 text-sm text-muted-foreground">
              {t("recommendations.noSuggestions")}
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {suggestions.map((item) => {
                const name = pick(item.nameBn, item.nameEn);
                const catName = pick(item.categoryNameBn, item.categoryNameEn);
                return (
                  <li key={item.id}>
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => {
                        setOpen(false);
                        onNavigate?.();
                      }}
                      className="flex min-h-12 items-center gap-3 px-3 py-2 transition-colors hover:bg-brand-green-tint"
                    >
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-brand-green-tint">
                        <Image
                          src={optimizeImageUrl(item.imageUrl, 120)}
                          alt={name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {catName}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-primary">
                        {formatPrice(item.effectivePrice)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <Link
            href={`/shop?search=${encodeURIComponent(query.trim())}`}
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
            className="flex min-h-11 items-center justify-center border-t border-border bg-brand-green-tint/50 px-3 py-2 text-xs font-semibold text-primary hover:bg-brand-mint"
          >
            {t("recommendations.viewAllResults", { q: query.trim() })}
          </Link>
        </div>
      )}
    </div>
  );
}
