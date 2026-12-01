"use client";

import { CheckCircle2, Gift, PackageSearch, Search } from "lucide-react";
import { type FormEvent, useState } from "react";
import PageHero from "@/components/shared/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { useTrackOrder } from "@/hooks";
import {
  formatBDT,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  toBanglaDigits,
} from "@/lib/format";
import { getErrorMessage } from "@/utils/getErrorMessage";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState<{
    orderNumber: string;
    phone: string;
  } | null>(null);

  const { data, isLoading, isError, error } = useTrackOrder(
    submitted?.orderNumber || "",
    submitted?.phone || "",
    Boolean(submitted),
  );

  const order = data?.data;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) return;
    setSubmitted({
      orderNumber: orderNumber.trim().toUpperCase(),
      phone: phone.trim(),
    });
  };

  return (
    <>
      <PageHero
        title="অর্ডার ট্র্যাক করুন"
        eyebrow="Order Tracking"
        description="আপনার অর্ডার নম্বর এবং অর্ডারের সময় দেওয়া মোবাইল নম্বর দিয়ে বর্তমান অবস্থা দেখুন।"
        icon={<PackageSearch className="size-7 text-primary" />}
        crumbs={[{ label: "হোম", href: "/" }, { label: "অর্ডার ট্র্যাক" }]}
      />

      <div className="container-page max-w-3xl space-y-8 py-8 md:py-12">
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 items-end gap-4 rounded-3xl border border-border bg-white p-5 shadow-soft sm:grid-cols-12 sm:p-6"
        >
          <div className="space-y-2 sm:col-span-5">
            <Label htmlFor="orderNumber">অর্ডার নম্বর</Label>
            <Input
              id="orderNumber"
              placeholder="যেমন: MB-2026-000001"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="font-mono"
              required
            />
          </div>
          <div className="space-y-2 sm:col-span-5">
            <Label htmlFor="trackPhone">মোবাইল নম্বর</Label>
            <Input
              id="trackPhone"
              type="tel"
              inputMode="tel"
              placeholder="017XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? (
                <Spinner className="size-4" />
              ) : (
                <Search className="size-4" />
              )}
              খুঁজুন
            </Button>
          </div>
        </form>

        {isError && (
          <div className="rounded-2xl border border-primary/30 bg-brand-red-tint p-5 text-center text-base leading-relaxed font-medium text-primary">
            {getErrorMessage(error, "অর্ডার খুঁজে পাওয়া যায়নি")}
          </div>
        )}

        {order && (
          <div className="space-y-6 rounded-3xl border border-border bg-white p-6 shadow-soft sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">অর্ডার নম্বর</p>
                <h2 className="font-mono text-2xl font-extrabold text-primary">
                  {order.orderNumber}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant="plain"
                  className={ORDER_STATUS_LABELS[order.orderStatus].color}
                >
                  {ORDER_STATUS_LABELS[order.orderStatus].bn}
                </Badge>
                <Badge
                  variant="plain"
                  className={PAYMENT_STATUS_LABELS[order.paymentStatus].color}
                >
                  {PAYMENT_STATUS_LABELS[order.paymentStatus].bn}
                </Badge>
              </div>
            </div>

            <Separator className="bg-border" />

            {/* Status Timeline */}
            <div className="space-y-4">
              <h3 className="text-lg leading-snug font-bold text-foreground">
                অর্ডার টাইমলাইন
              </h3>
              <div className="relative space-y-5 pl-3 before:absolute before:top-2 before:bottom-2 before:left-[1.375rem] before:w-0.5 before:bg-border">
                {(order.statusHistory || []).map((step) => (
                  <div
                    key={step.id}
                    className="relative flex items-start gap-4"
                  >
                    <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-secondary ring-4 ring-white">
                      <CheckCircle2 className="size-4" />
                    </span>
                    <div className="space-y-0.5 text-base leading-relaxed">
                      <p className="font-semibold text-foreground">
                        {step.note ||
                          (step.orderStatus
                            ? ORDER_STATUS_LABELS[step.orderStatus].bn
                            : "আপডেট")}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(step.createdAt).toLocaleString("bn-BD")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator className="bg-border" />

            {/* Items */}
            <div className="space-y-3 text-base leading-relaxed">
              <h3 className="text-lg leading-snug font-bold text-foreground">
                পণ্যসমূহ
              </h3>
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span>
                    {item.productNameBn}
                    {item.variantName ? ` (${item.variantName})` : ""} ×{" "}
                    {toBanglaDigits(item.quantity)}
                    {item.freeQuantity > 0 && (
                      <Badge variant="success" className="ml-2">
                        <Gift />+{toBanglaDigits(item.freeQuantity)}টি ফ্রি
                      </Badge>
                    )}
                  </span>
                  <span className="font-bold">{formatBDT(item.lineTotal)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-3 text-lg font-extrabold">
                <span>সর্বমোট</span>
                <span className="text-2xl text-primary">
                  {formatBDT(order.grandTotal)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
