"use client";

import {
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import PageHero from "@/components/shared/PageHero";
import ProductCard from "@/components/shared/ProductCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const sort = getEnumParam<"newest" | "price_asc" | "price_desc" | "popular">(
    "sort",
    ["newest", "price_asc", "price_desc", "popular"],
    "newest",
  );
  const page = getNumParam("page", 1, 1, 1000);
  const [filterOpen, setFilterOpen] = useState(false);

  const search = urlSearch;
  const setSearch = (v: string) => setSearchInput(v);
  const setCategory = (v: string) => setParams({ category: v });
  const setMinPrice = (v: string) => setParams({ minPrice: v });
  const setMaxPrice = (v: string) => setParams({ maxPrice: v });
  const setInStock = (v: boolean) => setParams({ inStock: v ? "true" : "" });
  const setHasOffer = (v: boolean) => setParams({ hasOffer: v ? "true" : "" });
  const setSort = (v: "newest" | "price_asc" | "price_desc" | "popular") =>
    setParams({ sort: v }, { defaults: { sort: "newest" } });
  const setPage = (next: number | ((prev: number) => number)) => {
    const val = typeof next === "function" ? next(page) : next;
    setParams({ page: val });
  };

  const { data: categoriesRes } = usePublicCategories();
  const categories = categoriesRes?.data || [];

  const { data: productsRes, isLoading } = usePublicProducts({
    search: search.trim() || undefined,
    category: category || undefined,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    inStock: inStock || undefined,
    hasOffer: hasOffer || undefined,
    sort,
    page,
    limit: 12,
  });

  const products = productsRes?.data || [];
  const meta = productsRes?.meta;

  const activeFilterCount =
    (category ? 1 : 0) +
    (minPrice || maxPrice ? 1 : 0) +
    (inStock ? 1 : 0) +
    (hasOffer ? 1 : 0);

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
                "rounded-xl px-3.5 py-2.5 text-left text-base leading-relaxed font-medium transition-colors",
                category === cat.slug
                  ? "bg-primary text-white shadow-brand"
                  : "bg-white text-foreground ring-1 ring-border hover:bg-brand-red-tint hover:text-primary",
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
              setPage(1);
            }}
          />
          <Input
            type="number"
            inputMode="numeric"
            placeholder="সর্বোচ্চ"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="space-y-3">
        <label
          htmlFor="inStock"
          className="flex cursor-pointer items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-border"
        >
          <Checkbox
            id="inStock"
            checked={inStock}
            onCheckedChange={(v) => {
              setInStock(Boolean(v));
              setPage(1);
            }}
          />
          <span className="text-base leading-relaxed">শুধুমাত্র স্টকে আছে</span>
        </label>
        <label
          htmlFor="hasOffer"
          className="flex cursor-pointer items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-border"
        >
          <Checkbox
            id="hasOffer"
            checked={hasOffer}
            onCheckedChange={(v) => {
              setHasOffer(Boolean(v));
              setPage(1);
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

      <div className="container-page py-8 md:py-12">
        {/* Toolbar */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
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
                  setPage(1);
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
                    <SlidersHorizontal />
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
                  className="w-[88%] max-w-sm gap-0 bg-muted p-0"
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
                    setPage(1);
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-4 py-2 text-sm leading-relaxed font-semibold transition-colors",
                    category === cat.slug
                      ? "bg-primary text-white shadow-brand"
                      : "bg-white text-foreground ring-1 ring-border hover:bg-brand-red-tint hover:text-primary",
                  )}
                >
                  {cat.nameBn}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Desktop filters */}
          <aside className="hidden h-fit space-y-5 rounded-3xl border border-border bg-muted p-5 lg:sticky lg:top-28 lg:col-span-3 lg:block">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <SlidersHorizontal className="size-4 text-primary" />
                ফিল্টার
              </h2>
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                <X className="size-3.5" /> রিসেট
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
              <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
                {["sk1", "sk2", "sk3", "sk4", "sk5", "sk6"].map((skKey) => (
                  <div
                    key={skKey}
                    className="space-y-3 rounded-2xl border border-border bg-white p-3"
                  >
                    <Skeleton className="aspect-square w-full" />
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border bg-muted px-6 py-16 text-center">
                <span className="flex size-20 items-center justify-center rounded-full bg-white text-primary shadow-soft">
                  <PackageSearch className="size-9" />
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
                <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {meta && meta.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <Button
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      <ChevronLeft />
                      আগের
                    </Button>
                    <span className="min-w-24 text-center text-base leading-relaxed font-semibold">
                      {toBanglaDigits(meta.page)} /{" "}
                      {toBanglaDigits(meta.totalPages)}
                    </span>
                    <Button
                      variant="outline"
                      disabled={page >= meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      পরের
                      <ChevronRight />
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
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
