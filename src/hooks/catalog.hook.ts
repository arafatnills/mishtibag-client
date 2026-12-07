import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getCategoryBySlug,
  getProductBySlug,
  getPublicCategories,
  getPublicOffers,
  getPublicProducts,
  type ProductFilterParams,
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
