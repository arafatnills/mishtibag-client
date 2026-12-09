export type UnitType = "KG" | "GRAM" | "PIECE" | "LITER";
export type DiscountType = "PERCENTAGE" | "FIXED";
export type PaymentMethod = "COD" | "BKASH";
export type PaymentStatus =
  | "UNPAID"
  | "PENDING_VERIFICATION"
  | "PAID"
  | "FAILED"
  | "REFUNDED";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export interface Category {
  id: string;
  nameBn: string;
  nameEn: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
  sortOrder: number;
  _count?: { products: number };
}

export interface ProductImage {
  id: string;
  url: string;
  publicId?: string | null;
  alt?: string | null;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  nameBn: string;
  nameEn?: string | null;
  sku?: string | null;
  price: number;
  salePrice?: number | null;
  stock: number;
  isActive: boolean;
  sortOrder: number;
}

export interface Offer {
  id: string;
  title: string;
  titleEn?: string | null;
  description?: string | null;
  buyQuantity: number;
  freeQuantity: number;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;
  productId: string;
  variantId?: string | null;
  product?: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
    basePrice: number;
    salePrice?: number | null;
    effectivePrice: number;
    unitType: UnitType;
    images: ProductImage[];
  };
  variant?: {
    id: string;
    nameBn: string;
    nameEn?: string | null;
    price: number;
    salePrice?: number | null;
  } | null;
}

export type AvailabilityStatus =
  | "AVAILABLE"
  | "PRE_ORDER"
  | "COMING_SOON"
  | "OUT_OF_SEASON";

export interface Product {
  id: string;
  nameBn: string;
  nameEn: string;
  slug: string;
  shortDescription?: string | null;
  description: string;
  origin?: string | null;
  unitType: UnitType;
  unitValue: number;
  basePrice: number;
  salePrice?: number | null;
  stock: number;
  effectivePrice: number;
  soldCount: number;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  availabilityStatus?: AvailabilityStatus;
  effectiveAvailabilityStatus?: AvailabilityStatus;
  expectedDeliveryFrom?: string | null;
  expectedDeliveryTo?: string | null;
  preOrderLimit?: number | null;
  preOrderRemaining?: number | null;
  preOrderNote?: string | null;
  preOrderNoteEn?: string | null;
  seasonEndsAt?: string | null;
  canOrder?: boolean;
  hasPreOrderLimit?: boolean;
  preOrderFewLeft?: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
  categoryId: string;
  category: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
  };
  images: ProductImage[];
  variants: ProductVariant[];
  offers: Offer[];
  createdAt: string;
  updatedAt: string;
}

export interface District {
  id: number;
  nameEn: string;
  nameBn: string;
  divisionEn: string;
  divisionBn: string;
  deliveryZoneId?: string | null;
  deliveryChargeOverride?: number | null;
  deliveryZone?: {
    id: string;
    name: string;
    nameEn?: string | null;
    charge: number;
  } | null;
}

export interface Thana {
  id: number;
  nameEn: string;
  nameBn: string;
  districtId: number;
}

export interface DeliveryZone {
  id: string;
  name: string;
  nameEn?: string | null;
  charge: number;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
  _count?: { districts: number };
}

export interface DeliveryCalculation {
  districtId: number;
  districtNameBn: string;
  districtNameEn: string;
  zoneName: string;
  baseCharge: number;
  charge: number;
  isFreeDelivery: boolean;
  freeDeliveryThreshold: number;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;
}

export interface CouponValidationResult {
  couponId: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  discount: number;
}

export interface SiteSetting {
  id: number;
  shopName: string;
  shopNameEn?: string | null;
  tagline: string;
  taglineEn?: string | null;
  logoUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  addressEn?: string | null;
  facebookUrl: string;
  youtubeUrl: string;
  bkashNumber: string;
  bkashAccountType: string;
  bkashInstructions: string;
  bkashInstructionsEn?: string | null;
  codNote: string;
  codNoteEn?: string | null;
  announcementText: string;
  announcementTextEn?: string | null;
  announcementActive: boolean;
  footerText: string;
  footerTextEn?: string | null;
  freeDeliveryThreshold: number;
  lowStockThreshold: number;
  bannerAutoplayEnabled?: boolean;
  bannerAutoplaySeconds?: number;
  metaTitle: string;
  metaDescription: string;
}

