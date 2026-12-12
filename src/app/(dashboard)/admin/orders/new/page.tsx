"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Gift,
  MapPin,
  Minus,
  Package,
  Phone,
  Plus,
  Printer,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createManualOrder,
  getAdminProducts,
  lookupCustomerByPhone,
  previewManualOrder,
} from "@/api";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { OfferProgressBar } from "@/components/shared/OfferProgressBar";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
  useDistricts,
  useSiteSettings,
  useThanas,
  useValidateCoupon,
} from "@/hooks";
import { useDebouncedValue } from "@/hooks/useUrlFilters";
import { getEffectiveAvailability } from "@/lib/availability";
import { calculateCartLineOffer, ORDER_SOURCE_LABELS } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/bn";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type {
  AvailabilityStatus,
  ManualOrderSource,
  Order,
  PaymentStatus,
} from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";
import {
  type ManualOrderFormValues,
  manualOrderZodSchema,
  normalizeBdPhoneInput,
} from "@/validation";

interface ManualCartLine {
  key: string;
  productId: string;
  variantId: string | null;
  quantity: number;
}

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
const MANUAL_SOURCES: ManualOrderSource[] = [
  "FACEBOOK",
  "WHATSAPP",
  "PHONE",
  "OTHER",
];

function getAvailabilityBadgeInfo(
  status: AvailabilityStatus,
  t: (key: TranslationKey) => string,
): { label: string; className: string } | null {
  if (status === "PRE_ORDER") {
    return {
      label: t("availability.PRE_ORDER"),
      className:
        "border border-[#F2A516]/40 bg-[#FEF6E6] px-2 py-0 text-[11px] text-[#9A6506]",
    };
  }
  if (status === "COMING_SOON") {
    return {
      label: t("availability.COMING_SOON"),
      className:
        "border border-border bg-muted px-2 py-0 text-[11px] text-muted-foreground",
    };
  }
  if (status === "OUT_OF_SEASON") {
    return {
      label: t("availability.OUT_OF_SEASON"),
      className:
        "border border-border bg-muted px-2 py-0 text-[11px] text-muted-foreground",
    };
  }
  return null;
}

