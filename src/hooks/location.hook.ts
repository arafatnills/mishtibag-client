import { useQuery } from "@tanstack/react-query";
import {
  calculateDeliveryCharge,
  getDeliveryZones,
  getDistricts,
  getThanasByDistrict,
} from "@/api";

export const useDistricts = (search?: string) => {
  return useQuery({
    queryKey: ["districts", search],
    queryFn: () => getDistricts(search),
    staleTime: 10 * 60 * 1000,
  });
};

export const useThanas = (districtId: number | null | undefined) => {
  return useQuery({
    queryKey: ["thanas", districtId],
    queryFn: () => getThanasByDistrict(districtId ?? 0),
    enabled: Boolean(districtId && districtId > 0),
    staleTime: 10 * 60 * 1000,
  });
};

export const useDeliveryZones = () => {
  return useQuery({
    queryKey: ["delivery-zones"],
    queryFn: getDeliveryZones,
  });
};

export const useDeliveryCalculation = (
  districtId: number | null | undefined,
  subtotal: number,
) => {
  return useQuery({
    queryKey: ["delivery-calc", districtId, subtotal],
    queryFn: () => calculateDeliveryCharge(districtId ?? 0, subtotal),
    enabled: Boolean(districtId && districtId > 0),
  });
};
