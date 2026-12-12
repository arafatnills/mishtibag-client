import apiClient, { getAccessToken } from "@/lib/apiClient";
import type {
  AbandonedCart,
  AbandonedCartStatus,
  AbandonedCartSummary,
  AdminLoyaltyAccount,
  AdminLoyaltyTransaction,
  AdminReferralRecord,
  ApiResponse,
  BackupHealthResponse,
  Banner,
  BannerAutoplaySettings,
  Category,
  ContactMessage,
  Coupon,
  CourierEventItem,
  CreateManualOrderPayload,
  CustomerLookupResult,
  CustomerRiskSummary,
  CustomerSummary,
  DashboardAnalytics,
  DeliveryZone,
  District,
  LoyaltySettings,
  ManualOrderPreviewResponse,
  MetaTrackingLog,
  MetaTrackingStatusResponse,
  MetaTrackingTestResult,
  NotifyChannel,
  NotifyDemandSummaryItem,
  NotifyProductSubscribersResult,
  NotifyRequestStatus,
  NotifySettings,
  Offer,
  Order,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Product,
  ReportAbandonedCartsResponse,
  ReportCouponsResponse,
  ReportCourierResponse,
  ReportDailySalesResponse,
  ReportDistrictRow,
  ReportOverviewResponse,
  ReportProductRow,
  SiteSetting,
  SteadfastBalanceResponse,
  SteadfastBulkBookResponse,
  SteadfastPaymentsResponse,
  SteadfastStatusResponse,
  SteadfastTrackingStep,
  StockNotifyRequestItem,
  SummarySectionKey,
  SummarySettingsResponse,
  TelegramNotificationLog,
  TelegramStatusResponse,
  TelegramTestResult,
  Testimonial,
  WhatsAppNotificationLog,
  WhatsAppStatusResponse,
  WhatsAppTestResult,
} from "@/types";

// Dashboard
export function getDashboardAnalytics(
  params: {
    range?: "today" | "7d" | "30d" | "custom";
    from?: string;
    to?: string;
  } = {},
) {
  const query: Record<string, string> = {};
  if (params.range) query.range = params.range;
  if (params.from) query.from = params.from;
  if (params.to) query.to = params.to;
  return apiClient<ApiResponse<DashboardAnalytics>>("/analytics/dashboard", {
    query,
  });
}

// Orders
export function getAdminOrders(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    orderStatus?: OrderStatus | "";
    paymentStatus?: PaymentStatus | "";
    paymentMethod?: PaymentMethod | "";
    orderSource?: OrderSource | "";
    districtId?: number | "";
    isPreOrder?: "true" | "false" | "";
    courierStatus?: string;
    courierBooked?: "yes" | "no" | "";
    courierAttention?: "true" | "false" | "";
    dateFrom?: string;
    dateTo?: string;
    preferredDeliveryDate?: string;
    deliverySlotId?: string;
    tomorrow?: "true";
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.orderStatus) query.orderStatus = params.orderStatus;
  if (params.paymentStatus) query.paymentStatus = params.paymentStatus;
  if (params.paymentMethod) query.paymentMethod = params.paymentMethod;
  if (params.orderSource) query.orderSource = params.orderSource;
  if (params.districtId) query.districtId = params.districtId;
  if (params.isPreOrder) query.isPreOrder = params.isPreOrder;
  if (params.courierStatus) query.courierStatus = params.courierStatus;
  if (params.courierBooked) query.courierBooked = params.courierBooked;
  if (params.courierAttention) query.courierAttention = params.courierAttention;
  if (params.dateFrom) query.dateFrom = params.dateFrom;
  if (params.dateTo) query.dateTo = params.dateTo;
  if (params.preferredDeliveryDate)
    query.preferredDeliveryDate = params.preferredDeliveryDate;
  if (params.deliverySlotId) query.deliverySlotId = params.deliverySlotId;
  if (params.tomorrow) query.tomorrow = params.tomorrow;
  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.sortOrder) query.sortOrder = params.sortOrder;
  return apiClient<ApiResponse<Order[]>>("/orders/admin/all", { query });
}

export function getAdminOrderById(id: string) {
  return apiClient<
    ApiResponse<{
      order: Order;
      shop: SiteSetting | null;
      customerRisk?: CustomerRiskSummary | null;
    }>
  >(`/orders/admin/${id}`);
}

export function updateOrderStatus(
  id: string,
  payload: { orderStatus: OrderStatus; note?: string },
) {
  return apiClient<ApiResponse<Order>>(`/orders/admin/${id}/status`, {
    method: "PATCH",
    body: payload,
  });
}

export function updateOrderPaymentStatus(
  id: string,
  payload: { paymentStatus: PaymentStatus; note?: string },
) {
  return apiClient<ApiResponse<Order>>(`/orders/admin/${id}/payment-status`, {
    method: "PATCH",
    body: payload,
  });
}

export function lookupCustomerByPhone(phone: string) {
  return apiClient<ApiResponse<CustomerLookupResult>>(
    "/admin/customers/lookup",
    { query: { phone } },
  );
}

export function previewManualOrder(payload: {
  districtId: number;
  thanaId: number;
  couponCode?: string;
  deliveryChargeOverride?: number;
  customerPhone?: string;
  redeemPoints?: number;
  referralCode?: string;
  isGift?: boolean;
  giftWrapSelected?: boolean;
  giftRecipientDistrictId?: number;
  giftRecipientThanaId?: number;
  items: Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
  }>;
}) {
  return apiClient<ApiResponse<ManualOrderPreviewResponse>>(
    "/admin/orders/manual/preview",
    {
      method: "POST",
      body: payload,
    },
  );
}

