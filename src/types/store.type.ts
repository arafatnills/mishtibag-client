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
  lowStockThreshold?: number | null;
  isActive: boolean;
  sortOrder: number;
  flashSale?: FlashSaleSummary | null;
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
  lowStockThreshold?: number | null;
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
  pendingNotifyCount?: number;
  becameAvailableFromUnavailable?: boolean;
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
  priceTiers?: ProductPriceTier[];
  flashSale?: FlashSaleSummary | null;
  createdAt: string;
  updatedAt: string;
}

export type FlashDiscountType = "PERCENT" | "FIXED_AMOUNT" | "FIXED_PRICE";

export interface FlashSaleSummary {
  applied: boolean;
  flashSaleId: string | null;
  flashSaleTitle: string | null;
  badgeTextBn: string | null;
  badgeTextEn: string | null;
  endsAt: string | null;
  regularPrice: number;
  salePrice: number;
  discountPerUnit: number;
  remainingQuantity: number | null;
  serverTime?: string;
}

export interface BundleItemSummary {
  id: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  product: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
    basePrice: number;
    salePrice?: number | null;
    stock: number;
    isActive: boolean;
    unitType: UnitType;
    images: ProductImage[];
  };
  variant?: {
    id: string;
    nameBn: string;
    nameEn?: string | null;
    price: number;
    salePrice?: number | null;
    stock: number;
    isActive: boolean;
  } | null;
}

export interface PublicBundle {
  id: string;
  nameBn: string;
  nameEn: string;
  slug: string;
  descriptionBn?: string | null;
  descriptionEn?: string | null;
  imageUrl?: string | null;
  bundlePrice: number;
  regularTotal: number;
  effectivePrice: number;
  savings: number;
  availableStock: number;
  isOrderable: boolean;
  hasPreOrder: boolean;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  startsAt?: string | null;
  endsAt?: string | null;
  items: BundleItemSummary[];
  flashSale?: FlashSaleSummary | null;
}

export interface PublicFlashSaleRow {
  id: string;
  titleBn: string;
  titleEn?: string | null;
  badgeTextBn?: string | null;
  badgeTextEn?: string | null;
  productId?: string | null;
  variantId?: string | null;
  bundleId?: string | null;
  discountType: FlashDiscountType;
  discountValue: number;
  maxQuantity?: number | null;
  soldQuantity: number;
  startsAt: string;
  endsAt: string;
  regularPrice: number;
  flashPrice: number;
  discountPerUnit: number;
  remainingQuantity: number | null;
  product?: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
    images: ProductImage[];
    stock: number;
    unitType: UnitType;
    unitValue: number;
  } | null;
  variant?: {
    id: string;
    nameBn: string;
    nameEn?: string | null;
  } | null;
  bundle?: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
    bundlePrice: number;
    imageUrl?: string | null;
  } | null;
}

export interface AdminFlashSaleRow {
  id: string;
  titleBn: string;
  titleEn?: string | null;
  badgeTextBn?: string | null;
  badgeTextEn?: string | null;
  productId?: string | null;
  variantId?: string | null;
  bundleId?: string | null;
  discountType: FlashDiscountType;
  discountValue: number;
  maxQuantity?: number | null;
  soldQuantity: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  sortOrder: number;
  product?: { id: string; nameBn: string; nameEn: string; slug: string } | null;
  variant?: { id: string; nameBn: string; nameEn?: string | null } | null;
  bundle?: { id: string; nameBn: string; nameEn: string; slug: string } | null;
}

export interface StackingSettings {
  allowFlashSaleWithCoupon: boolean;
  allowFlashSaleWithTier: boolean;
  allowFlashSaleWithOffer: boolean;
  allowBundleWithCoupon: boolean;
}

export interface ProductPriceTier {
  id: string;
  productId: string;
  variantId?: string | null;
  minQty: number;
  unitPrice: number;
  labelBn?: string | null;
  labelEn?: string | null;
  isActive: boolean;
}

