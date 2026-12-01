import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  Banner,
  Category,
  ContactMessage,
  Coupon,
  CustomerSummary,
  DashboardAnalytics,
  DeliveryZone,
  District,
  Offer,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Product,
  SiteSetting,
  Testimonial,
} from "@/types";

// Dashboard
export function getDashboardAnalytics() {
  return apiClient<ApiResponse<DashboardAnalytics>>("/analytics/dashboard");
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
    districtId?: number | "";
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.orderStatus) query.orderStatus = params.orderStatus;
  if (params.paymentStatus) query.paymentStatus = params.paymentStatus;
  if (params.paymentMethod) query.paymentMethod = params.paymentMethod;
  if (params.districtId) query.districtId = params.districtId;
  return apiClient<ApiResponse<Order[]>>("/orders/admin/all", { query });
}

export function getAdminOrderById(id: string) {
  return apiClient<ApiResponse<{ order: Order; shop: SiteSetting | null }>>(
    `/orders/admin/${id}`,
  );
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
  } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  if (params.category) query.category = params.category;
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
export function getAdminCategories() {
  return apiClient<ApiResponse<Category[]>>("/categories/admin/all");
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
export function getAdminOffers() {
  return apiClient<ApiResponse<Offer[]>>("/offers/admin/all");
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

export function getAdminCoupons() {
  return apiClient<ApiResponse<Coupon[]>>("/coupons/admin/all");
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
export function getAdminDeliveryZones() {
  return apiClient<ApiResponse<DeliveryZone[]>>("/delivery/admin/zones");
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

export function getAdminBanners() {
  return apiClient<ApiResponse<Banner[]>>("/banners/admin/all");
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
export function getAdminTestimonials() {
  return apiClient<ApiResponse<Testimonial[]>>("/testimonials/admin/all");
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
export function getAdminContactMessages(page = 1, limit = 20) {
  return apiClient<ApiResponse<ContactMessage[]>>("/contacts/admin/all", {
    query: { page, limit },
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
  params: { page?: number; limit?: number; search?: string } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  return apiClient<ApiResponse<CustomerSummary[]>>("/customers/admin/all", {
    query,
  });
}

export function getAdminCustomerOrders(phone: string) {
  return apiClient<ApiResponse<Order[]>>(`/customers/admin/${phone}/orders`);
}
