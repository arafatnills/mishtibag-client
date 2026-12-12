import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import {
  createPublicNotifyRequest,
  getCategoryBySlug,
  getFrequentlyBoughtTogether,
  getProductBySlug,
  getProductQuestions,
  getPublicBundleBySlug,
  getPublicBundles,
  getPublicCategories,
  getPublicFlashSales,
  getPublicOffers,
  getPublicProducts,
  getSearchSuggestions,
  type ProductFilterParams,
  submitProductQuestion,
  validateRecentlyViewed,
} from "@/api";

export const usePublicCategories = () => {
  return useQuery({
    queryKey: ["public-categories"],
    queryFn: getPublicCategories,
  });
};

export const useCategoryBySlug = (slug: string) => {
  return useQuery({
    queryKey: ["category", slug],
    queryFn: () => getCategoryBySlug(slug),
    enabled: Boolean(slug),
  });
};

export const usePublicProducts = (params: ProductFilterParams = {}) => {
  return useQuery({
    queryKey: ["public-products", params],
    queryFn: () => getPublicProducts(params),
    placeholderData: keepPreviousData,
  });
};

export const useProductBySlug = (slug: string) => {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProductBySlug(slug),
    enabled: Boolean(slug),
  });
};

export const usePublicOffers = (
  params: { page?: number; limit?: number } = {},
) => {
  return useQuery({
    queryKey: ["public-offers", params],
    queryFn: () => getPublicOffers(params),
    placeholderData: keepPreviousData,
  });
};

export const useCreateNotifyRequest = () => {
  return useMutation({
    mutationFn: createPublicNotifyRequest,
  });
};

export const useSearchSuggestions = (q: string, enabled = true, limit = 8) => {
  const trimmed = q.trim();
  return useQuery({
    queryKey: ["search-suggestions", trimmed, limit],
    queryFn: () => getSearchSuggestions(trimmed, limit),
    enabled: enabled && trimmed.length >= 1,
    staleTime: 30_000,
  });
};

export const useFrequentlyBoughtTogether = (
  params: { productId?: string; productIds?: string[]; limit?: number },
  enabled = true,
) => {
  const hasSource = Boolean(
    params.productId || (params.productIds && params.productIds.length > 0),
  );
  return useQuery({
    queryKey: [
      "fbt",
      params.productId,
      params.productIds?.join(","),
      params.limit,
    ],
    queryFn: () => getFrequentlyBoughtTogether(params),
    enabled: enabled && hasSource,
    staleTime: 60_000,
  });
};

export const useValidateRecentlyViewed = (ids: string[], enabled = true) => {
  return useQuery({
    queryKey: ["recently-viewed", ids.join(",")],
    queryFn: () => validateRecentlyViewed(ids),
    enabled: enabled && ids.length > 0,
    staleTime: 60_000,
  });
};

export const useProductQuestions = (
  productId: string,
  params: { page?: number; limit?: number } = {},
  enabled = true,
) => {
  return useQuery({
    queryKey: ["product-questions", productId, params],
    queryFn: () => getProductQuestions(productId, params),
    enabled: enabled && Boolean(productId),
    placeholderData: keepPreviousData,
  });
};

export const useSubmitProductQuestion = () => {
  return useMutation({
    mutationFn: submitProductQuestion,
  });
};

export const usePublicBundles = (
  params: { page?: number; limit?: number; search?: string } = {},
  enabled = true,
) => {
  return useQuery({
    queryKey: ["public-bundles", params],
    queryFn: () => getPublicBundles(params),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const usePublicBundleBySlug = (slug: string, enabled = true) => {
  return useQuery({
    queryKey: ["public-bundle", slug],
    queryFn: () => getPublicBundleBySlug(slug),
    enabled: enabled && Boolean(slug),
  });
};

export const usePublicFlashSales = (enabled = true) => {
  return useQuery({
    queryKey: ["public-flash-sales"],
    queryFn: getPublicFlashSales,
    enabled,
    staleTime: 30_000,
  });
};