export interface AdminBulkTierRow extends ProductPriceTier {
  product: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
    basePrice: number;
    salePrice?: number | null;
  };
  variant?: {
    id: string;
    nameBn: string;
    nameEn?: string | null;
    price: number;
    salePrice?: number | null;
  } | null;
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
  notifyAllowOutOfStock?: boolean;
  notifyTemplateBn?: string;
  notifyTemplateEn?: string;
  giftWrapEnabled?: boolean;
  giftWrapFee?: number;
  giftWrapLabelBn?: string;
  giftWrapLabelEn?: string;
}

export type NotifyChannel = "WHATSAPP" | "CALL" | "SMS";
export type NotifyRequestStatus = "PENDING" | "NOTIFIED" | "CANCELLED";

export interface StockNotifyRequestItem {
  id: string;
  productId: string;
  variantId?: string | null;
  phone: string;
  name?: string | null;
  channel: NotifyChannel;
  language: string;
  status: NotifyRequestStatus;
  notifiedAt?: string | null;
  createdAt: string;
  effectiveAvailabilityStatus?: AvailabilityStatus;
  whatsappClickToChat?: string;
  product: {
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
    availabilityStatus: AvailabilityStatus;
    seasonEndsAt?: string | null;
    stock: number;
    isActive: boolean;
  };
  variant?: {
    id: string;
    nameBn: string;
    nameEn?: string | null;
  } | null;
}

export interface NotifyDemandSummaryItem {
  productId: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  stock: number;
  isActive: boolean;
  imageUrl?: string | null;
  availabilityStatus: AvailabilityStatus;
  effectiveAvailabilityStatus: AvailabilityStatus;
  pendingCount: number;
  notifiedCount: number;
  cancelledCount: number;
  lastRequestAt?: string | null;
}

export interface NotifyProductSubscribersResult {
  productId: string;
  notifiedCount: number;
  whatsappConfigured: boolean;
  whatsappSent: number;
  whatsappFailed: number;
  whatsappSkipped: number;
  links: Array<{
    id: string;
    name?: string | null;
    phone: string;
    channel: NotifyChannel;
    language: string;
    message: string;
    whatsappClickToChat: string;
  }>;
}

export interface NotifySettings {
  notifyAllowOutOfStock: boolean;
  notifyTemplateBn: string;
  notifyTemplateEn: string;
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
  baseUnitPrice?: number | null;
  unitPrice: number;
  appliedTierMinQty?: number | null;
  appliedTierLabel?: string | null;
  bundleId?: string | null;
  bundleNameBn?: string | null;
  bundleNameEn?: string | null;
  bundleComponents?: Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
    productNameBn: string;
    productNameEn: string;
    variantName?: string | null;
  }> | null;
  flashSaleId?: string | null;
  flashSaleTitle?: string | null;
  flashSaleDiscount?: number;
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
  loyaltyPointsBalance?: number;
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
  giftWrapSelected?: boolean;
  giftWrapFee?: number;
  loyaltyPointsRedeemed?: number;
  loyaltyDiscount?: number;
  referralCodeUsed?: string | null;
  referralDiscount?: number;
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
  referralCode?: string;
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
  loyaltyPointsEarned?: number;
  loyaltyPointsRedeemed?: number;
  loyaltyDiscount?: number;
  referralCodeUsed?: string | null;
  referralDiscount?: number;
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
  isGift?: boolean;
  giftMessage?: string | null;
  giftHidePrices?: boolean;
  giftWrapSelected?: boolean;
  giftWrapFee?: number;
  giftRecipientName?: string | null;
  giftRecipientPhone?: string | null;
  giftRecipientAddress?: string | null;
  giftRecipientDistrictId?: number | null;
  giftRecipientThanaId?: number | null;
  giftRecipientDistrictName?: string | null;
  giftRecipientThanaName?: string | null;
  preferredDeliveryDate?: string | null;
  deliverySlotId?: string | null;
  deliverySlotLabel?: string | null;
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
  isGift?: boolean;
  giftMessage?: string | null;
  giftHidePrices?: boolean;
  giftWrapSelected?: boolean;
  giftWrapFee?: number;
  giftRecipientName?: string | null;
  giftRecipientPhone?: string | null;
  giftRecipientAddress?: string | null;
  giftRecipientDistrictId?: number | null;
  giftRecipientThanaId?: number | null;
  giftRecipientDistrictName?: string | null;
  giftRecipientThanaName?: string | null;
  preferredDeliveryDate?: string | null;
  deliverySlotId?: string | null;
  deliverySlotLabel?: string | null;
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
  baseUnitPrice?: number | null;
  unitPrice: number;
  appliedTierMinQty?: number | null;
  appliedTierLabel?: string | null;
  bundleId?: string | null;
  bundleNameBn?: string | null;
  bundleNameEn?: string | null;
  bundleComponents?: Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
    productNameBn: string;
    productNameEn: string;
    variantName?: string | null;
  }> | null;
  flashSaleId?: string | null;
  flashSaleTitle?: string | null;
  flashSaleDiscount?: number;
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

