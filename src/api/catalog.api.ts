import apiClient from "@/lib/apiClient";
import type { ApiResponse, Category, Offer, Product } from "@/types";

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
