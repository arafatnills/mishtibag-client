import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  Category,
  NotifyChannel,
  Offer,
  Product,
  PublicBundle,
  PublicFlashSaleRow,
  PublicProductQuestion,
  SearchSuggestionItem,
} from "@/types";

export interface ProductFilterParams {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  hasOffer?: boolean;
  featured?: boolean;
  availability?:
    | "all"
    | "available"
    | "preorder"
    | "comingsoon"
    | "outofseason";
  sort?: "newest" | "price_asc" | "price_desc" | "popular";
  page?: number;
  limit?: number;
}

export function getPublicCategories() {
  return apiClient<ApiResponse<Category[]>>("/categories");
}

export function getCategoryBySlug(slug: string) {
  return apiClient<ApiResponse<Category>>(`/categories/${slug}`);
}

export function getPublicProducts(params: ProductFilterParams = {}) {
  const query: Record<string, string | number | boolean> = {};
  if (params.search) query.search = params.search;
  if (params.category) query.category = params.category;
  if (params.minPrice !== undefined) query.minPrice = params.minPrice;
  if (params.maxPrice !== undefined) query.maxPrice = params.maxPrice;
  if (params.inStock) query.inStock = "true";
  if (params.hasOffer) query.hasOffer = "true";
  if (params.featured) query.featured = "true";
  if (params.availability && params.availability !== "all") {
    query.availability = params.availability;
  }
  if (params.sort) query.sort = params.sort;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  return apiClient<ApiResponse<Product[]>>("/products", { query });
}

export function getProductBySlug(slug: string) {
  return apiClient<
    ApiResponse<{ product: Product; relatedProducts: Product[] }>
  >(`/products/${slug}`);
}

export function getPublicOffers(
  params: { page?: number; limit?: number } = {},
) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<Offer[]>>("/offers", { query });
}

export function createPublicNotifyRequest(payload: {
  productId: string;
  variantId?: string | null;
  phone: string;
  name?: string;
  channel: NotifyChannel;
  language: "bn" | "en";
}) {
  return apiClient<
    ApiResponse<{
      alreadySubscribed: boolean;
      request: { id: string; status: string };
    }>
  >("/notify-requests", {
    method: "POST",
    body: payload,
  });
}

export function getSearchSuggestions(q: string, limit = 8) {
  return apiClient<ApiResponse<SearchSuggestionItem[]>>(
    "/recommendations/search-suggest",
    { query: { q, limit } },
  );
}

export function getFrequentlyBoughtTogether(params: {
  productId?: string;
  productIds?: string[];
  limit?: number;
}) {
  const query: Record<string, string | number> = {};
  if (params.productId) query.productId = params.productId;
  if (params.productIds && params.productIds.length > 0) {
    query.productIds = params.productIds.join(",");
  }
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<Product[]>>("/recommendations/fbt", { query });
}

export function validateRecentlyViewed(ids: string[]) {
  return apiClient<ApiResponse<Product[]>>("/recommendations/validate-recent", {
    method: "POST",
    body: { ids },
  });
}

export function getProductQuestions(
  productId: string,
  params: { page?: number; limit?: number } = {},
) {
  const query: Record<string, number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return apiClient<ApiResponse<PublicProductQuestion[]>>(
    `/product-qa/product/${productId}`,
    { query },
  );
}

export function submitProductQuestion(payload: {
  productId: string;
  customerName: string;
  phone?: string;
  question: string;
  website?: string;
}) {
  return apiClient<
    ApiResponse<{
      id: string;
      productId: string;
      customerName: string;
      question: string;
      status: string;
      createdAt: string;
    }>
  >("/product-qa", {
    method: "POST",
    body: payload,
  });
}

export function validateBulkCartPricing(
  items: Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
  }>,
) {
  return apiClient<
    ApiResponse<{
      items: Array<{
        productId: string;
        variantId: string | null;
        quantity: number;
        baseUnitPrice: number;
        unitPrice: number;
        appliedTierMinQty: number | null;
        appliedTierLabel: string | null;
        nextTier: {
          minQty: number;
          unitPrice: number;
          qtyNeeded: number;
          labelBn: string | null;
          labelEn: string | null;
        } | null;
        lineTotal: number;
        savings: number;
      }>;
      subtotal: number;
      totalBaseSubtotal: number;
      totalBulkSavings: number;
    }>
  >("/bulk-pricing/validate-cart", {
    method: "POST",
    body: { items },
  });
}

export function getPublicBundles(
  params: { page?: number; limit?: number; search?: string } = {},
) {
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  if (params.search) query.search = params.search;
  return apiClient<ApiResponse<{ items: PublicBundle[]; serverTime: string }>>(
    "/bundles",
    { query },
  );
}

export function getPublicBundleBySlug(slug: string) {
  return apiClient<ApiResponse<{ bundle: PublicBundle; serverTime: string }>>(
    `/bundles/${encodeURIComponent(slug)}`,
  );
}

export function getPublicFlashSales() {
  return apiClient<
    ApiResponse<{ items: PublicFlashSaleRow[]; serverTime: string }>
  >("/flash-sales");
}