export interface Banner {
  id: string;
  title: string;
  titleEn?: string | null;
  subtitle?: string | null;
  subtitleEn?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  altText?: string | null;
  altTextEn?: string | null;
  link?: string | null;
  buttonText?: string | null;
  buttonTextEn?: string | null;
  sortOrder: number;
  isActive?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BannerAutoplaySettings {
  enabled: boolean;
  seconds: number;
}

export interface PublicBannersResponse {
  banners: Banner[];
  autoplay: BannerAutoplaySettings;
}

export interface Testimonial {
  id: string;
  name: string;
  nameEn?: string | null;
  location?: string | null;
  locationEn?: string | null;
  content: string;
  contentEn?: string | null;
  rating: number;
  imageUrl?: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface OrderItem {
  id: string;
  productId?: string | null;
  variantId?: string | null;
  productNameBn: string;
  productNameEn: string;
  variantName?: string | null;
  imageUrl?: string | null;
  unitLabel: string;
  unitPrice: number;
  quantity: number;
  freeQuantity: number;
  lineTotal: number;
  offerTitle?: string | null;
  availabilityStatus?: AvailabilityStatus;
}

export interface OrderStatusHistoryItem {
  id: string;
  orderStatus?: OrderStatus | null;
  paymentStatus?: PaymentStatus | null;
  note?: string | null;
  changedBy?: string | null;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  method: PaymentMethod;
  provider: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  senderNumber?: string | null;
  trxId?: string | null;
  verifiedAt?: string | null;
  verifiedBy?: string | null;
  note?: string | null;
  createdAt: string;
  order?: {
    id: string;
    orderNumber: string;
    customerName: string;
    phone: string;
    grandTotal: number;
    orderStatus: OrderStatus;
    createdAt: string;
  };
}

export type OrderSource =
  | "WEBSITE"
  | "FACEBOOK"
  | "WHATSAPP"
  | "PHONE"
  | "OTHER";

export type ManualOrderSource = Exclude<OrderSource, "WEBSITE">;

export interface CustomerLookupResult {
  found: boolean;
  phone: string;
  customerName: string | null;
  email: string | null;
  districtId: number | null;
  districtName: string | null;
  thanaId: number | null;
  thanaName: string | null;
  address: string | null;
  lastOrderAt: string | null;
}

export interface ManualOrderPreviewResponse {
  items: Array<{
    productId: string;
    variantId: string | null;
    productNameBn: string;
    productNameEn: string;
    variantName: string | null;
    imageUrl: string | null;
    unitLabel: string;
    unitPrice: number;
    quantity: number;
    freeQuantity: number;
    lineTotal: number;
    offerTitle: string | null;
    availabilityStatus: AvailabilityStatus;
  }>;
  subtotal: number;
  discount: number;
  couponCode: string | null;
  calculatedDeliveryCharge: number;
  isFreeDeliveryApplied: boolean;
  deliveryCharge: number;
  deliveryChargeOverridden: boolean;
  grandTotal: number;
  isPreOrder: boolean;
  expectedDeliveryFrom?: string | null;
  expectedDeliveryTo?: string | null;
}

export interface CreateManualOrderPayload {
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  districtId: number;
  thanaId: number;
  deliveryNote?: string;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  bkashSenderNumber?: string;
  bkashTrxId?: string;
  orderSource: ManualOrderSource;
  orderStatus?: "PENDING" | "CONFIRMED";
  adminNote?: string;
  deliveryChargeOverride?: number;
  deliveryOverrideReason?: string;
  items: Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
  }>;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email?: string | null;
  address: string;
  deliveryNote?: string | null;
  districtId: number;
  thanaId: number;
  districtName: string;
  thanaName: string;
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  deliveryCharge: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  orderSource?: OrderSource;
  createdByAdminId?: string | null;
  adminNote?: string | null;
  isPreOrder?: boolean;
  expectedDeliveryFrom?: string | null;
  expectedDeliveryTo?: string | null;
  courierProvider?: string | null;
  consignmentId?: string | null;
  trackingCode?: string | null;
  courierStatus?: string | null;
  courierNeedsAttention?: boolean;
  courierBookedAt?: string | null;
  courierStatusUpdatedAt?: string | null;
  courierCodAmount?: number | null;
  courierError?: string | null;
  courierLastRaw?: unknown;
  courierEvents?: CourierEventItem[];
  customerRisk?: CustomerRiskSummary | null;
  items: OrderItem[];
  payment?: PaymentRecord | null;
  statusHistory?: OrderStatusHistoryItem[];
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { items: number };
}

export interface PublicTrackedOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  districtName: string;
  thanaName: string;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  orderSource?: OrderSource;
  createdByAdminId?: string | null;
  adminNote?: string | null;
  isPreOrder?: boolean;
  expectedDeliveryFrom?: string | null;
  expectedDeliveryTo?: string | null;
  courier?: {
    provider: string;
    trackingCode: string;
    stage: string;
    statusLabelBn: string;
    statusLabelEn: string;
    updatedAt?: string | null;
  } | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  statusHistory: OrderStatusHistoryItem[];
}