export function createManualOrder(payload: CreateManualOrderPayload) {
  return apiClient<ApiResponse<Order>>("/admin/orders/manual", {
    method: "POST",
    body: payload,
  });
}

// Payments
export function getAdminPayments(
  params: {
    status?: PaymentStatus | "";
    method?: PaymentMethod | "";
    page?: number;
    limit?: number;
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.status) query.status = params.status;
  if (params.method) query.method = params.method;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<PaymentRecord[]>>("/payments/admin/all", {
    query,
  });
}

export function verifyBkashPayment(
  paymentId: string,
  payload: { status: "PAID" | "FAILED"; note?: string },
) {
  return apiClient<ApiResponse<PaymentRecord>>(
    `/payments/admin/${paymentId}/verify`,
    { method: "PATCH", body: payload },
  );
}

// Products
export function getAdminProducts(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    status?: "active" | "inactive" | "";
    featured?: "true" | "false" | "";
    stock?: "in" | "low" | "out" | "";
    availability?:
      | "all"
      | "available"
      | "preorder"
      | "comingsoon"
      | "outofseason"
      | "";
    hasOffer?: "true" | "false" | "";
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.category) query.category = params.category;
  if (params.status) query.status = params.status;
  if (params.featured) query.featured = params.featured;
  if (params.stock) query.stock = params.stock;
  if (params.availability && params.availability !== "all") {
    query.availability = params.availability;
  }
  if (params.hasOffer) query.hasOffer = params.hasOffer;
  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.sortOrder) query.sortOrder = params.sortOrder;
  return apiClient<ApiResponse<Product[]>>("/products/admin/all", { query });
}

export function createProduct(formData: FormData) {
  return apiClient<ApiResponse<Product>>("/products", {
    method: "POST",
    body: formData,
  });
}

export function updateProduct(id: string, formData: FormData) {
  return apiClient<ApiResponse<Product>>(`/products/${id}`, {
    method: "PATCH",
    body: formData,
  });
}

export function deleteProduct(id: string) {
  return apiClient<ApiResponse<null>>(`/products/${id}`, { method: "DELETE" });
}

export function deleteProductImage(productId: string, imageId: string) {
  return apiClient<ApiResponse<null>>(
    `/products/${productId}/images/${imageId}`,
    { method: "DELETE" },
  );
}

// Categories
export function getAdminCategories(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: "active" | "inactive" | "";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.status) query.status = params.status;
  return apiClient<ApiResponse<Category[]>>("/categories/admin/all", { query });
}

export function createCategory(formData: FormData) {
  return apiClient<ApiResponse<Category>>("/categories", {
    method: "POST",
    body: formData,
  });
}

export function updateCategory(id: string, formData: FormData) {
  return apiClient<ApiResponse<Category>>(`/categories/${id}`, {
    method: "PATCH",
    body: formData,
  });
}

export function deleteCategory(id: string) {
  return apiClient<ApiResponse<null>>(`/categories/${id}`, {
    method: "DELETE",
  });
}

// Offers & Coupons
export function getAdminOffers(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: "active" | "inactive" | "";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.status) query.status = params.status;
  return apiClient<ApiResponse<Offer[]>>("/offers/admin/all", { query });
}

export function createOffer(payload: Record<string, unknown>) {
  return apiClient<ApiResponse<Offer>>("/offers", {
    method: "POST",
    body: payload,
  });
}