export type SummarySectionKey =
  | "sales"
  | "payments"
  | "statuses"
  | "preorder"
  | "courier"
  | "abandoned"
  | "topProducts"
  | "topDistricts"
  | "lowStock"
  | "backup";

export interface SummarySettingsResponse {
  dailySummaryEnabled: boolean;
  dailySummaryIncludeSections: SummarySectionKey[];
  lowStockAlertsEnabled: boolean;
  defaultLowStockThreshold: number;
  lastDailySummaryDate: string | null;
  lastDailySummaryAt: string | null;
  telegramConfigured: boolean;
  cronConfigured: boolean;
}

export interface BackupHealthResponse {
  lastBackupAt: string | null;
  lastBackupStatus: string | null;
  lastBackupSizeBytes: number | null;
  lastBackupSource: string | null;
  ageHours: number | null;
  isStaleOrMissing: boolean;
  heartbeatConfigured: boolean;
}

export interface ReportOverviewResponse {
  range: {
    dateFrom: string;
    dateTo: string;
    dayCount: number;
    prevFrom: string;
    prevTo: string;
  };
  summary: {
    totalOrders: number;
    validOrdersCount: number;
    grossSales: number;
    subtotalSum: number;
    totalDiscount: number;
    totalDeliveryCharge: number;
    avgOrderValue: number;
    cancelledCount: number;
    cancelledAmount: number;
    returnedCount: number;
    returnedAmount: number;
    preOrderCount: number;
    manualOrderCount: number;
    pendingBkashCount: number;
  };
  comparison: {
    prevTotalOrders: number;
    prevValidOrdersCount: number;
    prevGrossSales: number;
    prevAvgOrderValue: number;
    salesChangePct: number | null;
    ordersChangePct: number | null;
    aovChangePct: number | null;
  };
  ordersByStatus: Array<{ status: string; count: number; amount: number }>;
  ordersByPaymentMethod: Array<{
    method: string;
    count: number;
    amount: number;
  }>;
  ordersBySource: Array<{ source: string; count: number; amount: number }>;
}

export interface ReportDailySalesResponse {
  range: { dateFrom: string; dateTo: string };
  series: Array<{
    date: string;
    label: string;
    totalOrders: number;
    validOrders: number;
    sales: number;
    avgOrderValue: number;
    codAmount: number;
    bkashAmount: number;
    cancelledCount: number;
    returnedCount: number;
  }>;
}

export interface ReportProductRow {
  productId: string | null;
  productNameBn: string;
  productNameEn: string;
  paidQuantity: number;
  freeQuantity: number;
  totalUnits: number;
  revenue: number;
  lineItemsCount: number;
}

export interface ReportDistrictRow {
  districtId: number;
  districtName: string;
  ordersCount: number;
  sales: number;
  deliveryChargeTotal: number;
  avgOrderValue: number;
}

export interface ReportCourierResponse {
  range: { dateFrom: string; dateTo: string };
  summary: {
    totalOrders: number;
    bookedCount: number;
    unbookedActiveCount: number;
    deliveredCount: number;
    returnedCount: number;
    attentionCount: number;
    codTotal: number;
  };
  byCourierStatus: Array<{ status: string; count: number }>;
}

export interface ReportCouponsResponse {
  range: { dateFrom: string; dateTo: string };
  coupons: Array<{
    couponCode: string;
    usesCount: number;
    totalDiscount: number;
    grossSales: number;
  }>;
}

export interface ReportAbandonedCartsResponse {
  range: { dateFrom: string; dateTo: string };
  summary: {
    totalCarts: number;
    potentialValue: number;
    recoveredCount: number;
    recoveredValue: number;
    recoveryRatePct: number;
  };
  byStatus: Record<string, { count: number; value: number }>;
}