export interface TrackOrderResponse {
  orders: PublicTrackedOrder[];
  matchedOrderNumber: string | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  subject?: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface CustomerSummary {
  phone: string;
  customerName: string;
  email?: string | null;
  districtName: string;
  thanaName: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string;
}

export interface DashboardAnalytics {
  sales: {
    today: { revenue: number; orders: number };
    week: { revenue: number; orders: number };
    month: { revenue: number; orders: number };
  };
  totalOrders: number;
  ordersByStatus: Record<string, number>;
  pendingBkashCount: number;
  unreadMessages: number;
  lowStockProducts: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
    stock: number;
    images: ProductImage[];
  }[];
  topProducts: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
    effectivePrice: number;
    stock: number;
    soldCount: number;
    images: ProductImage[];
  }[];
  recentOrders: Order[];
  revenueSeries: { date: string; revenue: number; orders: number }[];
  abandonedSummary?: AbandonedCartSummary;
  courierSummary?: {
    bookedCount: number;
    inDeliveryCount: number;
    deliveredCount: number;
    returnedCount: number;
    attentionCount: number;
  };
}

export type AbandonedCartStatus =
  | "ACTIVE"
  | "CONTACTED"
  | "RECOVERED"
  | "EXPIRED";

export interface AbandonedCartItemSnapshot {
  productId: string;
  variantId: string | null;
  productNameBn: string;
  productNameEn: string;
  variantName: string | null;
  unitLabel: string;
  unitPrice: number;
  quantity: number;
  freeQuantity: number;
  lineTotal: number;
}

export interface AbandonedCartSummary {
  abandoned7d: number;
  activeCount: number;
  contactedCount: number;
  recoveredCount: number;
  recoveredRevenue: number;
  idleMinutesThreshold: number;
}

