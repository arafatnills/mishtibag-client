import apiClient from "@/lib/apiClient";
import type {
  AbandonedCart,
  AbandonedCartStatus,
  AbandonedCartSummary,
  ApiResponse,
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
  ManualOrderPreviewResponse,
  MetaTrackingLog,
  MetaTrackingStatusResponse,
  MetaTrackingTestResult,
  Offer,
  Order,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Product,
  SiteSetting,
  SteadfastBalanceResponse,
  SteadfastBulkBookResponse,
  SteadfastPaymentsResponse,
  SteadfastStatusResponse,
  SteadfastTrackingStep,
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
