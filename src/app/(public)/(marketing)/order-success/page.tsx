"use client";

import {
  Award,
  CheckCircle2,
  Clock,
  Gift,
  MessageCircle,
  PackageSearch,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FacebookIcon } from "@/components/shared/BrandIcons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useSiteSettings } from "@/hooks";
import { formatDeliveryRange } from "@/lib/availability";
import {
  formatBDT,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  toBanglaDigits,
} from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { getPurchaseEventId } from "@/lib/meta/cookies";
import { trackMetaEvent } from "@/lib/meta/pixel";
import {
  useFeatureFlag,
  useSiteConfig,
} from "@/providers/site-config.provider";
import type { Order } from "@/types";

function OrderSuccessContent() {
  const { t, lang } = useTranslation();
  const searchParams = useSearchParams();
  const orderParam = searchParams.get("order") || "";
  const [order, setOrder] = useState<Order | null>(null);
  const { data: settingsRes } = useSiteSettings();
  const loyaltyEnabled = useFeatureFlag("loyaltyReferral");
  const site = settingsRes?.data;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = window.sessionStorage.getItem("mishtibag_last_order");
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Order;
        if (!orderParam || parsed.orderNumber === orderParam) {
          setOrder(parsed);
          if (parsed.orderNumber && parsed.phone) {
            window.localStorage.setItem(
              "mishtibag_loyalty_last_order",
              JSON.stringify({
                orderNumber: parsed.orderNumber,
                phone: parsed.phone,
              }),
            );
          }
        }
      } catch {
        // ignore invalid storage
      }
    }
  }, [orderParam]);

  useEffect(() => {
    if (!order?.orderNumber) return;
    const guardKey = `mishtibag_tracked_purchase_${order.orderNumber}`;
    try {
      if (window.localStorage.getItem(guardKey)) return;
      const numItems = order.items.reduce((sum, i) => sum + i.quantity, 0);
      const tracked = trackMetaEvent(
        "Purchase",
        {
          order_id: order.orderNumber,
          value: order.grandTotal,
          currency: "BDT",
          content_type: "product",
          content_ids: order.items
            .map((i) => i.productId || i.id)
            .filter(Boolean),
          contents: order.items.map((i) => ({
            id: i.productId || i.id,
            quantity: i.quantity,
            item_price: i.unitPrice,
          })),
          num_items: numItems,
        },
        {
          eventId: getPurchaseEventId(order.orderNumber),
          skipServerMirror: true,
        },
      );
      if (tracked) {
        window.localStorage.setItem(guardKey, "1");
      }
    } catch {
      // ignore storage/tracking errors
    }
  }, [order]);

  const { config: brandConfig } = useSiteConfig();
  const whatsapp = (
    site?.whatsapp ||
    brandConfig.whatsappNumber ||
    "8801700000000"
  ).replace(/\D/g, "");

  return (
    <div className="container-page max-w-3xl space-y-6 py-10 md:py-16">
      <div className="space-y-5 rounded-card border border-border bg-white p-6 text-center sm:p-10">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full border border-primary/20 bg-brand-mint text-primary">
          <CheckCircle2 className="size-8" strokeWidth={1.75} />
        </div>
        <div className="space-y-2">
          <h1 className="text-title text-foreground">
            ধন্যবাদ! আপনার অর্ডারটি গৃহীত হয়েছে
          </h1>
          {(order?.orderNumber || orderParam) && (
            <p className="text-base leading-relaxed text-muted-foreground">
              আপনার অর্ডার নম্বর:{" "}
              <span className="font-mono text-xl font-bold text-primary">
                {order?.orderNumber || orderParam}
              </span>
            </p>
          )}
        </div>

        {order?.paymentMethod === "BKASH" ? (
          <div className="flex items-start justify-center gap-2.5 rounded-xl border border-brand-honey/40 bg-brand-honey-tint p-4 text-left text-base leading-relaxed text-foreground sm:items-center sm:text-center">
            <Clock
              className="mt-1 size-5 shrink-0 text-brand-honey sm:mt-0"
              strokeWidth={1.75}
            />
            <span>
              পেমেন্ট ভেরিফিকেশনের জন্য অপেক্ষমাণ (TrxID:{" "}
              <strong className="font-mono">{order.payment?.trxId}</strong>)।
              আমাদের টিম যাচাই করে শীঘ্রই অর্ডারটি কনফার্ম করবে।
            </span>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-brand-green-tint p-4 text-base leading-relaxed font-medium text-primary">
            ক্যাশ অন ডেলিভারি (COD) — পণ্য হাতে পেয়ে টাকা পরিশোধ করবেন।
          </div>
        )}
      </div>

      {order && (
        <div className="space-y-4 rounded-card border border-border bg-brand-green-tint p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl leading-snug font-bold text-foreground">
              অর্ডার বিবরণ
            </h2>
            <div className="flex flex-wrap gap-2">
              {order.isPreOrder && (
                <Badge className="border border-[#F2A516]/40 bg-[#FEF6E6] text-[#9A6506]">
                  {t("availability.PRE_ORDER")}
                </Badge>
              )}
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

          {order.isPreOrder &&
            (order.expectedDeliveryFrom || order.expectedDeliveryTo) && (
              <div className="rounded-xl border border-[#F2A516]/40 bg-[#FEF6E6] px-4 py-2.5 text-sm leading-relaxed font-medium text-[#9A6506]">
                {t("availability.expectedDelivery")}:{" "}
                {formatDeliveryRange(
                  order.expectedDeliveryFrom,
                  order.expectedDeliveryTo,
                  lang,
                )}
              </div>
            )}

          <div className="space-y-1 rounded-xl border border-border bg-white p-4 text-base leading-relaxed text-muted-foreground">
            <p>
              <strong className="text-foreground">গ্রাহক:</strong>{" "}
              {order.customerName} ({order.phone})
            </p>
            <p>
              <strong className="text-foreground">ঠিকানা:</strong> {order.address}
              , {order.thanaName}, {order.districtName}
            </p>
          </div>

          <Separator className="bg-border" />

          <div className="space-y-2.5 text-base leading-relaxed">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <div>
                  <span className="font-semibold text-foreground">
                    {item.productNameBn}
                  </span>
                  {item.variantName ? ` (${item.variantName})` : ""} ×{" "}
                  {toBanglaDigits(item.quantity)}
                  {item.freeQuantity > 0 && (
                    <Badge variant="success" className="ml-2">
                      <Gift />+{toBanglaDigits(item.freeQuantity)}টি ফ্রি
                    </Badge>
                  )}
                </div>
                <span className="font-bold text-foreground">
                  {formatBDT(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <Separator className="bg-border" />

          <div className="space-y-1.5 text-base leading-relaxed">
            <div className="flex justify-between text-muted-foreground">
              <span>সাবটোটাল</span>
              <span>{formatBDT(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between font-medium text-primary">
                <span>কুপন ছাড়</span>
                <span>-{formatBDT(order.discount)}</span>
              </div>
            )}
            {(order.loyaltyDiscount ?? 0) > 0 && (
              <div className="flex justify-between font-medium text-primary">
                <span>
                  {t("loyalty.loyaltyDiscountRow", {
                    points: order.loyaltyPointsRedeemed ?? 0,
                  })}
                </span>
                <span>-{formatBDT(order.loyaltyDiscount ?? 0)}</span>
              </div>
            )}
            {(order.referralDiscount ?? 0) > 0 && (
              <div className="flex justify-between font-medium text-primary">
                <span>{t("loyalty.referralDiscountRow")}</span>
                <span>-{formatBDT(order.referralDiscount ?? 0)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>ডেলিভারি চার্জ</span>
              <span>{formatBDT(order.deliveryCharge)}</span>
            </div>
            <div className="flex justify-between pt-2 text-lg font-bold text-foreground">
              <span>সর্বমোট</span>
              <span className="text-2xl text-primary">
                {formatBDT(order.grandTotal)}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link
            href={
              order?.orderNumber || orderParam
                ? `/track-order?orderNumber=${encodeURIComponent(order?.orderNumber || orderParam)}`
                : "/track-order"
            }
          >
            <PackageSearch strokeWidth={1.75} />
            অর্ডার ট্র্যাক করুন
          </Link>
        </Button>
        {loyaltyEnabled && (
          <Button asChild size="lg" variant="outline">
            <Link href="/loyalty">
              <Award strokeWidth={1.75} />
              {t("loyalty.navLink")}
            </Link>
          </Button>
        )}
        <Button asChild size="lg" variant="outline">
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle strokeWidth={1.75} />
            WhatsApp সহায়তা
          </a>
        </Button>
        <Button asChild size="lg" variant="outline">
          <a
            href={
              site?.facebookUrl ||
              brandConfig.facebookUrl ||
              "https://www.facebook.com/mishtibag"
            }
            target="_blank"
            rel="noreferrer"
          >
            <FacebookIcon className="size-4 text-primary" />
            Facebook পেজ
          </a>
        </Button>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">লোড হচ্ছে...</div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
