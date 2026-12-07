import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { placeOrder, trackOrder, validateCoupon } from "@/api";

export const usePlaceOrder = () => {
  return useMutation({
    mutationFn: placeOrder,
  });
};

export const useValidateCoupon = () => {
  return useMutation({
    mutationFn: validateCoupon,
  });
};

export const useTrackOrder = (
  params: {
    orderNumber?: string;
    phone?: string;
    page?: number;
    limit?: number;
  },
  enabled = false,
) => {
  return useQuery({
    queryKey: ["track-order", params],
    queryFn: () => trackOrder(params),
    enabled: enabled && Boolean(params.orderNumber || params.phone),
    placeholderData: keepPreviousData,
    retry: false,
  });
};