function ManualOrderContent() {
  const qc = useQueryClient();
  const { t, lang, pick, formatPrice, formatNumber, orderStatusLabel } =
    useTranslation();
  const giftOptionEnabled = useFeatureFlag("giftOption");
  const loyaltyEnabled = useFeatureFlag("loyaltyReferral");
  const [customerLoyaltyBalance, setCustomerLoyaltyBalance] = useState<
    number | null
  >(null);
  const [manualRedeemPoints, setManualRedeemPoints] = useState("");
  const [manualReferralCode, setManualReferralCode] = useState("");
  const { data: settingsRes } = useSiteSettings();
  const siteSetting = settingsRes?.data;

  const [lines, setLines] = useState<ManualCartLine[]>([]);
  const [selectedPickerProductId, setSelectedPickerProductId] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [lookupStatus, setLookupStatus] = useState<
    "idle" | "loading" | "found" | "not_found"
  >("idle");
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const pendingThanaIdRef = useRef<number | null>(null);
  const skipNextDistrictResetRef = useRef(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ManualOrderFormValues>({
    resolver: zodResolver(manualOrderZodSchema),
    defaultValues: {
      customerName: "",
      phone: "",
      email: "",
      districtId: 0,
      thanaId: 0,
      address: "",
      deliveryNote: "",
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      bkashSenderNumber: "",
      bkashTrxId: "",
      orderSource: "FACEBOOK",
      orderStatus: "CONFIRMED",
      adminNote: "",
      overrideDelivery: false,
      deliveryChargeOverride: "",
      deliveryOverrideReason: "",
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
  const paymentMethod = watch("paymentMethod");
  const overrideDelivery = watch("overrideDelivery");
  const deliveryChargeOverrideRaw = watch("deliveryChargeOverride");
  const isGift = Boolean(watch("isGift"));
  const giftWrapSelected = Boolean(watch("giftWrapSelected"));
  const giftRecipientDistrictId = Number(watch("giftRecipientDistrictId") || 0);
  const giftRecipientThanaId = Number(watch("giftRecipientThanaId") || 0);

  // Load districts, thanas, and active products with variants & offers
  const { data: districtsRes } = useDistricts();
  const allDistricts = districtsRes?.data || [];
  const { data: thanasRes, isLoading: isThanasLoading } =
    useThanas(selectedDistrictId);
  const thanas = thanasRes?.data || [];
  const { data: giftThanasRes, isLoading: isGiftThanasLoading } = useThanas(
    giftRecipientDistrictId,
  );
  const giftThanas = giftThanasRes?.data || [];
  const giftThanaOptions = useMemo<SearchableSelectOption[]>(
    () =>
      giftThanas.map((th) => ({
        value: String(th.id),
        label: `${th.nameBn} (${th.nameEn})`,
        searchText: `${th.nameBn} ${th.nameEn}`,
      })),
    [giftThanas],
  );

  const { data: productsRes, isLoading: isProductsLoading } = useQuery({
    queryKey: ["admin-manual-order-products"],
    queryFn: () => getAdminProducts({ limit: 100, status: "active" }),
  });
  const allProducts = productsRes?.data || [];
  const productMap = useMemo(
    () => new Map(allProducts.map((p) => [p.id, p])),
    [allProducts],
  );

  // Restore thana once district's thanas load after customer lookup auto-fill
  useEffect(() => {
    if (
      pendingThanaIdRef.current &&
      thanas.some((th) => th.id === pendingThanaIdRef.current)
    ) {
      setValue("thanaId", pendingThanaIdRef.current, { shouldValidate: true });
      pendingThanaIdRef.current = null;
    }
  }, [thanas, setValue]);

  // Reset thana when district manually changes
  const prevDistrictRef = useRef(selectedDistrictId);
  useEffect(() => {
    if (prevDistrictRef.current !== selectedDistrictId) {
      prevDistrictRef.current = selectedDistrictId;
      if (skipNextDistrictResetRef.current) {
        skipNextDistrictResetRef.current = false;
        return;
      }
      setValue("thanaId", 0);
    }
  }, [selectedDistrictId, setValue]);

  const districtOptions = useMemo<SearchableSelectOption[]>(
    () =>
      allDistricts.map((d) => ({
        value: String(d.id),
        label: `${d.nameBn} (${d.nameEn})`,
        searchText: `${d.nameBn} ${d.nameEn} ${d.divisionBn} ${d.divisionEn}`,
      })),
    [allDistricts],
  );

  const thanaOptions = useMemo<SearchableSelectOption[]>(
    () =>
      thanas.map((th) => ({
        value: String(th.id),
        label: `${th.nameBn} (${th.nameEn})`,
        searchText: `${th.nameBn} ${th.nameEn}`,
      })),
    [thanas],
  );

  const productOptions = useMemo<SearchableSelectOption[]>(
    () =>
      allProducts.map((p) => {
        const eff = getEffectiveAvailability(p);
        const price = p.salePrice ?? p.basePrice;
        const badgeInfo = getAvailabilityBadgeInfo(eff, t);
        const statusSuffix = badgeInfo ? ` · ${badgeInfo.label}` : "";
        return {
          value: p.id,
          label: `${pick(p.nameBn, p.nameEn)} — ${formatPrice(price)}${statusSuffix}`,
          searchText: `${p.nameBn} ${p.nameEn} ${p.slug}`,
        };
      }),
    [allProducts, pick, formatPrice, t],
  );

  // Local subtotal estimate solely for coupon validation API
  const localSubtotal = useMemo(() => {
    return lines.reduce((sum, line) => {
      const product = productMap.get(line.productId);
      if (!product) return sum;
      const activeVariants = (product.variants || []).filter((v) => v.isActive);
      const variant = line.variantId
        ? activeVariants.find((v) => v.id === line.variantId)
        : null;
      const unitPrice = variant
        ? (variant.salePrice ?? variant.price)
        : (product.salePrice ?? product.basePrice);
      return sum + unitPrice * line.quantity;
    }, 0);
  }, [lines, productMap]);

  const { mutate: checkCoupon, isPending: isValidatingCoupon } =
    useValidateCoupon();

  const handlePhoneBlur = async (rawPhone: string) => {
    const normalized = normalizeBdPhoneInput(rawPhone.trim());
    if (!BD_PHONE_REGEX.test(normalized)) {
      setLookupStatus("idle");
      return;
    }
    setLookupStatus("loading");
    try {
      const res = await lookupCustomerByPhone(normalized);
      const data = res.data;
      setCustomerLoyaltyBalance(data?.loyaltyPointsBalance ?? 0);
      if (data?.found) {
        if (data.customerName) {
          setValue("customerName", data.customerName, { shouldValidate: true });
        }
        if (data.address) {
          setValue("address", data.address, { shouldValidate: true });
        }
        if (data.districtId) {
          if (data.thanaId) {
            pendingThanaIdRef.current = data.thanaId;
          }
          if (data.districtId !== selectedDistrictId) {
            skipNextDistrictResetRef.current = true;
            setValue("districtId", data.districtId, { shouldValidate: true });
          } else if (data.thanaId) {
            setValue("thanaId", data.thanaId, { shouldValidate: true });
            pendingThanaIdRef.current = null;
          }
        }
        setLookupStatus("found");
        toast.success(t("admin.manualOrder.autofilled"));
      } else {
        setLookupStatus("not_found");
      }
    } catch {
      setLookupStatus("idle");
    }
  };

  const handleAddProduct = (productId: string) => {
    const product = productMap.get(productId);
    if (!product) return;

    const eff = getEffectiveAvailability(product);
    if (eff === "COMING_SOON") {
      toast.error(t("admin.manualOrder.comingSoonBlocked"));
      return;
    }
    if (eff === "OUT_OF_SEASON") {
      toast.error(t("admin.manualOrder.outOfSeasonBlocked"));
      return;
    }

    const existingPreOrder = lines.some((l) => {
      const p = productMap.get(l.productId);
      return p ? getEffectiveAvailability(p) === "PRE_ORDER" : false;
    });
    const existingAvailable = lines.some((l) => {
      const p = productMap.get(l.productId);
      return p ? getEffectiveAvailability(p) !== "PRE_ORDER" : false;
    });

    if (
      (eff === "PRE_ORDER" && existingAvailable) ||
      (eff !== "PRE_ORDER" && existingPreOrder)
    ) {
      toast.error(t("admin.manualOrder.mixedCartError"));
      return;
    }

    const activeVariants = (product.variants || []).filter((v) => v.isActive);
    const defaultVariant =
      activeVariants.find((v) => v.stock > 0) ?? activeVariants[0] ?? null;
    const variantId = defaultVariant?.id ?? null;
    const lineKey = `${product.id}:${variantId ?? "base"}`;

    setLines((prev) => {
      const idx = prev.findIndex((item) => item.key === lineKey);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          key: lineKey,
          productId: product.id,
          variantId,
          quantity: 1,
        },
      ];
    });
    setSelectedPickerProductId("");
  };

  const updateLineQuantity = (lineKey: string, nextQty: number) => {
    const safeQty = Math.max(1, Math.round(nextQty));
    setLines((prev) =>
      prev.map((item) =>
        item.key === lineKey ? { ...item, quantity: safeQty } : item,
      ),
    );
  };

  const updateLineVariant = (oldKey: string, newVariantId: string) => {
    setLines((prev) => {
      const current = prev.find((l) => l.key === oldKey);
      if (!current) return prev;
      const newKey = `${current.productId}:${newVariantId || "base"}`;
      const existingTarget = prev.find(
        (l) => l.key === newKey && l.key !== oldKey,
      );
      if (existingTarget) {
        return prev
          .filter((l) => l.key !== oldKey)
          .map((l) =>
            l.key === newKey
              ? { ...l, quantity: l.quantity + current.quantity }
              : l,
          );
      }
      return prev.map((l) =>
        l.key === oldKey
          ? { ...l, key: newKey, variantId: newVariantId || null }
          : l,
      );
    });
  };

  const removeLine = (lineKey: string) => {
    setLines((prev) => prev.filter((item) => item.key !== lineKey));
  };

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    checkCoupon(
      { code, subtotal: localSubtotal },
      {
        onSuccess: (res) => {
          setAppliedCouponCode(res.data.code);
          setCouponInput(res.data.code);
          setCouponFeedback({
            ok: true,
            message: `${res.data.code} · -${formatPrice(res.data.discount)}`,
          });
        },
        onError: (err) => {
          setAppliedCouponCode("");
          setCouponFeedback({ ok: false, message: getErrorMessage(err) });
        },
      },
    );
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode("");
    setCouponInput("");
    setCouponFeedback(null);
  };

  // Debounced server preview request
  const parsedOverride =
    overrideDelivery &&
    deliveryChargeOverrideRaw !== undefined &&
    deliveryChargeOverrideRaw.trim() !== "" &&
    Number.isInteger(Number(deliveryChargeOverrideRaw.trim())) &&
    Number(deliveryChargeOverrideRaw.trim()) >= 0
      ? Number(deliveryChargeOverrideRaw.trim())
      : undefined;

  const previewInput = useMemo(
    () => ({
      districtId: selectedDistrictId,
      thanaId: selectedThanaId,
      couponCode: appliedCouponCode || undefined,
      deliveryChargeOverride: parsedOverride,
      isGift: giftOptionEnabled ? isGift : undefined,
      giftWrapSelected:
        giftOptionEnabled && isGift ? giftWrapSelected : undefined,
      giftRecipientDistrictId:
        giftOptionEnabled && isGift && giftRecipientDistrictId > 0
          ? giftRecipientDistrictId
          : undefined,
      giftRecipientThanaId:
        giftOptionEnabled && isGift && giftRecipientThanaId > 0
          ? giftRecipientThanaId
          : undefined,
      customerPhone: loyaltyEnabled
        ? watch("phone")?.trim() || undefined
        : undefined,
      redeemPoints:
        loyaltyEnabled && Number(manualRedeemPoints) > 0
          ? Number(manualRedeemPoints)
          : undefined,
      referralCode:
        loyaltyEnabled && manualReferralCode.trim()
          ? manualReferralCode.trim().toUpperCase()
          : undefined,
      items: lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        quantity: l.quantity,
      })),
    }),
    [
      selectedDistrictId,
      selectedThanaId,
      appliedCouponCode,
      parsedOverride,
      giftOptionEnabled,
      isGift,
      giftWrapSelected,
      giftRecipientDistrictId,
      giftRecipientThanaId,
      loyaltyEnabled,
      manualRedeemPoints,
      manualReferralCode,
      watch,
      lines,
    ],
  );

  const debouncedPreviewInput = useDebouncedValue(previewInput, 300);
  const canPreview =
    debouncedPreviewInput.districtId > 0 &&
    debouncedPreviewInput.thanaId > 0 &&
    debouncedPreviewInput.items.length > 0;

  const {
    data: previewRes,
    isFetching: isPreviewFetching,
    error: previewError,
  } = useQuery({
    queryKey: ["admin-manual-order-preview", debouncedPreviewInput],
    queryFn: () => previewManualOrder(debouncedPreviewInput),
    enabled: canPreview,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const previewData = canPreview ? previewRes?.data : undefined;

  const { mutate: submitManualOrder, isPending: isSubmitting } = useMutation({
    mutationFn: createManualOrder,
    onSuccess: (res) => {
      setCreatedOrder(res.data);
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-manual-order-products"] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["admin-analytics"] });
      toast.success(t("admin.manualOrder.successTitle"));
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const onSubmit = (values: ManualOrderFormValues) => {
    if (lines.length === 0) {
      toast.error(t("admin.manualOrder.noItemsYet"));
      return;
    }

    submitManualOrder({
      customerName: values.customerName,
      phone: values.phone,
      email: values.email || undefined,
      address: values.address,
      districtId: values.districtId,
      thanaId: values.thanaId,
      deliveryNote: values.deliveryNote || undefined,
      couponCode: appliedCouponCode || undefined,
      paymentMethod: values.paymentMethod,
      paymentStatus: values.paymentStatus,
      bkashSenderNumber:
        values.paymentMethod === "BKASH" && values.bkashSenderNumber?.trim()
          ? values.bkashSenderNumber.trim()
          : undefined,
      bkashTrxId:
        values.paymentMethod === "BKASH" && values.bkashTrxId?.trim()
          ? values.bkashTrxId.trim().toUpperCase()
          : undefined,
      orderSource: values.orderSource,
      orderStatus: values.orderStatus,
      adminNote: values.adminNote?.trim() || undefined,
      deliveryChargeOverride:
        values.overrideDelivery && parsedOverride !== undefined
          ? parsedOverride
          : undefined,
      deliveryOverrideReason: values.overrideDelivery
        ? values.deliveryOverrideReason?.trim()
        : undefined,
      isGift: giftOptionEnabled ? Boolean(values.isGift) : undefined,
      giftMessage:
        giftOptionEnabled && values.isGift
          ? values.giftMessage?.trim() || undefined
          : undefined,
      giftHidePrices:
        giftOptionEnabled && values.isGift
          ? Boolean(values.giftHidePrices)
          : undefined,
      giftWrapSelected:
        giftOptionEnabled && values.isGift
          ? Boolean(values.giftWrapSelected)
          : undefined,
      giftRecipientName:
        giftOptionEnabled && values.isGift
          ? values.giftRecipientName?.trim() || undefined
          : undefined,
      giftRecipientPhone:
        giftOptionEnabled && values.isGift
          ? values.giftRecipientPhone?.trim() || undefined
          : undefined,
      giftRecipientAddress:
        giftOptionEnabled && values.isGift
          ? values.giftRecipientAddress?.trim() || undefined
          : undefined,
      giftRecipientDistrictId:
        giftOptionEnabled && values.isGift && values.giftRecipientDistrictId
          ? values.giftRecipientDistrictId
          : undefined,
      giftRecipientThanaId:
        giftOptionEnabled && values.isGift && values.giftRecipientThanaId
          ? values.giftRecipientThanaId
          : undefined,
      redeemPoints:
        loyaltyEnabled && Number(manualRedeemPoints) > 0
          ? Number(manualRedeemPoints)
          : undefined,
      referralCode:
        loyaltyEnabled && manualReferralCode.trim()
          ? manualReferralCode.trim().toUpperCase()
          : undefined,
      items: lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        quantity: l.quantity,
      })),
    });
  };

  const handleResetForNewOrder = () => {
    setCreatedOrder(null);
    setLines([]);
    setSelectedPickerProductId("");
    setCouponInput("");
    setAppliedCouponCode("");
    setCouponFeedback(null);
    setLookupStatus("idle");
    setCustomerLoyaltyBalance(null);
    setManualRedeemPoints("");
    setManualReferralCode("");
    pendingThanaIdRef.current = null;
    reset({
      customerName: "",
      phone: "",
      email: "",
      districtId: 0,
      thanaId: 0,
      address: "",
      deliveryNote: "",
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      bkashSenderNumber: "",
      bkashTrxId: "",
      orderSource: "FACEBOOK",
      orderStatus: "CONFIRMED",
      adminNote: "",
      overrideDelivery: false,
      deliveryChargeOverride: "",
      deliveryOverrideReason: "",
      isGift: false,
      giftMessage: "",
      giftHidePrices: false,
      giftWrapSelected: false,
      giftRecipientName: "",
      giftRecipientPhone: "",
      giftRecipientAddress: "",
      giftRecipientDistrictId: 0,
      giftRecipientThanaId: 0,
    });
  };

  if (createdOrder) {
    const srcInfo = ORDER_SOURCE_LABELS[createdOrder.orderSource ?? "OTHER"];
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-4">
        <div className="space-y-5 rounded-2xl border border-primary/25 bg-white p-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-brand-mint text-primary">
              <CheckCircle2 className="size-8" strokeWidth={1.75} />
            </span>
            <h1 className="text-xl font-bold leading-[1.35] text-foreground">
              {t("admin.manualOrder.successTitle")}
            </h1>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="soft" className="px-3 py-1 font-mono text-sm">
                {createdOrder.orderNumber}
              </Badge>
              {createdOrder.orderSource && (
                <Badge variant="plain" className={srcInfo.color}>
                  {lang === "en" ? srcInfo.en : srcInfo.bn}
                </Badge>
              )}
            </div>
          </div>

          <Separator />

          <div className="space-y-2 rounded-xl border border-border bg-brand-green-tint p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t("admin.manualOrder.nameLabel")}
              </span>
              <span className="font-semibold text-foreground">
                {createdOrder.customerName} ({createdOrder.phone})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="shrink-0 text-muted-foreground">
                {t("admin.manualOrder.addressLabel")}
              </span>
              <span className="text-right text-foreground">
                {createdOrder.address}, {createdOrder.thanaName},{" "}
                {createdOrder.districtName}
              </span>
            </div>
            <Separator className="my-2" />
            {createdOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2 text-xs">
                <span className="text-foreground">
                  {pick(item.productNameBn, item.productNameEn)}
                  {item.variantName ? ` (${item.variantName})` : ""} ×{" "}
                  {formatNumber(item.quantity)}
                  {item.freeQuantity > 0
                    ? ` (+${formatNumber(item.freeQuantity)} ${t("common.free")})`
                    : ""}
                </span>
                <span className="font-semibold">
                  {formatPrice(item.lineTotal)}
                </span>
              </div>
            ))}
            <Separator className="my-2" />
            <div className="flex justify-between text-base font-extrabold text-primary">
              <span>{t("common.grandTotal")}</span>
              <span>{formatPrice(createdOrder.grandTotal)}</span>
            </div>
          </div>

          <div className="no-print grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <Button asChild className="min-h-11 gap-1.5">
              <Link href={`/admin/orders?orderId=${createdOrder.id}`}>
                <ShoppingBag className="size-4" strokeWidth={1.75} />
                {t("admin.manualOrder.openOrder")}
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
              className="min-h-11 gap-1.5"
            >
              <Printer className="size-4" strokeWidth={1.75} />
              {t("admin.manualOrder.printInvoice")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleResetForNewOrder}
              className="min-h-11 gap-1.5"
            >
              <Plus className="size-4" strokeWidth={1.75} />
              {t("admin.manualOrder.createAnother")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("admin.manualOrder.title")}
        description={t("admin.manualOrder.subtitle")}
        actions={
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/admin/orders">
              <ArrowLeft className="size-4" strokeWidth={1.75} />
              {t("admin.manualOrder.backToOrders")}
            </Link>
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="min-w-0 space-y-5 lg:col-span-7">
          {/* 1. Customer */}
          <section className="space-y-4 rounded-card border border-border bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-bold leading-[1.35]">
              <User className="size-4 text-primary" strokeWidth={1.75} />
              {t("admin.manualOrder.sectionCustomer")}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="manual-phone">
                  {t("admin.manualOrder.phoneLabel")} *
                </Label>
                <Input
                  id="manual-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="017XXXXXXXX"
                  {...register("phone", {
                    onBlur: (e) => handlePhoneBlur(e.target.value),
                  })}
                />
                {errors.phone ? (
                  <p className="text-xs font-medium text-destructive">
                    {errors.phone.message}
                  </p>
                ) : lookupStatus === "loading" ? (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Spinner className="size-3" /> {t("common.loading")}
                  </p>
                ) : lookupStatus === "found" ? (
                  <p className="text-xs font-medium text-primary">
                    {t("admin.manualOrder.autofilled")}
                  </p>
                ) : lookupStatus === "not_found" ? (
                  <p className="text-xs text-muted-foreground">
                    {t("admin.manualOrder.newCustomerHint")}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {t("admin.manualOrder.phoneHint")}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="manual-name">
                  {t("admin.manualOrder.nameLabel")} *
                </Label>
                <Input
                  id="manual-name"
                  placeholder="যেমন: মো. আরিফুল ইসলাম"
                  {...register("customerName")}
                />
                {errors.customerName && (
                  <p className="text-xs font-medium text-destructive">
                    {errors.customerName.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* 2. Address */}
          <section className="space-y-4 rounded-card border border-border bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-bold leading-[1.35]">
              <MapPin className="size-4 text-primary" strokeWidth={1.75} />
              {t("admin.manualOrder.sectionAddress")}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("admin.manualOrder.districtLabel")} *</Label>
                <Controller
                  name="districtId"
                  control={control}
                  render={({ field }) => (
                    <SearchableSelect
                      options={districtOptions}
                      value={field.value ? String(field.value) : ""}
                      onValueChange={(val) => field.onChange(Number(val) || 0)}
                      placeholder={t("admin.manualOrder.districtSelect")}
                      searchPlaceholder={t("admin.manualOrder.districtSearch")}
                    />
                  )}
                />
                {errors.districtId && (
                  <p className="text-xs font-medium text-destructive">
                    {errors.districtId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>{t("admin.manualOrder.thanaLabel")} *</Label>
                <Controller
                  name="thanaId"
                  control={control}
                  render={({ field }) => (
                    <SearchableSelect
                      options={thanaOptions}
                      value={field.value ? String(field.value) : ""}
                      onValueChange={(val) => field.onChange(Number(val) || 0)}
                      disabled={!selectedDistrictId || isThanasLoading}
                      placeholder={
                        isThanasLoading
                          ? t("common.loading")
                          : t("admin.manualOrder.thanaSelect")
                      }
                      searchPlaceholder={t("admin.manualOrder.thanaSearch")}
                    />
                  )}
                />
                {errors.thanaId && (
                  <p className="text-xs font-medium text-destructive">
                    {errors.thanaId.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="manual-address">
                {t("admin.manualOrder.addressLabel")} *
              </Label>
              <Textarea
                id="manual-address"
                rows={2}
                placeholder="বাসা/হোল্ডিং নম্বর, রোড, এলাকা বা ল্যান্ডমার্ক"
                {...register("address")}
              />
              {errors.address && (
                <p className="text-xs font-medium text-destructive">
                  {errors.address.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="manual-delivery-note">
                {t("admin.manualOrder.deliveryNoteLabel")}
              </Label>
              <Input
                id="manual-delivery-note"
                placeholder={t("admin.manualOrder.deliveryNotePlaceholder")}
                {...register("deliveryNote")}
              />
            </div>

            {giftOptionEnabled && (
              <div className="space-y-3 rounded-xl border border-primary/25 bg-brand-green-tint/40 p-4">
                <Controller
                  name="isGift"
                  control={control}
                  render={({ field }) => (
                    <label
                      htmlFor="manual-is-gift"
                      className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-bold text-foreground"
                    >
                      <Checkbox
                        id="manual-is-gift"
                        checked={Boolean(field.value)}
                        onCheckedChange={(v) => field.onChange(Boolean(v))}
                      />
                      <Gift className="size-4 text-primary" />
                      <span>{t("gift.toggleTitle")}</span>
                    </label>
                  )}
                />
                {isGift && (
                  <div className="space-y-3 border-t border-border/70 pt-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>{t("gift.recipientName")} *</Label>
                        <Input
                          className="bg-white"
                          {...register("giftRecipientName")}
                        />
                        {errors.giftRecipientName && (
                          <p className="text-xs text-destructive">
                            {errors.giftRecipientName.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("gift.recipientPhone")} *</Label>
                        <Input
                          className="bg-white"
                          {...register("giftRecipientPhone")}
                        />
                        {errors.giftRecipientPhone && (
                          <p className="text-xs text-destructive">
                            {errors.giftRecipientPhone.message}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                                !giftRecipientDistrictId || isGiftThanasLoading
                              }
                              placeholder="থানা বাছুন"
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("gift.recipientAddress")} *</Label>
                      <Textarea
                        rows={2}
                        className="bg-white"
                        {...register("giftRecipientAddress")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("gift.messageLabel")}</Label>
                      <Textarea
                        rows={2}
                        className="bg-white"
                        {...register("giftMessage")}
                      />
                    </div>
                    <div className="flex flex-wrap gap-4">
                      <Controller
                        control={control}
                        name="giftHidePrices"
                        render={({ field }) => (
                          <label
                            htmlFor="manual-gift-hide-prices"
                            className="flex cursor-pointer items-center gap-2 text-xs font-medium"
                          >
                            <Checkbox
                              id="manual-gift-hide-prices"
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
                              htmlFor="manual-gift-wrap"
                              className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-primary"
                            >
                              <Checkbox
                                id="manual-gift-wrap"
                                checked={Boolean(field.value)}
                                onCheckedChange={(v) =>
                                  field.onChange(Boolean(v))
                                }
                              />
                              <span>
                                {t("gift.wrapOption", {
                                  label: pick(
                                    siteSetting.giftWrapLabelBn ?? "গিফট র‍্যাপিং",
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
          </section>

          {/* 3. Products & Quantity */}
          <section className="space-y-4 rounded-card border border-border bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-bold leading-[1.35]">
              <Package className="size-4 text-primary" strokeWidth={1.75} />
              {t("admin.manualOrder.sectionItems")} *
            </h2>

            <SearchableSelect
              options={productOptions}
              value={selectedPickerProductId}
              onValueChange={(pid) => {
                setSelectedPickerProductId(pid);
                if (pid) {
                  handleAddProduct(pid);
                }
              }}
              disabled={isProductsLoading}
              placeholder={
                isProductsLoading
                  ? t("common.loading")
                  : t("admin.manualOrder.pickProductPlaceholder")
              }
              searchPlaceholder={t("admin.manualOrder.pickProductPlaceholder")}
            />

            {lines.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-brand-green-tint/60 p-5 text-center text-sm text-muted-foreground">
                {t("admin.manualOrder.noItemsYet")}
              </div>
            ) : (
              <div className="space-y-3">
                {lines.map((line) => {
                  const product = productMap.get(line.productId);
                  if (!product) return null;
                  const activeVariants = (product.variants || []).filter(
                    (v) => v.isActive,
                  );
                  const currentVariant = line.variantId
                    ? activeVariants.find((v) => v.id === line.variantId)
                    : null;
                  const eff = getEffectiveAvailability(product);
                  const badgeInfo = getAvailabilityBadgeInfo(eff, t);
                  const unitPrice = currentVariant
                    ? (currentVariant.salePrice ?? currentVariant.price)
                    : (product.salePrice ?? product.basePrice);
                  const stockValue =
                    eff === "PRE_ORDER"
                      ? (product.preOrderRemaining ?? undefined)
                      : currentVariant
                        ? currentVariant.stock
                        : product.stock;
                  const offerCalc = calculateCartLineOffer(
                    product.offers,
                    line.variantId,
                    line.quantity,
                  );
                  const matchedOfferTitle =
                    offerCalc.matchedOffer?.title ||
                    offerCalc.activeOffer?.title ||
                    t("nav.offers");

                  return (
                    <div
                      key={line.key}
                      className="space-y-3 rounded-xl border border-border bg-brand-green-tint/50 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-bold text-foreground">
                              {pick(product.nameBn, product.nameEn)}
                            </p>
                            {badgeInfo && (
                              <Badge
                                variant="plain"
                                className={badgeInfo.className}
                              >
                                {badgeInfo.label}
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span>{formatPrice(unitPrice)}</span>
                            <span>·</span>
                            {eff === "PRE_ORDER" ? (
                              <span>
                                {product.preOrderRemaining !== null &&
                                product.preOrderRemaining !== undefined
                                  ? t(
                                      "admin.manualOrder.preOrderRemainingLabel",
                                      {
                                        count: formatNumber(
                                          product.preOrderRemaining,
                                        ),
                                      },
                                    )
                                  : t("availability.PRE_ORDER")}
                              </span>
                            ) : (
                              <span>
                                {t("admin.manualOrder.stockLabel", {
                                  count: formatNumber(stockValue ?? 0),
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => removeLine(line.key)}
                          aria-label={t("common.delete")}
                          className="text-destructive hover:bg-brand-red-tint"
                        >
                          <Trash2 className="size-4" strokeWidth={1.75} />
                        </Button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        {activeVariants.length > 0 && (
                          <Select
                            value={line.variantId || ""}
                            onValueChange={(val) =>
                              updateLineVariant(line.key, val)
                            }
                          >
                            <SelectTrigger className="min-h-11 w-full rounded-xl bg-white sm:w-48">
                              <SelectValue
                                placeholder={t(
                                  "admin.manualOrder.selectVariant",
                                )}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {activeVariants.map((v) => (
                                <SelectItem key={v.id} value={v.id}>
                                  {pick(v.nameBn, v.nameEn)} (
                                  {formatPrice(v.salePrice ?? v.price)})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}

                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() =>
                              updateLineQuantity(line.key, line.quantity - 1)
                            }
                            disabled={line.quantity <= 1}
                            className="size-11 rounded-xl bg-white"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="size-4" strokeWidth={1.75} />
                          </Button>
                          <Input
                            type="number"
                            min={1}
                            value={line.quantity}
                            onChange={(e) => {
                              const parsed = Number(e.target.value);
                              if (Number.isFinite(parsed) && parsed >= 1) {
                                updateLineQuantity(line.key, parsed);
                              }
                            }}
                            className="h-11 w-16 bg-white text-center font-semibold"
                            aria-label={t("common.quantity")}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() =>
                              updateLineQuantity(line.key, line.quantity + 1)
                            }
                            className="size-11 rounded-xl bg-white"
                            aria-label="Increase quantity"
                          >
                            <Plus className="size-4" strokeWidth={1.75} />
                          </Button>
                        </div>

                        <p className="text-sm font-bold text-primary">
                          {formatPrice(unitPrice * line.quantity)}
                        </p>
                      </div>

                      {offerCalc.freeQuantity > 0 && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                          <Gift className="size-3.5" strokeWidth={1.75} />
                          <span>
                            {t("admin.manualOrder.freeBadge", {
                              count: formatNumber(offerCalc.freeQuantity),
                              title: matchedOfferTitle,
                            })}
                          </span>
                        </div>
                      )}

                      <OfferProgressBar
                        compact
                        offers={product.offers}
                        variantId={line.variantId}
                        quantity={line.quantity}
                        unitType={product.unitType}
                        variantName={currentVariant?.nameBn}
                        stock={stockValue}
                        onAddMore={(delta) =>
                          updateLineQuantity(line.key, line.quantity + delta)
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. Coupon */}
          <section className="space-y-3 rounded-card border border-border bg-white p-5">
            <Label
              htmlFor="manual-coupon"
              className="flex items-center gap-2 text-base font-bold"
            >
              <Tag className="size-4 text-primary" strokeWidth={1.75} />
              {t("admin.manualOrder.sectionCoupon")}
            </Label>
            <div className="flex gap-2">
              <Input
                id="manual-coupon"
                placeholder={t("admin.manualOrder.couponPlaceholder")}
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                disabled={Boolean(appliedCouponCode)}
                className="uppercase"
              />
              {appliedCouponCode ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRemoveCoupon}
                  className="shrink-0 gap-1"
                >
                  <X className="size-4" strokeWidth={1.75} />
                  {t("admin.manualOrder.couponRemove")}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    isValidatingCoupon ||
                    !couponInput.trim() ||
                    lines.length === 0
                  }
                  onClick={handleApplyCoupon}
                  className="shrink-0"
                >
                  {isValidatingCoupon ? (
                    <Spinner />
                  ) : (
                    t("admin.manualOrder.couponApply")
                  )}
                </Button>
              )}
            </div>
            {couponFeedback && (
              <p
                className={
                  couponFeedback.ok
                    ? "text-xs font-semibold text-primary"
                    : "text-xs font-medium text-destructive"
                }
              >
                {couponFeedback.message}
              </p>
            )}
          </section>

          {/* 5. Payment Method & Status */}
          <section className="space-y-4 rounded-card border border-border bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-bold leading-[1.35]">
              <Banknote className="size-4 text-primary" strokeWidth={1.75} />
              {t("admin.manualOrder.sectionPayment")}
            </h2>

            <Controller
              name="paymentMethod"
              control={control}
              render={({ field }) => (
                <RadioGroup
                  value={field.value}
                  onValueChange={(val) => {
                    const next = val as "COD" | "BKASH";
                    field.onChange(next);
                    setValue(
                      "paymentStatus",
                      next === "COD" ? "UNPAID" : "PENDING_VERIFICATION",
                    );
                  }}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  <label
                    htmlFor="manual-pm-cod"
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-colors ${
                      paymentMethod === "COD"
                        ? "border-primary bg-brand-green-tint"
                        : "border-border bg-white hover:border-primary/50"
                    }`}
                  >
                    <RadioGroupItem value="COD" id="manual-pm-cod" />
                    <Banknote
                      className="size-4 text-primary"
                      strokeWidth={1.75}
                    />
                    <span className="text-sm font-bold">
                      {t("admin.manualOrder.codLabel")}
                    </span>
                  </label>
                  <label
                    htmlFor="manual-pm-bkash"
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-colors ${
                      paymentMethod === "BKASH"
                        ? "border-primary bg-brand-green-tint"
                        : "border-border bg-white hover:border-primary/50"
                    }`}
                  >
                    <RadioGroupItem value="BKASH" id="manual-pm-bkash" />
                    <Smartphone
                      className="size-4 text-primary"
                      strokeWidth={1.75}
                    />
                    <span className="text-sm font-bold">
                      {t("admin.manualOrder.bkashLabel")}
                    </span>
                  </label>
                </RadioGroup>
              )}
            />

            <div className="space-y-1.5">
              <Label>{t("admin.manualOrder.paymentStatusLabel")}</Label>
              <Controller
                name="paymentStatus"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) =>
                      field.onChange(
                        v as Extract<
                          PaymentStatus,
                          "UNPAID" | "PENDING_VERIFICATION" | "PAID"
                        >,
                      )
                    }
                  >
                    <SelectTrigger className="min-h-11 w-full rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNPAID">UNPAID</SelectItem>
                      {paymentMethod === "BKASH" && (
                        <SelectItem value="PENDING_VERIFICATION">
                          PENDING_VERIFICATION
                        </SelectItem>
                      )}
                      <SelectItem value="PAID">PAID</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {paymentMethod === "BKASH" && (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-brand-green-tint p-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="manual-bkash-sender">
                    {t("admin.manualOrder.senderOptional")}
                  </Label>
                  <Input
                    id="manual-bkash-sender"
                    type="tel"
                    inputMode="tel"
                    placeholder="017XXXXXXXX"
                    className="bg-white"
                    {...register("bkashSenderNumber")}
                  />
                  {errors.bkashSenderNumber && (
                    <p className="text-xs font-medium text-destructive">
                      {errors.bkashSenderNumber.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="manual-bkash-trx">
                    {t("admin.manualOrder.trxOptional")}
                  </Label>
                  <Input
                    id="manual-bkash-trx"
                    placeholder="e.g. BL954JK2M8"
                    className="bg-white font-mono uppercase"
                    {...register("bkashTrxId")}
                  />
                  {errors.bkashTrxId && (
                    <p className="text-xs font-medium text-destructive">
                      {errors.bkashTrxId.message}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 6. Source, Initial Status, Admin Note & Delivery Override */}
          <section className="space-y-4 rounded-card border border-border bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-bold leading-[1.35]">
              <Phone className="size-4 text-primary" strokeWidth={1.75} />
              {t("admin.manualOrder.sectionMeta")}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("admin.orders.orderSource")} *</Label>
                <Controller
                  name="orderSource"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) =>
                        field.onChange(v as ManualOrderSource)
                      }
                    >
                      <SelectTrigger className="min-h-11 w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MANUAL_SOURCES.map((src) => (
                          <SelectItem key={src} value={src}>
                            {t(`admin.orders.source${src}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label>{t("admin.manualOrder.initialStatus")}</Label>
                <Controller
                  name="orderStatus"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) =>
                        field.onChange(v as "PENDING" | "CONFIRMED")
                      }
                    >
                      <SelectTrigger className="min-h-11 w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CONFIRMED">
                          {orderStatusLabel("CONFIRMED")}
                        </SelectItem>
                        <SelectItem value="PENDING">
                          {orderStatusLabel("PENDING")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="manual-admin-note">
                {t("admin.orders.adminNoteLabel")}
              </Label>
              <Textarea
                id="manual-admin-note"
                rows={2}
                placeholder={t("admin.manualOrder.adminNotePlaceholder")}
                {...register("adminNote")}
              />
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
              <Controller
                name="overrideDelivery"
                control={control}
                render={({ field }) => (
                  <label
                    htmlFor="manual-override-delivery"
                    className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-semibold"
                  >
                    <Checkbox
                      id="manual-override-delivery"
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(Boolean(v))}
                    />
                    <span>{t("admin.manualOrder.overrideDeliveryToggle")}</span>
                  </label>
                )}
              />

              {overrideDelivery && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="manual-override-amount">
                      {t("admin.manualOrder.overrideAmount")} *
                    </Label>
                    <Input
                      id="manual-override-amount"
                      type="number"
                      min={0}
                      placeholder="0"
                      className="bg-white"
                      {...register("deliveryChargeOverride")}
                    />
                    {errors.deliveryChargeOverride && (
                      <p className="text-xs font-medium text-destructive">
                        {errors.deliveryChargeOverride.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="manual-override-reason">
                      {t("admin.manualOrder.overrideReason")} *
                    </Label>
                    <Input
                      id="manual-override-reason"
                      placeholder={t(
                        "admin.manualOrder.overrideReasonPlaceholder",
                      )}
                      className="bg-white"
                      {...register("deliveryOverrideReason")}
                    />
                    {errors.deliveryOverrideReason && (
                      <p className="text-xs font-medium text-destructive">
                        {errors.deliveryOverrideReason.message}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {loyaltyEnabled && (
              <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {t("admin.nav.loyalty")}
                  </p>
                  {customerLoyaltyBalance !== null && (
                    <Badge variant="outline">
                      {t("loyalty.pointsBalance")}: {customerLoyaltyBalance}
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="manual-redeem-pts">
                      {t("loyalty.redeemPointsLabel")}
                    </Label>
                    <Input
                      id="manual-redeem-pts"
                      type="number"
                      min={0}
                      value={manualRedeemPoints}
                      onChange={(e) => setManualRedeemPoints(e.target.value)}
                      placeholder="0"
                      className="bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="manual-referral-code">
                      {t("loyalty.referralLabel")}
                    </Label>
                    <Input
                      id="manual-referral-code"
                      value={manualReferralCode}
                      onChange={(e) =>
                        setManualReferralCode(e.target.value.toUpperCase())
                      }
                      placeholder={t("loyalty.referralPlaceholder")}
                      className="bg-white font-mono"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Sticky Order Summary Sidebar */}
        <aside className="lg:col-span-5">
          <div className="space-y-4 rounded-2xl border border-border bg-brand-green-tint p-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold leading-[1.35]">
                {t("admin.manualOrder.summaryTitle")}
              </h2>
              {isPreviewFetching && <Spinner className="size-4" />}
            </div>

            {previewError && (
              <div
                role="alert"
                className="rounded-xl border border-brand-red-border bg-brand-red-tint p-3 text-xs font-medium text-destructive"
              >
                {getErrorMessage(previewError)}
              </div>
            )}

            {previewData ? (
              <div className="space-y-3 text-sm">
                <div className="space-y-2 border-b border-border pb-3">
                  {previewData.items.map((item) => (
                    <div
                      key={`${item.productId}:${item.variantId ?? "base"}`}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                          {pick(item.productNameBn, item.productNameEn)}
                          {item.variantName ? ` (${item.variantName})` : ""} ×{" "}
                          {formatNumber(item.quantity)}
                        </p>
                        {item.freeQuantity > 0 && (
                          <p className="font-semibold text-primary">
                            + {formatNumber(item.freeQuantity)}{" "}
                            {t("common.free")}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-bold">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {previewData.isPreOrder && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-[#F2A516]/40 bg-[#FEF6E6] px-2.5 py-1.5 text-xs font-semibold text-[#9A6506]">
                    <Sparkles
                      className="size-3.5 shrink-0"
                      strokeWidth={1.75}
                    />
                    <span>{t("availability.PRE_ORDER")}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t("common.subtotal")}</span>
                    <span>{formatPrice(previewData.subtotal)}</span>
                  </div>
                  {previewData.discount > 0 && (
                    <div className="flex justify-between font-medium text-primary">
                      <span>
                        {t("common.discount")} ({previewData.couponCode})
                      </span>
                      <span>-{formatPrice(previewData.discount)}</span>
                    </div>
                  )}
                  {(previewData.referralDiscount ?? 0) > 0 && (
                    <div className="flex justify-between font-medium text-primary">
                      <span>
                        {t("loyalty.referralDiscountRow")} (
                        {previewData.referralCodeUsed})
                      </span>
                      <span>
                        -{formatPrice(previewData.referralDiscount ?? 0)}
                      </span>
                    </div>
                  )}
                  {(previewData.loyaltyDiscount ?? 0) > 0 && (
                    <div className="flex justify-between font-medium text-primary">
                      <span>
                        {t("loyalty.loyaltyDiscountRow", {
                          points: previewData.loyaltyPointsRedeemed ?? 0,
                        })}
                      </span>
                      <span>
                        -{formatPrice(previewData.loyaltyDiscount ?? 0)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      {t("common.deliveryCharge")}
                      {previewData.deliveryChargeOverridden && (
                        <Badge
                          variant="offer"
                          className="px-1.5 py-0 text-[10px]"
                        >
                          {t("admin.manualOrder.overriddenTag")}
                        </Badge>
                      )}
                    </span>
                    <span>{formatPrice(previewData.deliveryCharge)}</span>
                  </div>
                  {(previewData.giftWrapFee ?? 0) > 0 && (
                    <div className="flex justify-between font-medium text-primary">
                      <span>{t("gift.wrapFeeRow")}</span>
                      <span>+{formatPrice(previewData.giftWrapFee ?? 0)}</span>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="flex justify-between text-lg font-extrabold text-primary">
                  <span>{t("common.grandTotal")}</span>
                  <span>{formatPrice(previewData.grandTotal)}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-xl border border-dashed border-border bg-white p-4 text-xs text-muted-foreground">
                {lines.length === 0 ? (
                  <p>{t("admin.manualOrder.noItemsYet")}</p>
                ) : !selectedDistrictId || !selectedThanaId ? (
                  <p>{t("admin.manualOrder.selectAddressForDelivery")}</p>
                ) : (
                  <p>{t("admin.manualOrder.calculating")}</p>
                )}
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || lines.length === 0}
              className="min-h-12 w-full gap-2 text-base font-bold"
            >
              {isSubmitting ? (
                <>
                  <Spinner /> {t("admin.manualOrder.creating")}
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-5" strokeWidth={1.75} />
                  {t("admin.manualOrder.createBtn")}
                </>
              )}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default function NewManualOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <ManualOrderContent />
    </Suspense>
  );
}
