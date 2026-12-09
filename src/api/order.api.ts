import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  CouponValidationResult,
  Order,
  PaymentMethod,
  PublicCourierTrackingStep,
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
  metaTracking?: {
    fbp?: string;
    fbc?: string;
    eventSourceUrl?: string;
    consentGiven?: boolean;
  };
  items: {
    productId: string;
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
