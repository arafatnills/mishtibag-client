import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  CouponValidationResult,
  LoyaltyCheckResponse,
  Order,
  PaymentMethod,
  PublicCourierTrackingStep,
  ReferralValidationResult,
  TrackOrderResponse,
} from "@/types";

export interface CreateOrderPayload {
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  districtId: number;
  thanaId: number;
  deliveryNote?: string;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  bkashSenderNumber?: string;
  bkashTrxId?: string;
  abandonedCartToken?: string;
  isGift?: boolean;
  giftMessage?: string;
  giftHidePrices?: boolean;
  giftWrapSelected?: boolean;
  giftRecipientName?: string;
  giftRecipientPhone?: string;
  giftRecipientAddress?: string;
  giftRecipientDistrictId?: number;
  giftRecipientThanaId?: number;
  preferredDeliveryDate?: string;
  deliverySlotId?: string;
  redeemPoints?: number;
  loyaltyVerifyOrderNumber?: string;
  referralCode?: string;
  metaTracking?: {
    fbp?: string;
    fbc?: string;
    eventSourceUrl?: string;
    consentGiven?: boolean;
  };
  items: {
    productId?: string;
    bundleId?: string;
    variantId?: string | null;
    quantity: number;
  }[];
}

export function placeOrder(payload: CreateOrderPayload) {
  return apiClient<ApiResponse<Order>>("/orders", {
    method: "POST",
    body: payload,
  });
}

export function trackOrder(params: {
  orderNumber?: string;
  phone?: string;
  page?: number;
  limit?: number;
}) {
  const query: Record<string, string | number> = {};
  if (params.orderNumber) query.orderNumber = params.orderNumber;
  if (params.phone) query.phone = params.phone;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  return apiClient<ApiResponse<TrackOrderResponse>>("/orders/track", {
    query,
  });
}

export function validateCoupon(payload: { code: string; subtotal: number }) {
  return apiClient<ApiResponse<CouponValidationResult>>("/coupons/validate", {
    method: "POST",
    body: payload,
  });
}

export function trackOrderCourierSteps(params: {
  orderNumber: string;
  phone?: string;
}) {
  const query: Record<string, string> = { orderNumber: params.orderNumber };
  if (params.phone) query.phone = params.phone;
  return apiClient<
    ApiResponse<{ available: boolean; steps: PublicCourierTrackingStep[] }>
  >("/orders/track/steps", { query });
}

export interface PublicDeliverySlotAvailability {
  id: string;
  nameBn: string;
  nameEn: string;
  startTime: string;
  endTime: string;
  maxCapacity: number | null;
  bookedCount: number;
  remainingCapacity: number | null;
  isFull: boolean;
}

export interface PublicDeliveryDateOption {
  date: string;
  weekday: number;
  slots: PublicDeliverySlotAvailability[];
}

export interface PublicDeliverySlotsResponse {
  required: boolean;
  rules: {
    deliverySlotRequired: boolean;
    deliveryMinLeadDays: number;
    deliveryMaxAdvanceDays: number;
    deliveryCutoffTime: string;
    deliveryAllowedWeekdays: string;
  };
  availableDates: PublicDeliveryDateOption[];
  serverTime: string;
}

export function getPublicDeliverySlots(
  params: {
    isPreOrder?: boolean;
    preOrderFrom?: string | null;
    preOrderTo?: string | null;
  } = {},
) {
  const query: Record<string, string> = {};
  if (params.isPreOrder) query.isPreOrder = "true";
  if (params.preOrderFrom) query.preOrderFrom = params.preOrderFrom;
  if (params.preOrderTo) query.preOrderTo = params.preOrderTo;
  return apiClient<ApiResponse<PublicDeliverySlotsResponse>>(
    "/delivery/slots",
    {
      query,
    },
  );
}

export function checkLoyaltyPoints(payload: {
  phone: string;
  orderNumber: string;
}) {
  return apiClient<ApiResponse<LoyaltyCheckResponse>>("/loyalty/check", {
    method: "POST",
    body: payload,
  });
}

export function validateReferralCode(params: {
  code: string;
  phone?: string;
  couponApplied?: boolean;
}) {
  const query: Record<string, string> = { code: params.code };
  if (params.phone) query.phone = params.phone;
  if (params.couponApplied) query.couponApplied = "true";
  return apiClient<ApiResponse<ReferralValidationResult>>(
    "/loyalty/referral/validate",
    { query },
  );
}