export function updateOffer(id: string, payload: Record<string, unknown>) {
  return apiClient<ApiResponse<Offer>>(`/offers/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteOffer(id: string) {
  return apiClient<ApiResponse<null>>(`/offers/${id}`, { method: "DELETE" });
}

export function getAdminCoupons(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: "active" | "inactive" | "";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.status) query.status = params.status;
  return apiClient<ApiResponse<Coupon[]>>("/coupons/admin/all", { query });
}

export function createCoupon(payload: Record<string, unknown>) {
  return apiClient<ApiResponse<Coupon>>("/coupons", {
    method: "POST",
    body: payload,
  });
}

export function updateCoupon(id: string, payload: Record<string, unknown>) {
  return apiClient<ApiResponse<Coupon>>(`/coupons/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteCoupon(id: string) {
  return apiClient<ApiResponse<null>>(`/coupons/${id}`, { method: "DELETE" });
}

// Delivery
export function getAdminDeliveryZones(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: "active" | "inactive" | "";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.status) query.status = params.status;
  return apiClient<ApiResponse<DeliveryZone[]>>("/delivery/admin/zones", {
    query,
  });
}

export function getAdminDistricts(
  params: { page?: number; limit?: number; search?: string } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  return apiClient<ApiResponse<District[]>>("/locations/districts", { query });
}

export function createDeliveryZone(payload: Record<string, unknown>) {
  return apiClient<ApiResponse<DeliveryZone>>("/delivery/admin/zones", {
    method: "POST",
    body: payload,
  });
}

export function updateDeliveryZone(
  id: string,
  payload: Record<string, unknown>,
) {
  return apiClient<ApiResponse<DeliveryZone>>(`/delivery/admin/zones/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteDeliveryZone(id: string) {
  return apiClient<ApiResponse<null>>(`/delivery/admin/zones/${id}`, {
    method: "DELETE",
  });
}

export function updateDistrictDelivery(
  districtId: number,
  payload: {
    deliveryZoneId?: string | null;
    deliveryChargeOverride?: number | null;
  },
) {
  return apiClient<ApiResponse<District>>(
    `/delivery/admin/districts/${districtId}`,
    { method: "PATCH", body: payload },
  );
}

// Settings & Banners
export function updateSiteSettings(payload: Partial<SiteSetting>) {
  return apiClient<ApiResponse<SiteSetting>>("/settings", {
    method: "PATCH",
    body: payload,
  });
}

export function triggerSiteRebuild() {
  return apiClient<ApiResponse<{ triggered: boolean; triggeredAt: string }>>(
    "/settings/trigger-rebuild",
    { method: "POST" },
  );
}

export function getAdminBanners(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: "all" | "active" | "inactive" | "scheduled" | "expired" | "";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.status && params.status !== "all") query.status = params.status;
  return apiClient<ApiResponse<Banner[]>>("/banners/admin/all", { query });
}

export function reorderAdminBanners(orderedIds: string[]) {
  return apiClient<ApiResponse<Banner[]>>("/banners/admin/reorder", {
    method: "PATCH",
    body: { orderedIds },
  });
}

export function updateBannerAutoplaySettings(payload: {
  bannerAutoplayEnabled?: boolean;
  bannerAutoplaySeconds?: number;
}) {
  return apiClient<ApiResponse<BannerAutoplaySettings>>(
    "/banners/admin/autoplay",
    {
      method: "PATCH",
      body: payload,
    },
  );
}

export function createBanner(formData: FormData) {
  return apiClient<ApiResponse<Banner>>("/banners", {
    method: "POST",
    body: formData,
  });
}

export function updateBanner(id: string, formData: FormData) {
  return apiClient<ApiResponse<Banner>>(`/banners/${id}`, {
    method: "PATCH",
    body: formData,
  });
}

export function deleteBanner(id: string) {
  return apiClient<ApiResponse<null>>(`/banners/${id}`, { method: "DELETE" });
}

// Testimonials
export function getAdminTestimonials(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: "active" | "inactive" | "";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.status) query.status = params.status;
  return apiClient<ApiResponse<Testimonial[]>>("/testimonials/admin/all", {
    query,
  });
}

export function createTestimonial(payload: Record<string, unknown>) {
  return apiClient<ApiResponse<Testimonial>>("/testimonials", {
    method: "POST",
    body: payload,
  });
}

export function updateTestimonial(
  id: string,
  payload: Record<string, unknown>,
) {
  return apiClient<ApiResponse<Testimonial>>(`/testimonials/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteTestimonial(id: string) {
  return apiClient<ApiResponse<null>>(`/testimonials/${id}`, {
    method: "DELETE",
  });
}

// Contact messages
export function getAdminContactMessages(
  pageOrParams:
    | number
    | {
        page?: number;
        limit?: number;
        search?: string;
        isRead?: "true" | "false" | "";
        sortOrder?: "asc" | "desc";
      } = 1,
  limitArg = 20,
) {
  const params =
    typeof pageOrParams === "number"
      ? { page: pageOrParams, limit: limitArg }
      : pageOrParams;
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.isRead) query.isRead = params.isRead;
  if (params.sortOrder) query.sortOrder = params.sortOrder;
  return apiClient<ApiResponse<ContactMessage[]>>("/contacts/admin/all", {
    query,
  });
}

export function markContactMessageRead(id: string, isRead = true) {
  return apiClient<ApiResponse<ContactMessage>>(`/contacts/${id}/read`, {
    method: "PATCH",
    body: { isRead },
  });
}

export function deleteContactMessage(id: string) {
  return apiClient<ApiResponse<null>>(`/contacts/${id}`, { method: "DELETE" });
}

// Customers
export function getAdminCustomers(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    district?: string;
    minOrders?: number;
    sortBy?: "lastOrderAt" | "totalSpent" | "totalOrders";
    sortOrder?: "asc" | "desc";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.district) query.district = params.district;
  if (params.minOrders) query.minOrders = params.minOrders;
  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.sortOrder) query.sortOrder = params.sortOrder;
  return apiClient<ApiResponse<CustomerSummary[]>>("/customers/admin/all", {
    query,
  });
}

export function getAdminCustomerOrders(
  phone: string,
  params: { page?: number; limit?: number } = {},
) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<Order[]>>(`/customers/admin/${phone}/orders`, {
    query,
  });
}

// WhatsApp Notifications
export function getWhatsAppNotificationStatus() {
  return apiClient<ApiResponse<WhatsAppStatusResponse>>(
    "/admin/notifications/whatsapp/status",
  );
}

export function getWhatsAppNotificationLogs(
  params: { page?: number; limit?: number } = {},
) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<WhatsAppNotificationLog[]>>(
    "/admin/notifications/whatsapp/logs",
    { query },
  );
}

export function updateWhatsAppNotificationSettings(payload: {
  whatsappAlertsEnabled?: boolean;
  whatsappExtraNumbers?: string[];
}) {
  return apiClient<ApiResponse<WhatsAppStatusResponse>>(
    "/admin/notifications/whatsapp/settings",
    {
      method: "PATCH",
      body: payload,
    },
  );
}

