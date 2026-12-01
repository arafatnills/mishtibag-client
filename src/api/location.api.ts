import apiClient from "@/lib/apiClient";
import type {
  ApiResponse,
  DeliveryCalculation,
  DeliveryZone,
  District,
  Thana,
} from "@/types";

export function getDistricts(search?: string) {
  return apiClient<ApiResponse<District[]>>("/locations/districts", {
    query: search ? { search } : undefined,
  });
}

export function getThanasByDistrict(districtId: number) {
  return apiClient<ApiResponse<Thana[]>>(
    `/locations/districts/${districtId}/thanas`,
  );
}

export function getDeliveryZones() {
  return apiClient<ApiResponse<DeliveryZone[]>>("/delivery/zones");
}

export function calculateDeliveryCharge(districtId: number, subtotal: number) {
  return apiClient<ApiResponse<DeliveryCalculation>>("/delivery/calculate", {
    query: { districtId, subtotal },
  });
}