export interface SearchSuggestionItem {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  effectivePrice: number;
  basePrice: number;
  salePrice?: number | null;
  stock: number;
  availabilityStatus: AvailabilityStatus;
  unitType: UnitType;
  unitValue: number;
  categoryNameBn: string;
  categoryNameEn: string;
  imageUrl: string | null;
}

export interface RecommendationSettings {
  fbtLastComputedAt: string | null;
  fbtLookbackDays: number;
  fbtMaxItems: number;
}

export interface AdminRecommendationPair {
  id: string;
  productId: string;
  relatedProductId: string;
  coOrderCount: number;
  score: number;
  isPinned: boolean;
  isExcluded: boolean;
  sortOrder: number;
  relatedProduct: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
    isActive: boolean;
    effectivePrice: number;
  };
}

export interface AdminRecommendationProductRow {
  id: string;
  nameBn: string;
  nameEn: string;
  slug: string;
  images: Array<{ url: string }>;
  coPurchasesAsSource: AdminRecommendationPair[];
}

export type QaStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface PublicProductQuestion {
  id: string;
  productId: string;
  customerName: string;
  question: string;
  answer: string;
  answeredAt: string | null;
  createdAt: string;
}

export interface AdminProductQuestion {
  id: string;
  productId: string;
  customerName: string;
  phone: string | null;
  question: string;
  answer: string | null;
  answeredAt: string | null;
  status: QaStatus;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  product: {
    id: string;
    nameBn: string;
    nameEn: string;
    slug: string;
  };
}

export interface QaSettings {
  qaAutoApprove: boolean;
  qaTelegramAlert: boolean;
  qaBlockedWords: string | string[];
}

export type LoyaltyTxType =
  | "EARN"
  | "REDEEM"
  | "REFERRAL_BONUS"
  | "REVERSAL"
  | "ADMIN_ADJUST"
  | "EXPIRE";

export type ReferralStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export interface LoyaltySettings {
  loyaltyEarnBdtPerPoint: number;
  loyaltyEarnPointsPerUnit: number;
  loyaltyRedeemPointValueBdt: number;
  loyaltyMaxRedeemPct: number;
  loyaltyMinOrderForRedeem: number;
  loyaltyPointsExpiryDays: number;
  referralDiscountAmount: number;
  referralBonusPoints: number;
  loyaltyAllowWithCoupon: boolean;
}

export interface LoyaltyCheckResponse {
  account: {
    phone: string;
    referralCode: string;
    pointsBalance: number;
    totalEarned: number;
    totalRedeemed: number;
  };
  transactions: Array<{
    id: string;
    type: LoyaltyTxType;
    points: number;
    balanceAfter: number;
    description: string;
    expiresAt: string | null;
    createdAt: string;
  }>;
  referralsSummary: {
    pendingCount: number;
    completedCount: number;
    totalBonusPoints: number;
  };
  settings: LoyaltySettings;
}

export interface ReferralValidationResult {
  valid: boolean;
  referralCode: string;
  discountAmount: number;
  allowWithCoupon: boolean;
}

export interface AdminLoyaltyAccount {
  id: string;
  phone: string;
  referralCode: string;
  pointsBalance: number;
  totalEarned: number;
  totalRedeemed: number;
  referredByPhone: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    transactions: number;
    referralsSent: number;
  };
}

export interface AdminLoyaltyTransaction {
  id: string;
  accountId: string;
  orderId: string | null;
  type: LoyaltyTxType;
  points: number;
  balanceAfter: number;
  description: string;
  expiresAt: string | null;
  reason: string | null;
  createdAt: string;
  account?: {
    phone: string;
    referralCode: string;
  };
}

export interface AdminReferralRecord {
  id: string;
  referrerAccountId: string;
  referredPhone: string;
  referralCode: string;
  firstOrderId: string | null;
  referrerBonusPoints: number;
  refereeDiscountAmount: number;
  status: ReferralStatus;
  completedAt: string | null;
  createdAt: string;
  referrerAccount?: {
    phone: string;
    referralCode: string;
  };
}
