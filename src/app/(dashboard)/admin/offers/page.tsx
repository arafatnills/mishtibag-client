"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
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
import { formatBDT, toBanglaDigits } from "@/lib/format";
import { getErrorMessage } from "@/utils/getErrorMessage";

export default function AdminOffersPage() {
  const qc = useQueryClient();
  const [offerOpen, setOfferOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);

  // Offer state
  const [offerTitle, setOfferTitle] = useState("");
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
    queryKey: ["admin-offers"],
    queryFn: getAdminOffers,
  });
  const { data: couponsRes } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: getAdminCoupons,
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
        productId: offerProductId,
        buyQuantity: Number(buyQuantity),
        freeQuantity: Number(freeQuantity),
        isActive: true,
      }),
    onSuccess: () => {
      toast.success("অফার তৈরি হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-offers"] });
      setOfferOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeOffer } = useMutation({
    mutationFn: deleteOffer,
    onSuccess: () => {
      toast.success("অফার মুছে ফেলা হয়েছে");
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
      toast.success("কুপন তৈরি হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
      setCouponOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeCoupon } = useMutation({
    mutationFn: deleteCoupon,
    onSuccess: () => {
      toast.success("কুপন মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-subtitle text-foreground">অফার ও কুপন ব্যবস্থাপনা</h1>

      <Tabs defaultValue="offers">
        <TabsList>
          <TabsTrigger value="offers">
            পরিমাণভিত্তিক অফার (Buy X Get Y)
          </TabsTrigger>
          <TabsTrigger value="coupons">কুপন কোড</TabsTrigger>
        </TabsList>

        <TabsContent value="offers" className="space-y-4 pt-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setOfferTitle("");
                setOfferProductId(products[0]?.id || "");
                setOfferOpen(true);
              }}
              className="rounded-xl bg-primary hover:bg-brand-red-dark text-white gap-2"
            >
              <Plus className="h-4 w-4" />
              নতুন অফার
            </Button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>অফার</TableHead>
                  <TableHead>পণ্য</TableHead>
                  <TableHead>শর্ত</TableHead>
                  <TableHead>স্ট্যাটাস</TableHead>
                  <TableHead className="text-right">অ্যাকশন</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {offers.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-bold">{o.title}</TableCell>
                    <TableCell>{o.product?.nameBn}</TableCell>
                    <TableCell>
                      {toBanglaDigits(o.buyQuantity)}টি কিনলে{" "}
                      {toBanglaDigits(o.freeQuantity)}টি ফ্রি
                    </TableCell>
                    <TableCell>
                      <Badge>{o.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() => removeOffer(o.id)}
                        className="text-primary"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="coupons" className="space-y-4 pt-4">
          <div className="flex justify-end">
            <Button
              onClick={() => setCouponOpen(true)}
              className="rounded-xl bg-primary hover:bg-brand-red-dark text-white gap-2"
            >
              <Plus className="h-4 w-4" />
              নতুন কুপন
            </Button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>কোড</TableHead>
                  <TableHead>ছাড়</TableHead>
                  <TableHead>সর্বনিম্ন অর্ডার</TableHead>
                  <TableHead>ব্যবহৃত</TableHead>
                  <TableHead className="text-right">অ্যাকশন</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coupons.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono font-bold text-primary">
                      {c.code}
                    </TableCell>
                    <TableCell>
                      {c.discountType === "PERCENTAGE"
                        ? `${toBanglaDigits(c.discountValue)}%`
                        : formatBDT(c.discountValue)}
                    </TableCell>
                    <TableCell>{formatBDT(c.minOrderAmount)}</TableCell>
                    <TableCell>{toBanglaDigits(c.usedCount)} বার</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon-sm"
                        variant="outline"
                        onClick={() => removeCoupon(c.id)}
                        className="text-primary"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={offerOpen} onOpenChange={setOfferOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>নতুন অফার তৈরি করুন</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addOffer();
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label>অফার শিরোনাম *</Label>
              <Input
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                placeholder="যেমন: ৫ কেজি নিলে ১ কেজি ফ্রি"
                required
              />
            </div>
            <div className="space-y-1">
              <Label>পণ্য *</Label>
              <Select value={offerProductId} onValueChange={setOfferProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="পণ্য নির্বাচন" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nameBn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>কতটি কিনলে</Label>
                <Input
                  type="number"
                  value={buyQuantity}
                  onChange={(e) => setBuyQuantity(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>কতটি ফ্রি</Label>
                <Input
                  type="number"
                  value={freeQuantity}
                  onChange={(e) => setFreeQuantity(e.target.value)}
                  required
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-full bg-primary hover:bg-brand-red-dark text-white"
            >
              তৈরি করুন
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={couponOpen} onOpenChange={setCouponOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>নতুন কুপন তৈরি করুন</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCoupon();
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label>কুপন কোড *</Label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="MISHTI10"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>ধরন</Label>
                <Select
                  value={discountType}
                  onValueChange={(v) =>
                    setDiscountType(v as "PERCENTAGE" | "FIXED")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">শতাংশ (%)</SelectItem>
                    <SelectItem value="FIXED">নির্দিষ্ট টাকা (৳)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>মান</Label>
                <Input
                  type="number"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>সর্বনিম্ন অর্ডার মূল্য (৳)</Label>
              <Input
                type="number"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-primary hover:bg-brand-red-dark text-white"
            >
              তৈরি করুন
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
