"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  Banknote,
  Calendar,
  CheckCircle2,
  Gift,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  User,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  checkLoyaltyPoints,
  getPublicDeliverySlots,
  validateReferralCode,
} from "@/api";
import CopyButton from "@/components/shared/CopyButton";
import {
  FreeDeliveryProgressHint,
  OfferProgressBar,
} from "@/components/shared/OfferProgressBar";
import PageHero from "@/components/shared/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
  useDeliveryCalculation,
  useDistricts,
  usePlaceOrder,
  useSiteSettings,
  useThanas,
  useValidateCoupon,
} from "@/hooks";
import {
  clearAbandonedCartToken,
  getStoredAbandonedCartToken,
  useAbandonedCartCapture,
} from "@/hooks/useAbandonedCartCapture";
import { formatDeliveryRange } from "@/lib/availability";
import {
  calculateCartLineOffer,
  formatBDT,
  toBanglaDigits,
} from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { getMetaBrowserContext } from "@/lib/meta/cookies";
import { trackMetaEvent } from "@/lib/meta/pixel";
import { cn } from "@/lib/utils";
import { useFeatureFlag } from "@/providers/site-config.provider";
import {
  isPreOrderCartItem,
  useCartStore,
  useCartTotals,
} from "@/stores/cart.store";
import type { UnitType } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { type CheckoutFormValues, checkoutZodSchema } from "@/validation";

