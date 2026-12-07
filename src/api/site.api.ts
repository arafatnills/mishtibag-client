import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  Banner,
  ContactMessage,
  PublicBannersResponse,
  SiteSetting,
  Testimonial,
} from "@/types";

export function getSiteSettings() {
  return apiClient<ApiResponse<SiteSetting>>("/settings");
}

export function getPublicBanners() {
  return apiClient<ApiResponse<PublicBannersResponse | Banner[]>>("/banners");
}

export function getPublicTestimonials() {
  return apiClient<ApiResponse<Testimonial[]>>("/testimonials");
}

export function sendContactMessage(payload: {
  name: string;
  phone: string;
  email?: string;
  subject?: string;
  message: string;
}) {
  return apiClient<ApiResponse<ContactMessage>>("/contacts", {
    method: "POST",
    body: payload,
  });
}