export interface AbandonedCart {
  id: string;
  clientToken: string;
  phone: string;
  maskedPhone: string;
  name?: string | null;
  districtName?: string | null;
  thanaName?: string | null;
  items: AbandonedCartItemSnapshot[];
  subtotal: number;
  language: string;
  utmSource?: string | null;
  status: AbandonedCartStatus;
  contactedAt?: string | null;
  adminNote?: string | null;
  recoveredOrderId?: string | null;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationLogStatus = "SENT" | "FAILED" | "SKIPPED";

export interface WhatsAppNotificationLog {
  id: string;
  type: string;
  channel: string;
  orderId?: string | null;
  orderNumber?: string | null;
  status: NotificationLogStatus;
  errorCode?: string | null;
  errorMessage?: string | null;
  providerMessageId?: string | null;
  createdAt: string;
}

export interface WhatsAppStatusResponse {
  configured: {
    accessToken: boolean;
    phoneNumberId: boolean;
    businessAccountId: boolean;
    adminNumbers: boolean;
    templateName: boolean;
  };
  isReady: boolean;
  enabled: boolean;
  mode: "text" | "template";
  templateLang: string;
  apiVersion: string;
  maskedAdminNumbers: string[];
  maskedExtraNumbers: string[];
  recentLogs: WhatsAppNotificationLog[];
}

export interface WhatsAppTestResult {
  success: boolean;
  mode: "text" | "template";
  errorCode?: string;
  errorMessage?: string;
  messageId?: string;
  results: {
    recipient: string;
    success: boolean;
    httpStatus?: number;
    errorCode?: string;
    errorMessage?: string;
    messageId?: string;
  }[];
}

export type TelegramNotificationLog = WhatsAppNotificationLog;

export interface TelegramStatusResponse {
  configured: {
    botToken: boolean;
    chatIds: boolean;
    apiBase: boolean;
  };
  isReady: boolean;
  enabled: boolean;
  maskedChatIds: string[];
  maskedExtraChatIds: string[];
  recentLogs: TelegramNotificationLog[];
}

export interface TelegramTestResult {
  success: boolean;
  errorCode?: string;
  errorMessage?: string;
  messageId?: string;
  results: {
    chatId: string;
    success: boolean;
    httpStatus?: number;
    errorCode?: string;
    errorMessage?: string;
    messageId?: string;
  }[];
}

export interface MetaTrackingLog {
  id: string;
  eventName: string;
  eventId: string;
  orderId?: string | null;
  status: NotificationLogStatus;
  httpStatus?: number | null;
  errorMessage?: string | null;
  createdAt: string;
}

export interface MetaTrackingStatusResponse {
  configured: {
    pixelId: boolean;
    accessToken: boolean;
    testEventCode: boolean;
  };
  isReady: boolean;
  enabled: boolean;
  testMode: boolean;
  environment?: string;
  deploymentId?: string | null;
  commit?: string | null;
  apiVersion: string;
  recentLogs: MetaTrackingLog[];
}

export interface MetaTrackingTestResult {
  success: boolean;
  httpStatus?: number;
  eventsReceived?: number;
  errorCode?: string;
  errorMessage?: string;
}

export type CourierRiskLevel = "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN";

export interface CustomerRiskSummary {
  phone: string;
  riskLevel: CourierRiskLevel;
  totalParcels: number | null;
  deliveredCount: number | null;
  cancelledCount: number | null;
  successRate: number | null;
  scoringDisabled?: boolean;
  rawResponse?: unknown;
  cached?: boolean;
  fetchedAt: string;
  unavailableReason?: string;
}

export interface CourierEventItem {
  id: string;
  orderId?: string | null;
  source:
    | "BOOKING"
    | "REFRESH"
    | "WEBHOOK"
    | "PICKUP_REQUEST"
    | "RETURN_REQUEST";
  status?: string | null;
  processingStatus: string;
  note?: string | null;
  createdAt: string;
  order?: {
    orderNumber: string;
    trackingCode?: string | null;
  } | null;
}

export interface SteadfastStatusResponse {
  provider: "STEADFAST";
  configured: boolean;
  enabled: boolean;
  credentialsRejected: boolean;
  credentialsRejectedUntil: number | null;
  isReady: boolean;
  baseUrlHost: string;
  webhookConfigured: boolean;
  balanceSnapshot: { balance: number | null; updatedAt: string } | null;
}

export interface SteadfastBalanceResponse {
  balance: number | null;
  cached: boolean;
  updatedAt: string;
  configured: boolean;
  errorMessage?: string;
}

export interface SteadfastPaymentsResponse {
  items: Record<string, unknown>[];
  cached: boolean;
  page: number;
  configured: boolean;
  errorMessage?: string;
}

export interface SteadfastTrackingStep {
  status: string;
  message: string;
  timestamp: string | null;
}

export interface PublicCourierTrackingStep {
  stage: string;
  labelBn: string;
  labelEn: string;
  time: string | null;
}

export interface SteadfastBulkBookItemResult {
  orderId: string;
  orderNumber?: string;
  outcome: "booked" | "skipped" | "failed";
  consignmentId?: string;
  trackingCode?: string;
  errorCode?: string;
  reason: string;
}

export interface SteadfastBulkBookResponse {
  results: SteadfastBulkBookItemResult[];
  summary: {
    total: number;
    booked: number;
    skipped: number;
    failed: number;
  };
}
