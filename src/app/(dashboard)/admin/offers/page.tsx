"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Gift, Plus, Search, Trash2 } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createCoupon,
  createOffer,
  deleteCoupon,
  deleteOffer,
  getAdminCoupons,
  getAdminOffers,
  getAdminProducts,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { getErrorMessage } from "@/utils/getErrorMessage";

const TAB_OPTS = ["offers", "coupons"] as const;

function AdminOffersContent() {
  const qc = useQueryClient();
  const { t, pick, formatPrice, formatNumber } = useTranslation();
  const { getParam, getEnumParam, setParams } = useUrlFilters();

  const tab = getEnumParam<"offers" | "coupons">("tab", TAB_OPTS, "offers");
  const urlSearch = getParam("search", "");
  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 400);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      setParams({ search: debouncedSearch });
    }
  }, [debouncedSearch, urlSearch, setParams]);

  const [offerOpen, setOfferOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);

  // Offer state
  const [offerTitle, setOfferTitle] = useState("");
  const [offerTitleEn, setOfferTitleEn] = useState("");
  const [offerProductId, setOfferProductId] = useState("");
  const [buyQuantity, setBuyQuantity] = useState("5");
  const [freeQuantity, setFreeQuantity] = useState("1");

  // Coupon state
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED">(
    "PERCENTAGE",
  );
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderAmount, setMinOrderAmount] = useState("500");

  const { data: offersRes } = useQuery({
    queryKey: ["admin-offers", urlSearch],
    queryFn: () => getAdminOffers({ search: urlSearch.trim() || undefined }),
    placeholderData: keepPreviousData,
  });
  const { data: couponsRes } = useQuery({
    queryKey: ["admin-coupons", urlSearch],
    queryFn: () => getAdminCoupons({ search: urlSearch.trim() || undefined }),
    placeholderData: keepPreviousData,
  });
  const { data: productsRes } = useQuery({
    queryKey: ["admin-products-list"],
    queryFn: () => getAdminProducts({ limit: 100 }),
  });

  const offers = offersRes?.data || [];
  const coupons = couponsRes?.data || [];
  const products = productsRes?.data || [];

  const { mutate: addOffer } = useMutation({
    mutationFn: () =>
      createOffer({
        title: offerTitle,
        titleEn: offerTitleEn.trim() || undefined,
        productId: offerProductId,
        buyQuantity: Number(buyQuantity),
        freeQuantity: Number(freeQuantity),
        isActive: true,
      }),
    onSuccess: () => {
      toast.success(t("common.create"));
      qc.invalidateQueries({ queryKey: ["admin-offers"] });
      setOfferOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeOffer } = useMutation({
    mutationFn: deleteOffer,
    onSuccess: () => {
      toast.success(t("common.delete"));
      qc.invalidateQueries({ queryKey: ["admin-offers"] });
    },
  });

  const { mutate: addCoupon } = useMutation({
    mutationFn: () =>
      createCoupon({
        code,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount) || 0,
        isActive: true,
      }),
    onSuccess: () => {
      toast.success(t("common.create"));
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
      setCouponOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeCoupon } = useMutation({
    mutationFn: deleteCoupon,
    onSuccess: () => {
      toast.success(t("common.delete"));
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
  });

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.offers.title")}
        description={t("admin.offers.subtitle")}
      />

      <div className="rounded-2xl border border-border/80 bg-white p-3.5 shadow-xs sm:p-4">
        <div className="relative w-full sm:max-w-sm">
          <Input
            placeholder={t("common.search")}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pr-10"
          />
          <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) =>
          setParams({ tab: v }, { defaults: { tab: "offers" } })
        }
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl p-1 sm:w-auto">
          <TabsTrigger value="offers" className="min-h-10 flex-1 sm:flex-none">
            {t("admin.offers.tabOffers")}
          </TabsTrigger>
          <TabsTrigger value="coupons" className="min-h-10 flex-1 sm:flex-none">
            {t("admin.offers.tabCoupons")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="offers" className="space-y-4 pt-3">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setOfferTitle("");
                setOfferTitleEn("");
                setOfferProductId(products[0]?.id || "");
                setOfferOpen(true);
              }}
              className="w-full gap-2 sm:w-auto"
            >
              <Plus className="size-4" />
              {t("admin.offers.addOffer")}
            </Button>
          </div>

          {offers.length === 0 ? (
            <AdminEmptyState icon={Gift} title={t("common.noData")} />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {offers.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-border/80 bg-white p-4 shadow-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-bold">{pick(o.title, o.titleEn)}</p>
                      <p className="text-xs text-muted-foreground">
                        {pick(o.product?.nameBn, o.product?.nameEn)}
                      </p>
                      <p className="text-xs font-medium text-secondary">
                        Buy {formatNumber(o.buyQuantity)} Get{" "}
                        {formatNumber(o.freeQuantity)} {t("common.free")}
                      </p>
                      <Badge>
                        {o.isActive ? t("common.active") : t("common.inactive")}
                      </Badge>
                    </div>
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={t("common.delete")}
                      onClick={() => removeOffer(o.id)}
                      className="shrink-0 text-primary hover:bg-brand-red-tint"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-white shadow-soft md:block">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>{t("admin.offers.tabOffers")}</TableHead>
                        <TableHead>{t("admin.nav.products")}</TableHead>
                        <TableHead>Rule</TableHead>
                        <TableHead>{t("common.status")}</TableHead>
                        <TableHead className="text-right">
                          {t("common.actions")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {offers.map((o) => (
                        <TableRow key={o.id} className="hover:bg-muted/30">
                          <TableCell className="font-bold">
                            {pick(o.title, o.titleEn)}
                          </TableCell>
                          <TableCell>
                            {pick(o.product?.nameBn, o.product?.nameEn)}
                          </TableCell>
                          <TableCell>
                            Buy {formatNumber(o.buyQuantity)} Get{" "}
                            {formatNumber(o.freeQuantity)} {t("common.free")}
                          </TableCell>
                          <TableCell>
                            <Badge>
                              {o.isActive
                                ? t("common.active")
                                : t("common.inactive")}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="icon-sm"
                              variant="outline"
                              aria-label={t("common.delete")}
                              onClick={() => removeOffer(o.id)}
                              className="text-primary hover:bg-brand-red-tint"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="coupons" className="space-y-4 pt-3">
          <div className="flex justify-end">
            <Button
              onClick={() => setCouponOpen(true)}
              className="w-full gap-2 sm:w-auto"
            >
              <Plus className="size-4" />
              {t("admin.offers.addCoupon")}
            </Button>
          </div>

          {coupons.length === 0 ? (
            <AdminEmptyState icon={Gift} title={t("common.noData")} />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-border/80 bg-white p-4 shadow-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-base font-bold text-primary">
                        {c.code}
                      </p>
                      <p className="text-sm font-semibold">
                        {t("common.discount")}:{" "}
                        {c.discountType === "PERCENTAGE"
                          ? `${formatNumber(c.discountValue)}%`
                          : formatPrice(c.discountValue)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Min: {formatPrice(c.minOrderAmount)} · Used:{" "}
                        {formatNumber(c.usedCount)}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={t("common.delete")}
                      onClick={() => removeCoupon(c.id)}
                      className="shrink-0 text-primary hover:bg-brand-red-tint"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-white shadow-soft md:block">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>{t("common.discount")}</TableHead>
                        <TableHead>Min Order</TableHead>
                        <TableHead>Used</TableHead>
                        <TableHead className="text-right">
                          {t("common.actions")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {coupons.map((c) => (
                        <TableRow key={c.id} className="hover:bg-muted/30">
                          <TableCell className="font-mono font-bold text-primary">
                            {c.code}
                          </TableCell>
                          <TableCell>
                            {c.discountType === "PERCENTAGE"
                              ? `${formatNumber(c.discountValue)}%`
                              : formatPrice(c.discountValue)}
                          </TableCell>
                          <TableCell>{formatPrice(c.minOrderAmount)}</TableCell>
                          <TableCell>{formatNumber(c.usedCount)}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="icon-sm"
                              variant="outline"
                              aria-label={t("common.delete")}
                              onClick={() => removeCoupon(c.id)}
                              className="text-primary hover:bg-brand-red-tint"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={offerOpen} onOpenChange={setOfferOpen}>
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("admin.offers.addOffer")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addOffer();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label>{t("admin.offers.titleBn")}</Label>
              <Input
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.offers.titleEn")}</Label>
              <Input
                value={offerTitleEn}
                onChange={(e) => setOfferTitleEn(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.products.category")}</Label>
              <Select value={offerProductId} onValueChange={setOfferProductId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {pick(p.nameBn, p.nameEn)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Buy Qty</Label>
                <Input
                  type="number"
                  value={buyQuantity}
                  onChange={(e) => setBuyQuantity(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Free Qty</Label>
                <Input
                  type="number"
                  value={freeQuantity}
                  onChange={(e) => setFreeQuantity(e.target.value)}
                  required
                />
              </div>
            </div>
            <Button type="submit" className="w-full">
              {t("common.create")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={couponOpen} onOpenChange={setCouponOpen}>
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("admin.offers.addCoupon")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCoupon();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label>Code *</Label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="MISHTI10"
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={discountType}
                  onValueChange={(v) =>
                    setDiscountType(v as "PERCENTAGE" | "FIXED")
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">%</SelectItem>
                    <SelectItem value="FIXED">৳</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Value</Label>
                <Input
                  type="number"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Min Order (৳)</Label>
              <Input
                type="number"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full">
              {t("common.create")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminOffersPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminOffersContent />
    </Suspense>
  );
}