export function sendWhatsAppTestAlert() {
  return apiClient<ApiResponse<WhatsAppTestResult>>(
    "/admin/notifications/whatsapp/test",
    { method: "POST" },
  );
}

// Telegram Notifications
export function getTelegramNotificationStatus() {
  return apiClient<ApiResponse<TelegramStatusResponse>>(
    "/admin/notifications/telegram/status",
  );
}

export function getTelegramNotificationLogs(
  params: { page?: number; limit?: number } = {},
) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<TelegramNotificationLog[]>>(
    "/admin/notifications/telegram/logs",
    { query },
  );
}

export function updateTelegramNotificationSettings(payload: {
  telegramAlertsEnabled?: boolean;
  telegramExtraChatIds?: string[];
}) {
  return apiClient<ApiResponse<TelegramStatusResponse>>(
    "/admin/notifications/telegram/settings",
    {
      method: "PATCH",
      body: payload,
    },
  );
}

export function sendTelegramTestAlert() {
  return apiClient<ApiResponse<TelegramTestResult>>(
    "/admin/notifications/telegram/test",
    { method: "POST" },
  );
}

// Meta Pixel & CAPI Tracking
export function getMetaTrackingStatus() {
  return apiClient<ApiResponse<MetaTrackingStatusResponse>>(
    "/admin/tracking/meta/status",
  );
}

export function getMetaTrackingLogs(
  params: { page?: number; limit?: number } = {},
) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<MetaTrackingLog[]>>(
    "/admin/tracking/meta/logs",
    { query },
  );
}

export function updateMetaTrackingSettings(metaTrackingEnabled: boolean) {
  return apiClient<ApiResponse<MetaTrackingStatusResponse>>(
    "/admin/tracking/meta/settings",
    {
      method: "PATCH",
      body: { metaTrackingEnabled },
    },
  );
}

export function sendMetaTestEvent() {
  return apiClient<ApiResponse<MetaTrackingTestResult>>(
    "/admin/tracking/meta/test",
    { method: "POST" },
  );
}

// Abandoned Carts
export interface AdminAbandonedCartListResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: AbandonedCart[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: AbandonedCartSummary;
}

export function getAdminAbandonedCarts(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: AbandonedCartStatus | "";
    dateFrom?: string;
    dateTo?: string;
    minTotal?: number | "";
    sortBy?: "lastActivityAt" | "subtotal" | "createdAt";
    sortOrder?: "asc" | "desc";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.status) query.status = params.status;
  if (params.dateFrom) query.dateFrom = params.dateFrom;
  if (params.dateTo) query.dateTo = params.dateTo;
  if (params.minTotal !== undefined && params.minTotal !== "") {
    query.minTotal = params.minTotal;
  }
  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.sortOrder) query.sortOrder = params.sortOrder;

  return apiClient<AdminAbandonedCartListResponse>("/admin/abandoned-carts", {
    query,
  });
}

export function getAdminAbandonedCartById(id: string) {
  return apiClient<ApiResponse<AbandonedCart>>(`/admin/abandoned-carts/${id}`);
}

