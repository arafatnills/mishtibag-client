"use client";

import { PackageSearch, Search, SlidersHorizontal, X } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import PageHero from "@/components/shared/PageHero";
import ProductCard from "@/components/shared/ProductCard";
import { RecentlyViewedSection } from "@/components/shared/RecentlyViewedSection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicCategories, usePublicProducts } from "@/hooks";
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { toBanglaDigits } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { cn } from "@/lib/utils";

function ShopContent() {
  const { t, pick } = useTranslation();
  const { getParam, getEnumParam, getNumParam, setParams, clearParams } =
    useUrlFilters();

  const urlSearch = getParam("search", "");
  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 400);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      const trimmed = debouncedSearch.trim();
      if (trimmed) {
        trackMetaEvent("Search", { search_string: trimmed });
      }
      setParams({ search: debouncedSearch });
    }
  }, [debouncedSearch, urlSearch, setParams]);

  const category = getParam("category", "");
  const minPrice = getParam("minPrice", "");
  const maxPrice = getParam("maxPrice", "");
  const inStock = getParam("inStock", "") === "true";
  const hasOffer = getParam("hasOffer", "") === "true";
  const availability = getEnumParam<
    "all" | "available" | "preorder" | "comingsoon" | "outofseason"
  >(
    "availability",
    ["all", "available", "preorder", "comingsoon", "outofseason"],
    "all",
  );
  const sort = getEnumParam<"newest" | "price_asc" | "price_desc" | "popular">(
    "sort",
    ["newest", "price_asc", "price_desc", "popular"],
    "newest",
  );
  const page = getNumParam("page", 1, 1, 1000);
  const [filterOpen, setFilterOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const listTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const search = urlSearch;
  const setSearch = (v: string) => setSearchInput(v);
  const setCategory = (v: string) => setParams({ category: v });
  const setMinPrice = (v: string) => setParams({ minPrice: v });
  const setMaxPrice = (v: string) => setParams({ maxPrice: v });
  const setInStock = (v: boolean) => setParams({ inStock: v ? "true" : "" });
  const setHasOffer = (v: boolean) => setParams({ hasOffer: v ? "true" : "" });
  const setAvailability = (
    v: "all" | "available" | "preorder" | "comingsoon" | "outofseason",
  ) => setParams({ availability: v }, { defaults: { availability: "all" } });
  const setSort = (v: "newest" | "price_asc" | "price_desc" | "popular") =>
    setParams({ sort: v }, { defaults: { sort: "newest" } });

  const { data: categoriesRes } = usePublicCategories();
  const categories = mounted ? categoriesRes?.data || [] : [];

  const { data: productsRes, isLoading: isProductsLoading } = usePublicProducts(
    {
      search: search.trim() || undefined,
      category: category || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      inStock: inStock || undefined,
      hasOffer: hasOffer || undefined,
      availability: availability !== "all" ? availability : undefined,
      sort,
      page,
      limit: PAGINATION_LIMITS.SHOP_PRODUCTS,
    },
  );

  const isLoading = !mounted || isProductsLoading;
  const products = mounted ? productsRes?.data || [] : [];
  const meta = mounted ? productsRes?.meta : undefined;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  const activeFilterCount =
    (category ? 1 : 0) +
    (minPrice || maxPrice ? 1 : 0) +
    (inStock ? 1 : 0) +
    (hasOffer ? 1 : 0) +
    (availability !== "all" ? 1 : 0);

  const clearFilters = () => {
    setSearchInput("");
    clearParams();
  };

  const filterFields = (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label className="text-sm font-bold">{t("admin.nav.categories")}</Label>
        <div className="flex flex-col gap-1.5">
          {[
            {
              id: "all",
              slug: "",
              nameBn: t("shop.allCategories"),
              nameEn: "",
            },
            ...categories,
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
              }}
              className={cn(
                "rounded-xl border px-3.5 py-2.5 text-left text-base leading-relaxed font-medium transition-colors",
                category === cat.slug
                  ? "border-primary bg-brand-mint font-semibold text-primary"
                  : "border-border bg-white text-foreground hover:border-primary/50 hover:bg-brand-green-tint hover:text-primary",
              )}
            >
              {pick(cat.nameBn, cat.nameEn)}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-bold">দাম (৳)</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            inputMode="numeric"
            placeholder="সর্বনিম্ন"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
            }}
          />
          <Input
            type="number"
            inputMode="numeric"
            placeholder="সর্বোচ্চ"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
            }}
          />
        </div>
      </div>

      <div className="space-y-3">
        <label
          htmlFor="inStock"
          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border bg-white px-3.5 py-2.5"
        >
          <Checkbox
            id="inStock"
            checked={inStock}
            onCheckedChange={(v) => {
              setInStock(Boolean(v));
            }}
          />
          <span className="text-base leading-relaxed">শুধুমাত্র স্টকে আছে</span>
        </label>
        <label
          htmlFor="hasOffer"
          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border bg-white px-3.5 py-2.5"
        >
          <Checkbox
            id="hasOffer"
            checked={hasOffer}
            onCheckedChange={(v) => {
              setHasOffer(Boolean(v));
            }}
          />
          <span className="text-base leading-relaxed">অফারযুক্ত পণ্য</span>
        </label>
      </div>
    </div>
  );

  return (
    <>
      <PageHero
        title="সব পণ্য"
        eyebrow="Shop"
        description="বাছাইকৃত খাঁটি আম, খেজুরের গুড় ও প্রাকৃতিক মধু — সরাসরি উৎস থেকে।"
        crumbs={[{ label: "হোম", href: "/" }, { label: "সব পণ্য" }]}
      />

      <div
        ref={listTopRef}
        className="container-page scroll-mt-20 py-8 md:py-12"
      >
        {/* Toolbar */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <Input
                value={searchInput}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("shop.searchPlaceholder")}
                aria-label={t("shop.searchPlaceholder")}
                className="pl-10"
              />
            </div>
            <div className="flex gap-3">
              <Select
                value={sort}
                onValueChange={(v) => {
                  setSort(v as typeof sort);
                }}
              >
                <SelectTrigger className="flex-1 sm:w-52 sm:flex-none">
                  <SelectValue placeholder="সাজান (Sort)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">নতুন পণ্য আগে</SelectItem>
                  <SelectItem value="popular">সবচেয়ে জনপ্রিয়</SelectItem>
                  <SelectItem value="price_asc">দাম: কম থেকে বেশি</SelectItem>
                  <SelectItem value="price_desc">দাম: বেশি থেকে কম</SelectItem>
                </SelectContent>
              </Select>

              <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden">
                    <SlidersHorizontal strokeWidth={1.75} />
                    ফিল্টার
                    {activeFilterCount > 0 && (
                      <Badge className="ml-0.5 min-h-5 min-w-5 justify-center px-1.5 py-0">
                        {toBanglaDigits(activeFilterCount)}
                      </Badge>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-[88%] max-w-sm gap-0 bg-brand-green-tint p-0"
                >
                  <SheetHeader className="border-b border-border bg-white p-5">
                    <SheetTitle className="text-lg font-bold">ফিল্টার</SheetTitle>
                    <SheetDescription className="sr-only">
                      Product filters
                    </SheetDescription>
                  </SheetHeader>
                  <div className="flex-1 overflow-y-auto p-5">
                    {filterFields}
                  </div>
                  <SheetFooter className="grid grid-cols-2 gap-3 border-t border-border bg-white p-4">
                    <Button variant="outline" onClick={clearFilters}>
                      রিসেট
                    </Button>
                    <Button onClick={() => setFilterOpen(false)}>
                      পণ্য দেখুন
                    </Button>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Category chips */}
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {[{ id: "all", slug: "", nameBn: "সব" }, ...categories].map(
              (cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.slug);
                  }}
                  className={cn(
                    "min-h-10 shrink-0 rounded-full border px-4 py-1.5 text-sm leading-relaxed font-semibold transition-colors",
                    category === cat.slug
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-white text-foreground hover:border-primary hover:bg-brand-green-tint hover:text-primary",
                  )}
                >
                  {cat.nameBn}
                </button>
              ),
            )}
          </div>

          {/* Availability chips */}
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {(
              [
                { value: "all", label: t("availability.filter.all") },
                {
                  value: "available",
                  label: t("availability.filter.available"),
                },
                { value: "preorder", label: t("availability.filter.preorder") },
              ] as const
            ).map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() => setAvailability(chip.value)}
                className={cn(
                  "min-h-10 shrink-0 rounded-full border px-4 py-1.5 text-sm leading-relaxed font-semibold transition-colors",
                  availability === chip.value
                    ? "border-primary bg-brand-mint text-primary"
                    : "border-border bg-white text-foreground hover:border-primary hover:bg-brand-green-tint hover:text-primary",
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Active filter chips */}
          {(activeFilterCount > 0 || search.trim()) && (
            <div className="flex flex-wrap items-center gap-2">
              {availability !== "all" && (
                <button
                  type="button"
                  onClick={() => setAvailability("all")}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-brand-green-tint px-3 py-1 text-xs font-medium text-foreground hover:border-primary"
                >
                  {availability === "preorder"
                    ? t("availability.filter.preorder")
                    : availability === "available"
                      ? t("availability.filter.available")
                      : availability}
                  <X className="size-3.5" strokeWidth={1.75} />
                </button>
              )}
              {search.trim() && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-brand-green-tint px-3 py-1 text-xs font-medium text-foreground hover:border-primary"
                >
                  খোঁজ: {search.trim()}
                  <X className="size-3.5" strokeWidth={1.75} />
                </button>
              )}
              {category && (
                <button
                  type="button"
                  onClick={() => setCategory("")}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-brand-green-tint px-3 py-1 text-xs font-medium text-foreground hover:border-primary"
                >
                  {categories.find((c) => c.slug === category)?.nameBn ||
                    category}
                  <X className="size-3.5" strokeWidth={1.75} />
                </button>
              )}
              {(minPrice || maxPrice) && (
                <button
                  type="button"
                  onClick={() => setParams({ minPrice: "", maxPrice: "" })}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-brand-green-tint px-3 py-1 text-xs font-medium text-foreground hover:border-primary"
                >
                  দাম: {minPrice || "০"} – {maxPrice || "∞"}
                  <X className="size-3.5" strokeWidth={1.75} />
                </button>
              )}
              {inStock && (
                <button
                  type="button"
                  onClick={() => setInStock(false)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-brand-green-tint px-3 py-1 text-xs font-medium text-foreground hover:border-primary"
                >
                  স্টকে আছে
                  <X className="size-3.5" strokeWidth={1.75} />
                </button>
              )}
              {hasOffer && (
                <button
                  type="button"
                  onClick={() => setHasOffer(false)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-brand-green-tint px-3 py-1 text-xs font-medium text-foreground hover:border-primary"
                >
                  অফারযুক্ত
                  <X className="size-3.5" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-primary hover:underline"
              >
                সব রিসেট করুন
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Desktop filters */}
          <aside className="hidden h-fit space-y-5 rounded-card border border-border bg-brand-green-tint p-5 lg:sticky lg:top-24 lg:col-span-3 lg:block">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <SlidersHorizontal
                  className="size-4 text-primary"
                  strokeWidth={1.75}
                />
                ফিল্টার
              </h2>
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                <X className="size-3.5" strokeWidth={1.75} /> রিসেট
              </button>
            </div>
            {filterFields}
          </aside>

          {/* Product grid */}
          <div className="space-y-8 lg:col-span-9">
            {meta && !isLoading && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                মোট {toBanglaDigits(meta.total)}টি পণ্য পাওয়া গেছে
              </p>
            )}
            {isLoading ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
                {["sk1", "sk2", "sk3", "sk4", "sk5", "sk6"].map((skKey) => (
                  <div
                    key={skKey}
                    className="flex flex-col overflow-hidden rounded-card border border-border bg-white"
                  >
                    <Skeleton className="aspect-square w-full rounded-none" />
                    <div className="space-y-2.5 p-3.5 sm:p-4">
                      <Skeleton className="h-5 w-4/5" />
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-6 w-1/2" />
                      <Skeleton className="h-4 w-1/4" />
                      <Skeleton className="h-9 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-border bg-brand-green-tint px-6 py-16 text-center">
                <span className="flex size-16 items-center justify-center rounded-full border border-border bg-white text-primary">
                  <PackageSearch className="size-8" strokeWidth={1.75} />
                </span>
                <div className="space-y-1">
                  <p className="text-xl leading-snug font-bold text-foreground">
                    কোনো পণ্য পাওয়া যায়নি
                  </p>
                  <p className="text-base leading-relaxed text-muted-foreground">
                    ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।
                  </p>
                </div>
                <Button onClick={clearFilters} variant="outline">
                  সব পণ্য দেখুন
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                <PaginationNav
                  page={meta?.page ?? page}
                  totalPages={meta?.totalPages ?? 0}
                  scrollTargetRef={listTopRef}
                />
              </>
            )}
          </div>
        </div>
      </div>
      <RecentlyViewedSection maxShow={4} />
    </>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10">
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
