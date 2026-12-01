import { useMutation, useQuery } from "@tanstack/react-query";
import {
  getPublicBanners,
  getPublicTestimonials,
  getSiteSettings,
  sendContactMessage,
} from "@/api";

export const useSiteSettings = () => {
  return useQuery({
    queryKey: ["site-settings"],
    queryFn: getSiteSettings,
    staleTime: 5 * 60 * 1000,
  });
};

export const usePublicBanners = () => {
  return useQuery({
    queryKey: ["public-banners"],
    queryFn: getPublicBanners,
    staleTime: 5 * 60 * 1000,
  });
};

export const usePublicTestimonials = () => {
  return useQuery({
    queryKey: ["public-testimonials"],
    queryFn: getPublicTestimonials,
    staleTime: 5 * 60 * 1000,
  });
};

export const useSendContactMessage = () => {
  return useMutation({
    mutationFn: sendContactMessage,
  });
};