export function updateAdminAbandonedCart(
  id: string,
  payload: {
    status?: "ACTIVE" | "CONTACTED" | "EXPIRED";
    adminNote?: string | null;
  },
) {
  return apiClient<ApiResponse<AbandonedCart>>(`/admin/abandoned-carts/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteAdminAbandonedCart(id: string) {
  return apiClient<ApiResponse<{ deletedId: string }>>(
    `/admin/abandoned-carts/${id}`,
    { method: "DELETE" },
  );
}

export function bulkDeleteAdminAbandonedCarts(payload: {
  confirm: true;
  mode: "expired" | "filtered";
  status?: AbandonedCartStatus;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  minTotal?: number;
}) {
  return apiClient<ApiResponse<{ deletedCount: number }>>(
    "/admin/abandoned-carts",
    {
      method: "DELETE",
      body: payload,
    },
  );
}

// Steadfast Courier
export function getSteadfastStatus() {
  return apiClient<ApiResponse<SteadfastStatusResponse>>(
    "/admin/courier/steadfast/status",
  );
}

export function getSteadfastLogs(
  params: { page?: number; limit?: number; processingStatus?: string } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.processingStatus) query.processingStatus = params.processingStatus;
  return apiClient<ApiResponse<CourierEventItem[]>>(
    "/admin/courier/steadfast/logs",
    { query },
  );
}

export function updateSteadfastSettings(courierEnabled: boolean) {
  return apiClient<ApiResponse<SteadfastStatusResponse>>(
    "/admin/courier/steadfast/settings",
    {
      method: "PATCH",
      body: { courierEnabled },
    },
  );
}

export function getSteadfastBalance(force = false) {
  return apiClient<ApiResponse<SteadfastBalanceResponse>>(
    "/admin/courier/steadfast/balance",
    {
      query: force ? { force: "true" } : undefined,
    },
  );
}

export function getSteadfastPayments(params: { page?: number } = {}) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  return apiClient<ApiResponse<SteadfastPaymentsResponse>>(
    "/admin/courier/steadfast/payments",
    { query },
  );
}

export function bookOrderWithSteadfast(
  orderId: string,
  payload: { confirmUnverifiedPayment?: boolean; note?: string } = {},
) {
  return apiClient<ApiResponse<Order>>(
    `/admin/orders/${orderId}/courier/book`,
    {
      method: "POST",
      body: payload,
    },
  );
}

export function bulkBookWithSteadfast(payload: {
  orderIds: string[];
  confirmUnverifiedPayment?: boolean;
}) {
  return apiClient<ApiResponse<SteadfastBulkBookResponse>>(
    "/admin/courier/steadfast/bulk-book",
    {
      method: "POST",
      body: payload,
    },
  );
}

export function refreshOrderCourierStatus(orderId: string) {
  return apiClient<
    ApiResponse<{
      cached: boolean;
      refreshedSecondsAgo: number;
      order: Order;
    }>
  >(`/admin/orders/${orderId}/courier/refresh`, {
    method: "POST",
  });
}

export function getOrderCourierTrackings(orderId: string) {
  return apiClient<
    ApiResponse<{
      cached: boolean;
      steps: SteadfastTrackingStep[];
      errorMessage?: string;
    }>
  >(`/admin/orders/${orderId}/courier/trackings`);
}

export function getCustomerRisk(phone: string, refresh = false) {
  return apiClient<ApiResponse<CustomerRiskSummary>>("/admin/customers/risk", {
    query: refresh ? { phone, refresh: "true" } : { phone },
  });
}

// Daily Telegram Summary & Low-Stock Alerts
export function getSummarySettings() {
  return apiClient<ApiResponse<SummarySettingsResponse>>(
    "/admin/notifications/summary/settings",
  );
}

export function updateSummarySettings(payload: {
  dailySummaryEnabled?: boolean;
  lowStockAlertsEnabled?: boolean;
  defaultLowStockThreshold?: number;
  dailySummaryIncludeSections?: SummarySectionKey[];
}) {
  return apiClient<ApiResponse<SummarySettingsResponse>>(
    "/admin/notifications/summary/settings",
    {
      method: "PATCH",
      body: payload,
    },
  );
}

export function sendDailySummaryNow(date?: string) {
  return apiClient<
    ApiResponse<{
      skipped: boolean;
      reason?: string;
      date: string;
      success: boolean;
      errorMessage?: string;
    }>
  >("/admin/notifications/summary/send-now", {
    method: "POST",
    body: date ? { date } : {},
  });
}

export function getSummaryLogs(params: { page?: number; limit?: number } = {}) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<TelegramNotificationLog[]>>(
    "/admin/notifications/summary/logs",
    { query },
  );
}

// Database Backup Health
export function getBackupHealth() {
  return apiClient<ApiResponse<BackupHealthResponse>>("/admin/backup/health");
}

// Admin Reports & CSV Exports
export interface ReportQueryParams {
  dateFrom?: string;
  dateTo?: string;
  orderSource?: OrderSource | "";
  page?: number;
  limit?: number;
}

function buildReportQuery(params: ReportQueryParams) {
  const query: Record<string, string | number> = {};
  if (params.dateFrom) query.dateFrom = params.dateFrom;
  if (params.dateTo) query.dateTo = params.dateTo;
  if (params.orderSource) query.orderSource = params.orderSource;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return query;
}

export function getReportOverview(params: ReportQueryParams = {}) {
  return apiClient<ApiResponse<ReportOverviewResponse>>(
    "/admin/reports/overview",
    { query: buildReportQuery(params) },
  );
}

export function getReportSalesByDay(params: ReportQueryParams = {}) {
  return apiClient<ApiResponse<ReportDailySalesResponse>>(
    "/admin/reports/sales-by-day",
    { query: buildReportQuery(params) },
  );
}

export function getReportSalesByProduct(params: ReportQueryParams = {}) {
  return apiClient<ApiResponse<ReportProductRow[]>>(
    "/admin/reports/sales-by-product",
    { query: buildReportQuery(params) },
  );
}

export function getReportSalesByDistrict(params: ReportQueryParams = {}) {
  return apiClient<ApiResponse<ReportDistrictRow[]>>(
    "/admin/reports/sales-by-district",
    { query: buildReportQuery(params) },
  );
}

export function getReportCourier(params: ReportQueryParams = {}) {
  return apiClient<ApiResponse<ReportCourierResponse>>(
    "/admin/reports/courier",
    { query: buildReportQuery(params) },
  );
}

export function getReportCoupons(params: ReportQueryParams = {}) {
  return apiClient<ApiResponse<ReportCouponsResponse>>(
    "/admin/reports/coupons",
    { query: buildReportQuery(params) },
  );
}

export function getReportAbandonedCarts(params: ReportQueryParams = {}) {
  return apiClient<ApiResponse<ReportAbandonedCartsResponse>>(
    "/admin/reports/abandoned-carts",
    { query: buildReportQuery(params) },
  );
}

async function downloadAuthorizedCsv(path: string, fallbackFilename: string) {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const url = `${baseUrl}${path}`;
  const token = getAccessToken();
  const res = await fetch(url, {
    method: "GET",
    credentials: "include",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });

  if (!res.ok) {
    let msg = `Export failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { message?: string };
      if (errJson?.message) msg = errJson.message;
    } catch {
      // keep default message
    }
    throw new Error(msg);
  }

  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export async function downloadReportCsv(
  type: "orders" | "products" | "districts" | "customers",
  params: ReportQueryParams = {},
) {
  const search = new URLSearchParams();
  if (params.dateFrom) search.set("dateFrom", params.dateFrom);
  if (params.dateTo) search.set("dateTo", params.dateTo);
  if (params.orderSource) search.set("orderSource", params.orderSource);
  const qs = search.toString();
  const fallback = `mishtibag-${type}-${params.dateFrom || "report"}_to_${params.dateTo || "latest"}.csv`;
  return downloadAuthorizedCsv(
    `/admin/reports/export/${type}${qs ? `?${qs}` : ""}`,
    fallback,
  );
}