export default function CheckoutPage() {
  const router = useRouter();
  const { t, lang, pick, formatPrice } = useTranslation();
  const {
    items,
    subtotal,
    bulkSavings,
    resolvedByKey,
    isPreOrderCart,
    isMixed,
    hasUnavailable,
    expectedDeliveryFrom,
    expectedDeliveryTo,
  } = useCartTotals();
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const preOrderDeliveryWindow = formatDeliveryRange(
    expectedDeliveryFrom,
    expectedDeliveryTo,
    lang,
  );
  const hasCartAvailabilityIssue = isMixed || hasUnavailable;
  const handleFixInvalidCart = () => {
    const validItems = items.filter(
      (item) =>
        item.availabilityStatus !== "COMING_SOON" &&
        item.availabilityStatus !== "OUT_OF_SEASON",
    );
    if (validItems.length === 0) {
      clearCart();
      return;
    }
    for (const item of items) {
      const isUnavailable =
        item.availabilityStatus === "COMING_SOON" ||
        item.availabilityStatus === "OUT_OF_SEASON";
      if (isUnavailable || (isMixed && isPreOrderCartItem(item))) {
        removeItem(item.key);
      }
    }
    toast.success(t("availability.checkoutFixCart"));
  };
  const savedCoupon = useCartStore((s) => s.couponCode);
  const setCouponCode = useCartStore((s) => s.setCouponCode);
  const couponsEnabled = useFeatureFlag("coupons");
  const progressBarEnabled = useFeatureFlag("progressBar");
  const giftOptionEnabled = useFeatureFlag("giftOption");
  const deliverySlotsEnabled = useFeatureFlag("deliverySlots");
  const loyaltyEnabled = useFeatureFlag("loyaltyReferral");

  const [preferredDeliveryDate, setPreferredDeliveryDate] = useState("");
  const [deliverySlotId, setDeliverySlotId] = useState("");

  const [couponInput, setCouponInput] = useState(savedCoupon);
  const [discount, setDiscount] = useState(0);

  // F6 Loyalty & Referral state
  const [referralInput, setReferralInput] = useState("");
  const [appliedReferralCode, setAppliedReferralCode] = useState("");
  const [referralDiscount, setReferralDiscount] = useState(0);
  const [isValidatingReferral, setIsValidatingReferral] = useState(false);

  const [loyaltyOrderInput, setLoyaltyOrderInput] = useState("");
  const [verifiedLoyaltyBalance, setVerifiedLoyaltyBalance] = useState<
    number | null
  >(null);
  const [loyaltyRedeemSettings, setLoyaltyRedeemSettings] = useState<{
    loyaltyRedeemPointValueBdt: number;
    loyaltyMaxRedeemPct: number;
    loyaltyMinOrderForRedeem: number;
    loyaltyAllowWithCoupon: boolean;
  } | null>(null);
  const [redeemPointsInput, setRedeemPointsInput] = useState(0);
  const [isCheckingLoyalty, setIsCheckingLoyalty] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const initiatedCheckoutRef = useRef(false);

  useEffect(() => {
    if (items.length === 0 || initiatedCheckoutRef.current) return;
    initiatedCheckoutRef.current = true;
    const numItems = items.reduce((sum, i) => sum + i.quantity, 0);
    trackMetaEvent("InitiateCheckout", {
      value: Math.max(0, subtotal - discount),
      currency: "BDT",
      content_type: "product",
      content_ids: items.map((i) => i.productId),
      contents: items.map((i) => ({
        id: i.productId,
        quantity: i.quantity,
        item_price: i.unitPrice,
      })),
      num_items: numItems,
    });
  }, [items, subtotal, discount]);

  const { data: settingsRes } = useSiteSettings();
  const siteSetting = settingsRes?.data;

  const { data: districtsRes } = useDistricts();
  const allDistricts = districtsRes?.data || [];

  const districtOptions = useMemo<SearchableSelectOption[]>(
    () =>
      allDistricts.map((d) => ({
        value: String(d.id),
        label: `${d.nameBn} (${d.nameEn})`,
        searchText: `${d.nameBn} ${d.nameEn} ${d.divisionBn} ${d.divisionEn}`,
      })),
    [allDistricts],
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutZodSchema),
    defaultValues: {
      customerName: "",
      phone: "",
      email: "",
      districtId: 0,
      thanaId: 0,
      address: "",
      deliveryNote: "",
      paymentMethod: "COD",
      bkashSenderNumber: "",
      bkashTrxId: "",
      isGift: false,
      giftMessage: "",
      giftHidePrices: false,
      giftWrapSelected: false,
      giftRecipientName: "",
      giftRecipientPhone: "",
      giftRecipientAddress: "",
      giftRecipientDistrictId: 0,
      giftRecipientThanaId: 0,
    },
  });

  const selectedDistrictId = watch("districtId");
  const selectedThanaId = watch("thanaId");
  const watchedPhone = watch("phone");
  const watchedName = watch("customerName");
  const paymentMethod = watch("paymentMethod");
  const isGift = Boolean(watch("isGift"));
  const giftWrapSelected = Boolean(watch("giftWrapSelected"));
  const giftRecipientDistrictId = Number(watch("giftRecipientDistrictId") || 0);

  const { data: thanasRes, isLoading: isThanasLoading } =
    useThanas(selectedDistrictId);
  const { data: giftThanasRes, isLoading: isGiftThanasLoading } = useThanas(
    giftRecipientDistrictId,
  );
  const thanas = thanasRes?.data || [];
  const giftThanas = giftThanasRes?.data || [];

  const thanaOptions = useMemo<SearchableSelectOption[]>(
    () =>
      thanas.map((th) => ({
        value: String(th.id),
        label: `${th.nameBn} (${th.nameEn})`,
        searchText: `${th.nameBn} ${th.nameEn}`,
      })),
    [thanas],
  );
  const giftThanaOptions = useMemo<SearchableSelectOption[]>(
    () =>
      giftThanas.map((th) => ({
        value: String(th.id),
        label: `${th.nameBn} (${th.nameEn})`,
        searchText: `${th.nameBn} ${th.nameEn}`,
      })),
    [giftThanas],
  );

  const selectedDistrict = useMemo(
    () => allDistricts.find((d) => d.id === selectedDistrictId),
    [allDistricts, selectedDistrictId],
  );
  const selectedThana = useMemo(
    () => thanas.find((th) => th.id === selectedThanaId),
    [thanas, selectedThanaId],
  );

  useAbandonedCartCapture({
    phone: watchedPhone || "",
    customerName: watchedName,
    districtName: selectedDistrict?.nameBn,
    thanaName: selectedThana?.nameBn,
    items,
    language: lang,
    enabled: !orderSubmitted,
  });

  const effectiveDeliveryDistrictId =
    giftOptionEnabled && isGift && giftRecipientDistrictId > 0
      ? giftRecipientDistrictId
      : selectedDistrictId;
  const { data: deliveryRes } = useDeliveryCalculation(
    effectiveDeliveryDistrictId,
    subtotal,
  );
  const { data: slotsRes } = useQuery({
    queryKey: [
      "public-delivery-slots",
      isPreOrderCart,
      expectedDeliveryFrom,
      expectedDeliveryTo,
    ],
    queryFn: () =>
      getPublicDeliverySlots({
        isPreOrder: isPreOrderCart,
        preOrderFrom: expectedDeliveryFrom,
        preOrderTo: expectedDeliveryTo,
      }),
    enabled: deliverySlotsEnabled,
  });
  const deliverySlotsData = slotsRes?.data;
  const availableDeliveryDates = deliverySlotsData?.availableDates ?? [];
  const activeDateObj = availableDeliveryDates.find(
    (d) => d.date === preferredDeliveryDate,
  );
  const deliveryInfo = deliveryRes?.data;
  const deliveryCharge = deliveryInfo ? deliveryInfo.charge : 0;
  const giftWrapFee =
    giftOptionEnabled && giftWrapSelected && siteSetting?.giftWrapEnabled
      ? (siteSetting.giftWrapFee ?? 0)
      : 0;

  // F6 prefill stored referral code & last order number safely
  useEffect(() => {
    if (!loyaltyEnabled || typeof window === "undefined") return;
    try {
      const urlRef = new URLSearchParams(window.location.search).get("ref");
      const storedRef =
        urlRef?.trim().toUpperCase() ||
        window.localStorage.getItem("mishtibag_referral_code") ||
        "";
      if (storedRef) setReferralInput(storedRef);
      const lastOrderRaw = window.localStorage.getItem(
        "mishtibag_loyalty_last_order",
      );
      if (lastOrderRaw) {
        const parsed = JSON.parse(lastOrderRaw) as {
          orderNumber?: string;
        };
        if (parsed.orderNumber) {
          setLoyaltyOrderInput(parsed.orderNumber);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [loyaltyEnabled]);

  const maxRedeemablePoints = useMemo(() => {
    if (verifiedLoyaltyBalance === null || !loyaltyRedeemSettings) return 0;
    const afterPromo = Math.max(0, subtotal - discount - referralDiscount);
    if (
      afterPromo < loyaltyRedeemSettings.loyaltyMinOrderForRedeem ||
      loyaltyRedeemSettings.loyaltyRedeemPointValueBdt <= 0 ||
      loyaltyRedeemSettings.loyaltyMaxRedeemPct <= 0
    ) {
      return 0;
    }
    const maxDiscBdt = Math.floor(
      (afterPromo * loyaltyRedeemSettings.loyaltyMaxRedeemPct) / 100,
    );
    const maxByCap = Math.floor(
      maxDiscBdt / loyaltyRedeemSettings.loyaltyRedeemPointValueBdt,
    );
    return Math.max(0, Math.min(verifiedLoyaltyBalance, maxByCap));
  }, [
    verifiedLoyaltyBalance,
    loyaltyRedeemSettings,
    subtotal,
    discount,
    referralDiscount,
  ]);

  const appliedRedeemPoints = Math.min(
    Math.max(0, Math.floor(redeemPointsInput)),
    maxRedeemablePoints,
  );
  const loyaltyDiscount =
    loyaltyEnabled && appliedRedeemPoints > 0 && loyaltyRedeemSettings
      ? Math.min(
          Math.max(0, subtotal - discount - referralDiscount),
          appliedRedeemPoints *
            loyaltyRedeemSettings.loyaltyRedeemPointValueBdt,
        )
      : 0;

  const grandTotal = Math.max(
    0,
    subtotal -
      discount -
      referralDiscount -
      loyaltyDiscount +
      deliveryCharge +
      giftWrapFee,
  );

  const { mutate: validateCoupon, isPending: isValidatingCoupon } =
    useValidateCoupon();
  const { mutate: submitOrder, isPending: isSubmitting } = usePlaceOrder();

  useEffect(() => {
    if (savedCoupon && subtotal > 0) {
      validateCoupon(
        { code: savedCoupon, subtotal },
        {
          onSuccess: (res) => setDiscount(res.data.discount),
          onError: () => {
            setDiscount(0);
            setCouponCode("");
          },
        },
      );
    }
  }, [savedCoupon, subtotal, validateCoupon, setCouponCode]);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    validateCoupon(
      { code, subtotal },
      {
        onSuccess: (res) => {
          setCouponCode(res.data.code);
          setDiscount(res.data.discount);
          toast.success(`কুপন "${res.data.code}" প্রয়োগ হয়েছে!`);
        },
        onError: (err) => {
          setCouponCode("");
          setDiscount(0);
          toast.error(getErrorMessage(err, "সঠিক কুপন কোড দিন"));
        },
      },
    );
  };

  const handleApplyReferral = async () => {
    const code = referralInput.trim().toUpperCase();
    if (!code) return;
    setIsValidatingReferral(true);
    try {
      const phoneVal = watch("phone")?.trim() || undefined;
      const res = await validateReferralCode({
        code,
        phone: phoneVal,
        couponApplied: Boolean(savedCoupon),
      });
      setAppliedReferralCode(res.data.referralCode);
      setReferralDiscount(res.data.discountAmount);
      toast.success(t("loyalty.referralApplied"));
    } catch (err) {
      setAppliedReferralCode("");
      setReferralDiscount(0);
      toast.error(getErrorMessage(err));
    } finally {
      setIsValidatingReferral(false);
    }
  };

  const handleVerifyLoyalty = async () => {
    const phoneVal = watch("phone")?.trim();
    const orderNum = loyaltyOrderInput.trim().toUpperCase();
    if (!phoneVal || !orderNum) {
      toast.error(t("loyalty.verifyHint"));
      return;
    }
    setIsCheckingLoyalty(true);
    try {
      const res = await checkLoyaltyPoints({
        phone: phoneVal,
        orderNumber: orderNum,
      });
      setVerifiedLoyaltyBalance(res.data.account.pointsBalance);
      setLoyaltyRedeemSettings({
        loyaltyRedeemPointValueBdt:
          res.data.settings.loyaltyRedeemPointValueBdt,
        loyaltyMaxRedeemPct: res.data.settings.loyaltyMaxRedeemPct,
        loyaltyMinOrderForRedeem: res.data.settings.loyaltyMinOrderForRedeem,
        loyaltyAllowWithCoupon: res.data.settings.loyaltyAllowWithCoupon,
      });
      toast.success(`${res.data.account.pointsBalance} pts`);
    } catch (err) {
      setVerifiedLoyaltyBalance(null);
      setRedeemPointsInput(0);
      toast.error(getErrorMessage(err));
    } finally {
      setIsCheckingLoyalty(false);
    }
  };

  const onSubmit = (values: CheckoutFormValues) => {
    const selectedDateSlots = activeDateObj?.slots ?? [];
    const dateRequiresSlot = selectedDateSlots.length > 0;
    const missingRequiredDate =
      deliverySlotsEnabled &&
      deliverySlotsData?.required &&
      !preferredDeliveryDate;
    const missingSlotForSelectedDate =
      deliverySlotsEnabled &&
      Boolean(preferredDeliveryDate) &&
      dateRequiresSlot &&
      !deliverySlotId;
    if (missingRequiredDate || missingSlotForSelectedDate) {
      toast.error(t("deliverySlots.requiredError"));
      return;
    }
    const activeGift = giftOptionEnabled && Boolean(values.isGift);
    submitOrder(
      {
        customerName: values.customerName,
        phone: values.phone,
        email: values.email || undefined,
        districtId: values.districtId,
        thanaId: values.thanaId,
        address: values.address,
        deliveryNote: values.deliveryNote || undefined,
        paymentMethod: values.paymentMethod,
        bkashSenderNumber: values.bkashSenderNumber || undefined,
        bkashTrxId: values.bkashTrxId || undefined,
        isGift: activeGift ? true : undefined,
        giftMessage: activeGift
          ? values.giftMessage?.trim() || undefined
          : undefined,
        giftHidePrices: activeGift ? Boolean(values.giftHidePrices) : undefined,
        giftWrapSelected: activeGift
          ? Boolean(values.giftWrapSelected)
          : undefined,
        giftRecipientName: activeGift
          ? values.giftRecipientName?.trim() || undefined
          : undefined,
        giftRecipientPhone: activeGift
          ? values.giftRecipientPhone?.trim() || undefined
          : undefined,
        giftRecipientAddress: activeGift
          ? values.giftRecipientAddress?.trim() || undefined
          : undefined,
        giftRecipientDistrictId:
          activeGift && Number(values.giftRecipientDistrictId || 0) > 0
            ? Number(values.giftRecipientDistrictId)
            : undefined,
        giftRecipientThanaId:
          activeGift && Number(values.giftRecipientThanaId || 0) > 0
            ? Number(values.giftRecipientThanaId)
            : undefined,
        preferredDeliveryDate:
          deliverySlotsEnabled && preferredDeliveryDate
            ? preferredDeliveryDate
            : undefined,
        deliverySlotId:
          deliverySlotsEnabled && deliverySlotId ? deliverySlotId : undefined,
        couponCode: savedCoupon || undefined,
        referralCode:
          loyaltyEnabled && appliedReferralCode
            ? appliedReferralCode
            : undefined,
        redeemPoints:
          loyaltyEnabled && appliedRedeemPoints > 0
            ? appliedRedeemPoints
            : undefined,
        loyaltyVerifyOrderNumber:
          loyaltyEnabled && appliedRedeemPoints > 0 && loyaltyOrderInput.trim()
            ? loyaltyOrderInput.trim().toUpperCase()
            : undefined,
        abandonedCartToken: getStoredAbandonedCartToken(),
        metaTracking: getMetaBrowserContext(),
        items: items.map((i) =>
          i.bundleId
            ? { bundleId: i.bundleId, quantity: i.quantity }
            : {
                productId: i.productId,
                variantId: i.variantId,
                quantity: i.quantity,
              },
        ),
      },
      {
        onSuccess: (res) => {
          setOrderSubmitted(true);
          clearAbandonedCartToken();
          try {
            window.localStorage.removeItem("mishtibag_referral_code");
          } catch {
            // ignore
          }
          const order = res.data;
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem(
              "mishtibag_last_order",
              JSON.stringify(order),
            );
          }
          clearCart();
          toast.success("আপনার অর্ডার সফলভাবে সম্পন্ন হয়েছে!");
          router.push(
            `/order-success?order=${encodeURIComponent(order.orderNumber)}`,
          );
        },
        onError: (err) => {
          toast.error("অর্ডার সম্পন্ন করা যায়নি", {
            description: getErrorMessage(err),
          });
        },
      },
    );
  };

  if (items.length === 0) {
    return (
      <div className="container-page flex max-w-2xl flex-col items-center gap-5 py-20 text-center">
        <span className="flex size-20 items-center justify-center rounded-full border border-border bg-brand-green-tint text-primary">
          <ShoppingBag className="size-9" strokeWidth={1.75} />
        </span>
        <h1 className="text-title text-foreground">
          চেকআউট করার জন্য কার্টে পণ্য যোগ করুন
        </h1>
        <Button asChild size="lg">
          <Link href="/shop">সব পণ্য দেখুন</Link>
        </Button>
      </div>
    );
  }

  const bkashNumber = siteSetting?.bkashNumber || "01700000000";

  return (
    <>
      <PageHero
        title="অর্ডার কনফার্ম করুন"
        eyebrow="Checkout"
        description="সঠিক ঠিকানা ও পেমেন্ট তথ্য দিয়ে সহজেই অর্ডার সম্পন্ন করুন — কোনো লগইন প্রয়োজন নেই।"
        icon={
          <ShieldCheck className="size-6 text-primary" strokeWidth={1.75} />
        }
        crumbs={[
          { label: "হোম", href: "/" },
          { label: "কার্ট", href: "/cart" },
          { label: "চেকআউট" },
        ]}
      />

      <div className="container-page py-8 md:py-12">
        {hasCartAvailabilityIssue && (
          <div className="mb-6 flex flex-col gap-3 rounded-card border border-destructive/40 bg-brand-red-tint p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed font-medium text-destructive">
              {t("availability.checkoutInvalidCart")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleFixInvalidCart}
              className="shrink-0 self-start sm:self-center"
            >
              {t("availability.checkoutFixCart")}
            </Button>
          </div>
        )}
        {isPreOrderCart && !hasCartAvailabilityIssue && (
          <div className="mb-6 rounded-card border border-[#F2A516]/40 bg-[#FEF6E6] px-4 py-3 text-sm leading-relaxed font-medium text-[#9A6506]">
            {preOrderDeliveryWindow
              ? t("availability.preorderOrderNotice").replace(
                  "{date}",
                  preOrderDeliveryWindow,
                )
              : t("availability.preorderOrderNoticeNoDate")}
          </div>
        )}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          {/* Left: Step-like sections */}
          <div className="space-y-6 lg:col-span-7">
            {/* Step 1: Contact */}
            <section className="space-y-5 rounded-card border border-border bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-primary">
                  <User className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">
                    ধাপ ১
                  </p>
                  <h2 className="text-lg leading-snug font-bold text-foreground">
                    গ্রাহকের তথ্য
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="customerName">আপনার নাম *</Label>
                  <Input
                    id="customerName"
                    placeholder="যেমন: মো. করিম উদ্দিন"
                    aria-invalid={Boolean(errors.customerName)}
                    {...register("customerName")}
                  />
                  {errors.customerName && (
                    <p className="text-sm leading-relaxed text-destructive">
                      {errors.customerName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">মোবাইল নম্বর *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="017XXXXXXXX"
                    aria-invalid={Boolean(errors.phone)}
                    {...register("phone")}
                  />
                  {errors.phone && (
                    <p className="text-sm leading-relaxed text-destructive">
                      {errors.phone.message}
                    </p>
                  )}
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("checkout.phoneNotice")}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">ইমেইল (ঐচ্ছিক)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="example@email.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-sm leading-relaxed text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>
            </section>

            {/* Step 2: Address */}
            <section className="space-y-5 rounded-card border border-border bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-primary">
                  <MapPin className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">
                    ধাপ ২
                  </p>
                  <h2 className="text-lg leading-snug font-bold text-foreground">
                    ডেলিভারির ঠিকানা
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>জেলা (District) *</Label>
                  <Controller
                    control={control}
                    name="districtId"
                    render={({ field }) => (
                      <SearchableSelect
                        options={districtOptions}
                        value={field.value ? String(field.value) : ""}
                        onValueChange={(val) => {
                          const num = Number(val);
                          field.onChange(num);
                          setValue("thanaId", 0);
                        }}
                        title={
                          lang === "en" ? "Select District" : "জেলা নির্বাচন করুন"
                        }
                        placeholder={
                          lang === "en" ? "Select District" : "জেলা নির্বাচন করুন"
                        }
                        searchPlaceholder={
                          lang === "en"
                            ? "Search district (Dhaka / ঢাকা)..."
                            : "জেলা খুঁজুন (Dhaka / ঢাকা)..."
                        }
                        emptyText={
                          lang === "en"
                            ? "No district found"
                            : "কোনো জেলা পাওয়া যায়নি"
                        }
                        ariaInvalid={Boolean(errors.districtId)}
                        className="w-full"
                      />
                    )}
                  />
                  {errors.districtId && (
                    <p className="text-sm leading-relaxed text-destructive">
                      {errors.districtId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>থানা / উপজেলা (Thana/Upazila) *</Label>
                  <Controller
                    control={control}
                    name="thanaId"
                    render={({ field }) => (
                      <SearchableSelect
                        disabled={!selectedDistrictId || isThanasLoading}
                        options={thanaOptions}
                        value={field.value ? String(field.value) : ""}
                        onValueChange={(val) => field.onChange(Number(val))}
                        title={
                          lang === "en"
                            ? "Select Thana / Upazila"
                            : "থানা / উপজেলা নির্বাচন করুন"
                        }
                        placeholder={
                          !selectedDistrictId
                            ? lang === "en"
                              ? "Select district first"
                              : "আগে জেলা নির্বাচন করুন"
                            : isThanasLoading
                              ? lang === "en"
                                ? "Loading..."
                                : "লোড হচ্ছে..."
                              : lang === "en"
                                ? "Select Thana / Upazila"
                                : "থানা/উপজেলা নির্বাচন করুন"
                        }
                        searchPlaceholder={
                          lang === "en"
                            ? "Search thana / upazila..."
                            : "থানা/উপজেলা খুঁজুন (Mirpur / মিরপুর)..."
                        }
                        emptyText={
                          lang === "en" ? "No thana found" : "কোনো থানা পাওয়া যায়নি"
                        }
                        ariaInvalid={Boolean(errors.thanaId)}
                        className="w-full"
                      />
                    )}
                  />
                  {errors.thanaId && (
                    <p className="text-sm leading-relaxed text-destructive">
                      {errors.thanaId.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">বিস্তারিত ঠিকানা *</Label>
                <Textarea
                  id="address"
                  rows={2}
                  placeholder="বাসা/হোল্ডিং নম্বর, রোড, এলাকা বা বাজারের নাম লিখুন..."
                  aria-invalid={Boolean(errors.address)}
                  {...register("address")}
                />
                {errors.address && (
                  <p className="text-sm leading-relaxed text-destructive">
                    {errors.address.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="deliveryNote">ডেলিভারি নোট (ঐচ্ছিক)</Label>
                <Input
                  id="deliveryNote"
                  placeholder="যেমন: বিকেল ৫টার পর ডেলিভারি দিলে ভালো হয়"
                  {...register("deliveryNote")}
                />
              </div>

              {giftOptionEnabled && (
                <div className="space-y-4 rounded-card border border-primary/25 bg-brand-green-tint/40 p-4">
                  <Controller
                    control={control}
                    name="isGift"
                    render={({ field }) => (
                      <label
                        htmlFor="checkout-is-gift"
                        className="flex cursor-pointer items-start gap-3"
                      >
                        <Checkbox
                          id="checkout-is-gift"
                          checked={Boolean(field.value)}
                          onCheckedChange={(v) => field.onChange(Boolean(v))}
                          className="mt-1"
                        />
                        <div className="space-y-0.5">
                          <span className="flex items-center gap-1.5 text-base font-bold text-foreground">
                            <Gift className="size-4 text-primary" />
                            {t("gift.toggleTitle")}
                          </span>
                          <p className="text-xs text-muted-foreground">
                            {t("gift.toggleSubtitle")}
                          </p>
                        </div>
                      </label>
                    )}
                  />

                  {isGift && (
                    <div className="space-y-4 border-t border-border/70 pt-3">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="giftRecipientName">
                            {t("gift.recipientName")} *
                          </Label>
                          <Input
                            id="giftRecipientName"
                            className="bg-white"
                            {...register("giftRecipientName")}
                          />
                          {errors.giftRecipientName && (
                            <p className="text-xs font-medium text-destructive">
                              {errors.giftRecipientName.message}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="giftRecipientPhone">
                            {t("gift.recipientPhone")} *
                          </Label>
                          <Input
                            id="giftRecipientPhone"
                            type="tel"
                            className="bg-white"
                            {...register("giftRecipientPhone")}
                          />
                          {errors.giftRecipientPhone && (
                            <p className="text-xs font-medium text-destructive">
                              {errors.giftRecipientPhone.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label>{t("gift.recipientDistrict")} *</Label>
                          <Controller
                            control={control}
                            name="giftRecipientDistrictId"
                            render={({ field }) => (
                              <SearchableSelect
                                options={districtOptions}
                                value={field.value ? String(field.value) : ""}
                                onValueChange={(val) => {
                                  field.onChange(Number(val) || 0);
                                  setValue("giftRecipientThanaId", 0);
                                }}
                                placeholder="জেলা বাছুন"
                              />
                            )}
                          />
                          {errors.giftRecipientDistrictId && (
                            <p className="text-xs font-medium text-destructive">
                              {errors.giftRecipientDistrictId.message}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <Label>{t("gift.recipientThana")} *</Label>
                          <Controller
                            control={control}
                            name="giftRecipientThanaId"
                            render={({ field }) => (
                              <SearchableSelect
                                options={giftThanaOptions}
                                value={field.value ? String(field.value) : ""}
                                onValueChange={(val) =>
                                  field.onChange(Number(val) || 0)
                                }
                                disabled={
                                  !giftRecipientDistrictId ||
                                  isGiftThanasLoading
                                }
                                placeholder="থানা বাছুন"
                              />
                            )}
                          />
                          {errors.giftRecipientThanaId && (
                            <p className="text-xs font-medium text-destructive">
                              {errors.giftRecipientThanaId.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="giftRecipientAddress">
                          {t("gift.recipientAddress")} *
                        </Label>
                        <Textarea
                          id="giftRecipientAddress"
                          rows={2}
                          className="bg-white"
                          {...register("giftRecipientAddress")}
                        />
                        {errors.giftRecipientAddress && (
                          <p className="text-xs font-medium text-destructive">
                            {errors.giftRecipientAddress.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="giftMessage">
                          {t("gift.messageLabel")}
                        </Label>
                        <Textarea
                          id="giftMessage"
                          rows={2}
                          maxLength={300}
                          className="bg-white"
                          placeholder={t("gift.messagePlaceholder")}
                          {...register("giftMessage")}
                        />
                      </div>

                      <div className="space-y-2">
                        <Controller
                          control={control}
                          name="giftHidePrices"
                          render={({ field }) => (
                            <label
                              htmlFor="giftHidePrices"
                              className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium"
                            >
                              <Checkbox
                                id="giftHidePrices"
                                checked={Boolean(field.value)}
                                onCheckedChange={(v) =>
                                  field.onChange(Boolean(v))
                                }
                              />
                              <span>{t("gift.hidePrices")}</span>
                            </label>
                          )}
                        />

                        {siteSetting?.giftWrapEnabled && (
                          <Controller
                            control={control}
                            name="giftWrapSelected"
                            render={({ field }) => (
                              <label
                                htmlFor="giftWrapSelected"
                                className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-semibold text-primary"
                              >
                                <Checkbox
                                  id="giftWrapSelected"
                                  checked={Boolean(field.value)}
                                  onCheckedChange={(v) =>
                                    field.onChange(Boolean(v))
                                  }
                                />
                                <span>
                                  {t("gift.wrapOption", {
                                    label: pick(
                                      siteSetting.giftWrapLabelBn ??
                                        "গিফট র‍্যাপিং",
                                      siteSetting.giftWrapLabelEn ??
                                        "Gift Wrapping",
                                    ),
                                    fee: formatPrice(
                                      siteSetting.giftWrapFee ?? 0,
                                    ),
                                  })}
                                </span>
                              </label>
                            )}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {deliverySlotsEnabled && deliverySlotsData && (
                <div className="space-y-3 rounded-card border border-border bg-brand-green-tint/35 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-bold text-foreground">
                      <Calendar className="size-4 text-primary" />
                      {t("deliverySlots.title")}
                    </span>
                    <Badge variant="outline">
                      {deliverySlotsData.required
                        ? t("deliverySlots.requiredHint")
                        : t("deliverySlots.optionalHint")}
                    </Badge>
                  </div>

                  {availableDeliveryDates.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {t("deliverySlots.noDates")}
                    </p>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-muted-foreground">
                          {t("deliverySlots.selectDate")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {availableDeliveryDates.slice(0, 10).map((d) => {
                            const selected = preferredDeliveryDate === d.date;
                            return (
                              <button
                                key={d.date}
                                type="button"
                                onClick={() => {
                                  if (selected) {
                                    setPreferredDeliveryDate("");
                                    setDeliverySlotId("");
                                  } else {
                                    setPreferredDeliveryDate(d.date);
                                    const firstAvailable = d.slots.find(
                                      (s) => !s.isFull,
                                    );
                                    setDeliverySlotId(
                                      firstAvailable ? firstAvailable.id : "",
                                    );
                                  }
                                }}
                                className={cn(
                                  "min-h-10 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                                  selected
                                    ? "border-primary bg-primary text-white"
                                    : "border-border bg-white text-foreground hover:border-primary/50",
                                )}
                              >
                                {d.date}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {activeDateObj && activeDateObj.slots.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-medium text-muted-foreground">
                            {t("deliverySlots.selectSlot")}
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {activeDateObj.slots.map((slot) => {
                              const selected = deliverySlotId === slot.id;
                              return (
                                <button
                                  key={slot.id}
                                  type="button"
                                  disabled={slot.isFull}
                                  onClick={() =>
                                    setDeliverySlotId(selected ? "" : slot.id)
                                  }
                                  className={cn(
                                    "min-h-11 rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                                    slot.isFull
                                      ? "cursor-not-allowed border-border bg-muted text-muted-foreground opacity-60"
                                      : selected
                                        ? "border-primary bg-brand-mint font-bold text-primary"
                                        : "border-border bg-white text-foreground hover:border-primary/50",
                                  )}
                                >
                                  <span className="block font-bold">
                                    {pick(slot.nameBn, slot.nameEn)} (
                                    {slot.startTime}–{slot.endTime})
                                  </span>
                                  {slot.maxCapacity !== null && (
                                    <span className="text-[11px] opacity-80">
                                      {slot.isFull
                                        ? t("deliverySlots.full")
                                        : t("deliverySlots.remaining", {
                                            count: toBanglaDigits(
                                              slot.remainingCapacity ?? 0,
                                            ),
                                          })}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </section>

            {/* Step 3: Payment Method (COD + bKash ONLY) */}
            <section className="space-y-5 rounded-card border border-border bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-primary">
                  <ShieldCheck className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">
                    ধাপ ৩
                  </p>
                  <h2 className="text-lg leading-snug font-bold text-foreground">
                    পেমেন্ট পদ্ধতি নির্বাচন করুন
                  </h2>
                </div>
              </div>

              <Controller
                control={control}
                name="paymentMethod"
                render={({ field }) => (
                  <RadioGroup
                    value={field.value}
                    onValueChange={(val) => {
                      field.onChange(val);
                      const numItems = items.reduce(
                        (sum, i) => sum + i.quantity,
                        0,
                      );
                      trackMetaEvent("AddPaymentInfo", {
                        value: Math.max(0, subtotal - discount),
                        currency: "BDT",
                        content_type: "product",
                        content_ids: items.map((i) => i.productId),
                        num_items: numItems,
                      });
                    }}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <label
                      htmlFor="pay-cod"
                      className={cn(
                        "flex cursor-pointer items-start gap-3.5 rounded-card border p-4 transition-colors",
                        field.value === "COD"
                          ? "border-primary bg-brand-green-tint"
                          : "border-border bg-white hover:border-primary/50",
                      )}
                    >
                      <RadioGroupItem
                        value="COD"
                        id="pay-cod"
                        className="mt-1"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-bold text-foreground">
                          <Banknote
                            className="size-5 text-primary"
                            strokeWidth={1.75}
                          />
                          <span>ক্যাশ অন ডেলিভারি (COD)</span>
                        </div>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {siteSetting?.codNote || "পণ্য হাতে পেয়ে টাকা পরিশোধ করুন"}
                        </p>
                      </div>
                    </label>

                    <label
                      htmlFor="pay-bkash"
                      className={cn(
                        "flex cursor-pointer items-start gap-3.5 rounded-card border p-4 transition-colors",
                        field.value === "BKASH"
                          ? "border-primary bg-brand-green-tint"
                          : "border-border bg-white hover:border-primary/50",
                      )}
                    >
                      <RadioGroupItem
                        value="BKASH"
                        id="pay-bkash"
                        className="mt-1"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-bold text-foreground">
                          <Smartphone
                            className="size-5 text-primary"
                            strokeWidth={1.75}
                          />
                          <span>বিকাশ (bKash)</span>
                        </div>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          সেন্ড মানি / পেমেন্ট করে TrxID দিন
                        </p>
                      </div>
                    </label>
                  </RadioGroup>
                )}
              />

              {paymentMethod === "BKASH" && (
                <div className="space-y-4 rounded-card border border-border bg-brand-green-tint p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-foreground">
                      <Smartphone
                        className="size-5 text-primary"
                        strokeWidth={1.75}
                      />
                      বিকাশ পেমেন্ট নির্দেশনা
                    </div>
                    <Badge variant="default" className="px-3 py-1 text-sm">
                      পাঠাতে হবে: {formatBDT(grandTotal)}
                    </Badge>
                  </div>

                  <div className="space-y-2 rounded-xl border border-border bg-white p-4">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      আমাদের বিকাশ নম্বর (
                      {siteSetting?.bkashAccountType || "Personal"}):
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-2xl font-bold text-primary">
                        {bkashNumber}
                      </p>
                      <CopyButton value={bkashNumber} label="নম্বর কপি করুন" />
                    </div>
                    <p className="pt-1 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                      {siteSetting?.bkashInstructions ||
                        "১. আপনার বিকাশ অ্যাপ থেকে Send Money / Payment করুন।\n২. পেমেন্ট সম্পন্ন হলে নিচে আপনার বিকাশ নম্বর ও TrxID লিখুন।"}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="bkashSenderNumber">
                        আপনার বিকাশ নম্বর *
                      </Label>
                      <Input
                        id="bkashSenderNumber"
                        type="tel"
                        inputMode="tel"
                        placeholder="01XXXXXXXXX"
                        aria-invalid={Boolean(errors.bkashSenderNumber)}
                        {...register("bkashSenderNumber")}
                      />
                      {errors.bkashSenderNumber && (
                        <p className="text-sm leading-relaxed text-destructive">
                          {errors.bkashSenderNumber.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bkashTrxId">বিকাশ TrxID *</Label>
                      <Input
                        id="bkashTrxId"
                        placeholder="যেমন: 9K7A2B4C1D"
                        aria-invalid={Boolean(errors.bkashTrxId)}
                        className="font-mono"
                        {...register("bkashTrxId")}
                      />
                      {errors.bkashTrxId && (
                        <p className="text-sm leading-relaxed text-destructive">
                          {errors.bkashTrxId.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right: Sticky Review / Order Summary */}
          <aside className="lg:col-span-5">
            <div className="space-y-5 rounded-card border border-border bg-brand-green-tint p-5 sm:p-6 lg:sticky lg:top-24">
              <h2 className="text-xl leading-snug font-bold text-foreground">
                অর্ডার সারাংশ
              </h2>

              {isPreOrderCart && (
                <div className="rounded-xl border border-[#F2A516]/40 bg-[#FEF6E6] px-3 py-2 text-xs leading-relaxed font-medium text-[#9A6506]">
                  {preOrderDeliveryWindow
                    ? t("availability.preorderOrderNotice").replace(
                        "{date}",
                        preOrderDeliveryWindow,
                      )
                    : t("availability.preorderOrderNoticeNoDate")}
                </div>
              )}

              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {items.map((item) => {
                  const offer = calculateCartLineOffer(
                    item.offers,
                    item.variantId,
                    item.quantity,
                  );
                  return (
                    <div
                      key={item.key}
                      className="space-y-2 rounded-xl border border-border bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-brand-green-tint">
                            <Image
                              src={optimizeImageUrl(item.imageUrl, 200)}
                              alt={item.nameBn}
                              fill
                              loading="lazy"
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-base leading-snug font-semibold text-foreground">
                              {item.nameBn}
                            </p>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                              {item.variantName ? `${item.variantName} × ` : ""}
                              {toBanglaDigits(item.quantity)}
                            </p>
                            {offer.freeQuantity > 0 && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                                <Gift className="size-3.5" strokeWidth={1.75} />
                                +{toBanglaDigits(offer.freeQuantity)}টি ফ্রি (৳০)
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="shrink-0 text-base font-bold text-foreground">
                          {formatBDT(
                            (resolvedByKey[item.key]?.unitPrice ??
                              item.unitPrice) * item.quantity,
                          )}
                        </p>
                      </div>
                      <OfferProgressBar
                        compact
                        offers={item.offers}
                        variantId={item.variantId}
                        quantity={item.quantity}
                        unitType={item.unitType ?? (item.unitLabel as UnitType)}
                        variantName={item.variantName}
                        stock={item.stock}
                      />
                    </div>
                  );
                })}
              </div>

              {couponsEnabled && (
                <div className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) =>
                      setCouponInput(e.target.value.toUpperCase())
                    }
                    placeholder="কুপন কোড থাকলে লিখুন"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isValidatingCoupon}
                    onClick={handleApplyCoupon}
                    className="shrink-0"
                  >
                    <Tag strokeWidth={1.75} />
                    প্রয়োগ
                  </Button>
                </div>
              )}

              {loyaltyEnabled && (
                <div className="space-y-3 rounded-xl border border-border bg-white/70 p-3">
                  <div className="flex gap-2">
                    <Input
                      value={referralInput}
                      onChange={(e) =>
                        setReferralInput(e.target.value.toUpperCase())
                      }
                      placeholder={t("loyalty.referralPlaceholder")}
                      className="h-10 font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isValidatingReferral}
                      onClick={handleApplyReferral}
                      className="h-10 shrink-0"
                    >
                      <Award className="size-3.5" />
                      {t("common.apply")}
                    </Button>
                  </div>

                  <div className="space-y-2 border-t border-border/70 pt-2.5">
                    <p className="text-xs font-semibold text-foreground">
                      {t("loyalty.redeemTitle")}
                    </p>
                    <div className="flex gap-2">
                      <Input
                        value={loyaltyOrderInput}
                        onChange={(e) =>
                          setLoyaltyOrderInput(e.target.value.toUpperCase())
                        }
                        placeholder={t("loyalty.redeemVerifyOrderLabel")}
                        className="h-9 font-mono text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isCheckingLoyalty}
                        onClick={handleVerifyLoyalty}
                        className="h-9 shrink-0 text-xs"
                      >
                        {t("loyalty.redeemCheckBtn")}
                      </Button>
                    </div>
                    {verifiedLoyaltyBalance !== null && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] text-primary font-medium">
                          {t("loyalty.redeemAvailableHint", {
                            balance: verifiedLoyaltyBalance,
                            maxDiscount:
                              maxRedeemablePoints *
                              (loyaltyRedeemSettings?.loyaltyRedeemPointValueBdt ??
                                1),
                          })}
                        </p>
                        {maxRedeemablePoints > 0 && (
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              min={0}
                              max={maxRedeemablePoints}
                              value={redeemPointsInput || ""}
                              onChange={(e) =>
                                setRedeemPointsInput(
                                  Math.min(
                                    maxRedeemablePoints,
                                    Math.max(0, Number(e.target.value) || 0),
                                  ),
                                )
                              }
                              placeholder={t("loyalty.redeemPointsLabel")}
                              className="h-9 text-xs"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setRedeemPointsInput(maxRedeemablePoints)
                              }
                              className="h-9 shrink-0 text-xs"
                            >
                              Max
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <Separator className="bg-border" />

              {progressBarEnabled && (
                <FreeDeliveryProgressHint
                  subtotal={Math.max(0, subtotal - discount)}
                  threshold={siteSetting?.freeDeliveryThreshold}
                />
              )}

              <div className="space-y-2.5 text-base leading-relaxed">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    পণ্যের মূল্য (Subtotal)
                  </span>
                  <span className="font-bold">{formatBDT(subtotal)}</span>
                </div>
                {bulkSavings > 0 && (
                  <div className="flex justify-between text-sm font-semibold text-primary">
                    <span>{t("bulkPricing.savingsTotal")}</span>
                    <span>-{formatBDT(bulkSavings)}</span>
                  </div>
                )}
                {discount > 0 && (
                  <div className="flex justify-between font-semibold text-primary">
                    <span>কুপন ছাড় ({savedCoupon})</span>
                    <span>-{formatBDT(discount)}</span>
                  </div>
                )}
                {referralDiscount > 0 && (
                  <div className="flex justify-between font-semibold text-primary">
                    <span>
                      {t("loyalty.referralDiscountRow")} ({appliedReferralCode})
                    </span>
                    <span>-{formatBDT(referralDiscount)}</span>
                  </div>
                )}
                {loyaltyDiscount > 0 && (
                  <div className="flex justify-between font-semibold text-primary">
                    <span>
                      {t("loyalty.loyaltyDiscountRow", {
                        points: appliedRedeemPoints,
                      })}
                    </span>
                    <span>-{formatBDT(loyaltyDiscount)}</span>
                  </div>
                )}
                {giftWrapFee > 0 && (
                  <div className="flex justify-between font-semibold text-primary">
                    <span>{t("gift.wrapFeeRow")}</span>
                    <span>+{formatBDT(giftWrapFee)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    ডেলিভারি চার্জ{" "}
                    {deliveryInfo ? `(${deliveryInfo.zoneName})` : ""}
                  </span>
                  <span className="font-bold">
                    {!selectedDistrictId ? (
                      <span className="text-sm font-medium text-muted-foreground">
                        জেলা বাছুন
                      </span>
                    ) : deliveryInfo?.isFreeDelivery ? (
                      <span className="text-primary">ফ্রি! (৳০)</span>
                    ) : (
                      formatBDT(deliveryCharge)
                    )}
                  </span>
                </div>
              </div>

              <Separator className="bg-border" />

              <div className="flex items-baseline justify-between">
                <span className="text-base font-bold text-foreground">
                  সর্বমোট পরিশোধযোগ্য
                </span>
                <span className="text-2xl leading-snug font-bold text-primary sm:text-3xl">
                  {formatBDT(grandTotal)}
                </span>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting || hasCartAvailabilityIssue}
                className="h-12 w-full text-base font-bold"
              >
                {isSubmitting ? (
                  <>
                    <Spinner className="size-4" />
                    অর্ডার প্রক্রিয়াধীন...
                  </>
                ) : (
                  <>
                    <CheckCircle2 />
                    অর্ডার কনফার্ম করুন ({formatBDT(grandTotal)})
                  </>
                )}
              </Button>
            </div>
          </aside>
        </form>
      </div>
    </>
  );
}