export interface AdminNotifyListParams {
  page?: number;
  limit?: number;
  productId?: string;
  status?: NotifyRequestStatus | "ALL";
  channel?: NotifyChannel | "ALL";
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export function getAdminNotifyRequests(params: AdminNotifyListParams = {}) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.productId) query.productId = params.productId;
  if (params.status && params.status !== "ALL") query.status = params.status;
  if (params.channel && params.channel !== "ALL")
    query.channel = params.channel;
  if (params.search) query.search = params.search;
  if (params.dateFrom) query.dateFrom = params.dateFrom;
  if (params.dateTo) query.dateTo = params.dateTo;

  return apiClient<ApiResponse<StockNotifyRequestItem[]>>(
    "/admin/notify-requests",
    { query },
  );
}

export function getAdminNotifySummary(
  params: {
    page?: number;
    limit?: number;
    status?: "PENDING" | "ALL";
    search?: string;
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.status) query.status = params.status;
  if (params.search) query.search = params.search;

  return apiClient<ApiResponse<NotifyDemandSummaryItem[]>>(
    "/admin/notify-requests/summary",
    { query },
  );
}

export function notifyProductSubscribers(
  productId: string,
  payload: { variantId?: string | null; sendWhatsapp?: boolean } = {},
) {
  return apiClient<ApiResponse<NotifyProductSubscribersResult>>(
    `/admin/notify-requests/products/${productId}/notify`,
    { method: "POST", body: payload },
  );
}

export function updateAdminNotifyRequestStatus(
  id: string,
  status: NotifyRequestStatus,
) {
  return apiClient<ApiResponse<StockNotifyRequestItem>>(
    `/admin/notify-requests/${id}`,
    { method: "PATCH", body: { status } },
  );
}

export function deleteAdminNotifyRequest(id: string) {
  return apiClient<ApiResponse<null>>(`/admin/notify-requests/${id}`, {
    method: "DELETE",
  });
}

export function getAdminNotifySettings() {
  return apiClient<ApiResponse<NotifySettings>>(
    "/admin/notify-requests/settings",
  );
}

export function updateAdminNotifySettings(payload: Partial<NotifySettings>) {
  return apiClient<ApiResponse<NotifySettings>>(
    "/admin/notify-requests/settings",
    { method: "PATCH", body: payload },
  );
}

export async function downloadNotifyRequestsCsv(
  params: AdminNotifyListParams = {},
) {
  const search = new URLSearchParams();
  if (params.productId) search.set("productId", params.productId);
  if (params.status && params.status !== "ALL")
    search.set("status", params.status);
  if (params.channel && params.channel !== "ALL")
    search.set("channel", params.channel);
  if (params.search) search.set("search", params.search);
  if (params.dateFrom) search.set("dateFrom", params.dateFrom);
  if (params.dateTo) search.set("dateTo", params.dateTo);
  const qs = search.toString();
  return downloadAuthorizedCsv(
    `/admin/notify-requests/export${qs ? `?${qs}` : ""}`,
    "mishtibag-notify-requests.csv",
  );
}

// ---------- F7: Recommendations ----------
export function getAdminRecommendations(
  params: { page?: number; limit?: number; search?: string } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  return apiClient<
    ApiResponse<{
      items: import("@/types").AdminRecommendationProductRow[];
      settings: import("@/types").RecommendationSettings;
    }>
  >("/admin/recommendations", { query });
}

export function recalculateAdminRecommendations() {
  return apiClient<
    ApiResponse<{
      ordersScanned: number;
      pairsUpdated: number;
      computedAt: string;
    }>
  >("/admin/recommendations/recalculate", { method: "POST" });
}

export function upsertAdminRecommendationPin(payload: {
  productId: string;
  relatedProductId: string;
  isPinned: boolean;
  isExcluded: boolean;
  sortOrder?: number;
}) {
  return apiClient<ApiResponse<import("@/types").AdminRecommendationPair>>(
    "/admin/recommendations/pin",
    { method: "POST", body: payload },
  );
}

export function deleteAdminRecommendation(id: string) {
  return apiClient<ApiResponse<null>>(`/admin/recommendations/${id}`, {
    method: "DELETE",
  });
}

export function updateAdminRecommendationSettings(payload: {
  fbtLookbackDays?: number;
  fbtMaxItems?: number;
}) {
  return apiClient<ApiResponse<import("@/types").RecommendationSettings>>(
    "/admin/recommendations/settings",
    { method: "PATCH", body: payload },
  );
}

// ---------- F8: Product Q&A ----------
export interface AdminQaListParams {
  page?: number;
  limit?: number;
  status?: "ALL" | "PENDING" | "APPROVED" | "REJECTED";
  answered?: "all" | "yes" | "no";
  productId?: string;
  search?: string;
}

export function getAdminProductQuestions(params: AdminQaListParams = {}) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.status && params.status !== "ALL") query.status = params.status;
  if (params.answered && params.answered !== "all")
    query.answered = params.answered;
  if (params.productId) query.productId = params.productId;
  if (params.search) query.search = params.search;
  return apiClient<
    ApiResponse<{
      items: import("@/types").AdminProductQuestion[];
      unansweredCount: number;
    }>
  >("/admin/product-qa", { query });
}

export function getAdminQaUnansweredCount() {
  return apiClient<ApiResponse<{ unansweredCount: number }>>(
    "/admin/product-qa/unanswered-count",
  );
}

export function answerAdminQuestion(
  id: string,
  payload: { answer: string; approve?: boolean },
) {
  return apiClient<ApiResponse<import("@/types").AdminProductQuestion>>(
    `/admin/product-qa/${id}/answer`,
    { method: "POST", body: payload },
  );
}

export function updateAdminQuestion(
  id: string,
  payload: {
    question?: string;
    answer?: string | null;
    status?: import("@/types").QaStatus;
    isActive?: boolean;
  },
) {
  return apiClient<ApiResponse<import("@/types").AdminProductQuestion>>(
    `/admin/product-qa/${id}`,
    { method: "PATCH", body: payload },
  );
}

export function deleteAdminQuestion(id: string) {
  return apiClient<ApiResponse<null>>(`/admin/product-qa/${id}`, {
    method: "DELETE",
  });
}

export function getAdminQaSettings() {
  return apiClient<ApiResponse<import("@/types").QaSettings>>(
    "/admin/product-qa/settings",
  );
}

export function updateAdminQaSettings(payload: {
  qaAutoApprove?: boolean;
  qaTelegramAlert?: boolean;
  qaBlockedWords?: string | string[];
}) {
  return apiClient<ApiResponse<import("@/types").QaSettings>>(
    "/admin/product-qa/settings",
    { method: "PATCH", body: payload },
  );
}

// ---------- F3: Bulk Price Tiers ----------
export function getAdminBulkTiers(
  params: {
    page?: number;
    limit?: number;
    productId?: string;
    search?: string;
    isActive?: "ALL" | "true" | "false";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.productId) query.productId = params.productId;
  if (params.search) query.search = params.search;
  if (params.isActive && params.isActive !== "ALL")
    query.isActive = params.isActive;
  return apiClient<ApiResponse<import("@/types").AdminBulkTierRow[]>>(
    "/admin/bulk-pricing",
    { query },
  );
}

export function createAdminBulkTier(payload: {
  productId: string;
  variantId?: string | null;
  minQty: number;
  unitPrice: number;
  labelBn?: string | null;
  labelEn?: string | null;
  isActive?: boolean;
}) {
  return apiClient<ApiResponse<import("@/types").AdminBulkTierRow>>(
    "/admin/bulk-pricing",
    { method: "POST", body: payload },
  );
}

export function updateAdminBulkTier(
  id: string,
  payload: {
    minQty?: number;
    unitPrice?: number;
    labelBn?: string | null;
    labelEn?: string | null;
    isActive?: boolean;
  },
) {
  return apiClient<ApiResponse<import("@/types").AdminBulkTierRow>>(
    `/admin/bulk-pricing/${id}`,
    { method: "PATCH", body: payload },
  );
}

export function deleteAdminBulkTier(id: string) {
  return apiClient<ApiResponse<null>>(`/admin/bulk-pricing/${id}`, {
    method: "DELETE",
  });
}

// ---------- F2: Bundles & Flash Sales ----------
export function getAdminBundles(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: "ALL" | "true" | "false";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.isActive && params.isActive !== "ALL")
    query.isActive = params.isActive;
  return apiClient<ApiResponse<import("@/types").PublicBundle[]>>(
    "/admin/bundles",
    { query },
  );
}

export function createAdminBundle(formData: FormData) {
  return apiClient<ApiResponse<import("@/types").PublicBundle>>(
    "/admin/bundles",
    { method: "POST", body: formData },
  );
}

export function updateAdminBundle(id: string, formData: FormData) {
  return apiClient<ApiResponse<import("@/types").PublicBundle>>(
    `/admin/bundles/${id}`,
    { method: "PATCH", body: formData },
  );
}

export function deleteAdminBundle(id: string) {
  return apiClient<ApiResponse<null>>(`/admin/bundles/${id}`, {
    method: "DELETE",
  });
}

export function getAdminFlashSales(
  params: {
    page?: number;
    limit?: number;
    status?: "all" | "active" | "scheduled" | "ended";
    search?: string;
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.status) query.status = params.status;
  if (params.search) query.search = params.search;
  return apiClient<
    ApiResponse<{
      items: import("@/types").AdminFlashSaleRow[];
      serverTime: string;
    }>
  >("/admin/flash-sales", { query });
}

export function createAdminFlashSale(payload: {
  titleBn: string;
  titleEn?: string | null;
  badgeTextBn?: string | null;
  badgeTextEn?: string | null;
  productId?: string | null;
  variantId?: string | null;
  bundleId?: string | null;
  discountType: import("@/types").FlashDiscountType;
  discountValue: number;
  maxQuantity?: number | null;
  startsAt: string;
  endsAt: string;
  isActive?: boolean;
  sortOrder?: number;
}) {
  return apiClient<ApiResponse<import("@/types").AdminFlashSaleRow>>(
    "/admin/flash-sales",
    { method: "POST", body: payload },
  );
}

export function updateAdminFlashSale(
  id: string,
  payload: Partial<{
    titleBn: string;
    titleEn: string | null;
    badgeTextBn: string | null;
    badgeTextEn: string | null;
    discountType: import("@/types").FlashDiscountType;
    discountValue: number;
    maxQuantity: number | null;
    startsAt: string;
    endsAt: string;
    isActive: boolean;
    sortOrder: number;
  }>,
) {
  return apiClient<ApiResponse<import("@/types").AdminFlashSaleRow>>(
    `/admin/flash-sales/${id}`,
    { method: "PATCH", body: payload },
  );
}

export function deleteAdminFlashSale(id: string) {
  return apiClient<ApiResponse<null>>(`/admin/flash-sales/${id}`, {
    method: "DELETE",
  });
}

export function getAdminFlashStackingSettings() {
  return apiClient<ApiResponse<import("@/types").StackingSettings>>(
    "/admin/flash-sales/settings",
  );
}

export function updateAdminFlashStackingSettings(
  payload: Partial<import("@/types").StackingSettings>,
) {
  return apiClient<ApiResponse<import("@/types").StackingSettings>>(
    "/admin/flash-sales/settings",
    { method: "PATCH", body: payload },
  );
}

// ---------- F5: Delivery Slots ----------
export interface AdminDeliverySlotRow {
  id: string;
  nameBn: string;
  nameEn: string;
  startTime: string;
  endTime: string;
  maxCapacity: number | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminBlackoutDateRow {
  id: string;
  date: string;
  reasonBn?: string | null;
  reasonEn?: string | null;
}

export interface AdminSlotSettings {
  deliverySlotRequired: boolean;
  deliveryMinLeadDays: number;
  deliveryMaxAdvanceDays: number;
  deliveryCutoffTime: string;
  deliveryAllowedWeekdays: string;
}

export function getAdminDeliverySlotsOverview() {
  return apiClient<
    ApiResponse<{
      slots: AdminDeliverySlotRow[];
      blackoutDates: AdminBlackoutDateRow[];
      settings: AdminSlotSettings;
    }>
  >("/delivery/admin/slots");
}

export function createAdminDeliverySlot(payload: {
  nameBn: string;
  nameEn: string;
  startTime: string;
  endTime: string;
  maxCapacity?: number | null;
  sortOrder?: number;
  isActive?: boolean;
}) {
  return apiClient<ApiResponse<AdminDeliverySlotRow>>("/delivery/admin/slots", {
    method: "POST",
    body: payload,
  });
}

export function updateAdminDeliverySlot(
  id: string,
  payload: Partial<{
    nameBn: string;
    nameEn: string;
    startTime: string;
    endTime: string;
    maxCapacity: number | null;
    sortOrder: number;
    isActive: boolean;
  }>,
) {
  return apiClient<ApiResponse<AdminDeliverySlotRow>>(
    `/delivery/admin/slots/${id}`,
    { method: "PATCH", body: payload },
  );
}

export function deleteAdminDeliverySlot(id: string) {
  return apiClient<ApiResponse<null>>(`/delivery/admin/slots/${id}`, {
    method: "DELETE",
  });
}

export function addAdminBlackoutDate(payload: {
  date: string;
  reasonBn?: string | null;
  reasonEn?: string | null;
}) {
  return apiClient<ApiResponse<AdminBlackoutDateRow>>(
    "/delivery/admin/blackout-dates",
    { method: "POST", body: payload },
  );
}

export function deleteAdminBlackoutDate(id: string) {
  return apiClient<ApiResponse<null>>(`/delivery/admin/blackout-dates/${id}`, {
    method: "DELETE",
  });
}

export function updateAdminDeliverySlotSettings(
  payload: Partial<AdminSlotSettings>,
) {
  return apiClient<ApiResponse<AdminSlotSettings>>(
    "/delivery/admin/slot-settings",
    { method: "PATCH", body: payload },
  );
}

// Loyalty & Referral (F6)
export function getAdminLoyaltySettings() {
  return apiClient<ApiResponse<LoyaltySettings>>("/admin/loyalty/settings");
}

export function updateAdminLoyaltySettings(payload: LoyaltySettings) {
  return apiClient<ApiResponse<LoyaltySettings>>("/admin/loyalty/settings", {
    method: "PATCH",
    body: payload,
  });
}

export function getAdminLoyaltyAccounts(
  params: { page?: number; limit?: number; search?: string } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  return apiClient<ApiResponse<AdminLoyaltyAccount[]>>(
    "/admin/loyalty/accounts",
    { query },
  );
}

export function getAdminLoyaltyTransactions(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.type) query.type = params.type;
  return apiClient<ApiResponse<AdminLoyaltyTransaction[]>>(
    "/admin/loyalty/transactions",
    { query },
  );
}

export function getAdminLoyaltyReferrals(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.status) query.status = params.status;
  return apiClient<ApiResponse<AdminReferralRecord[]>>(
    "/admin/loyalty/referrals",
    { query },
  );
}

export function adjustAdminLoyaltyPoints(payload: {
  phone: string;
  points: number;
  reason: string;
}) {
  return apiClient<ApiResponse<unknown>>("/admin/loyalty/adjust", {
    method: "POST",
    body: payload,
  });
}

export async function downloadAdminLoyaltyCsv() {
  return downloadAuthorizedCsv(
    "/admin/loyalty/export",
    "mishtibag-loyalty-accounts.csv",
  );
}
