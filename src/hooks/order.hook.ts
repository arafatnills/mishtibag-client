import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import {
  placeOrder,
  trackOrder,
  trackOrderCourierSteps,
  validateCoupon,
} from "@/api";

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

export const useTrackOrderCourierSteps = (
  params: { orderNumber?: string; phone?: string },
  enabled = false,
) => {
  return useQuery({
    queryKey: ["track-order-courier-steps", params.orderNumber, params.phone],
    queryFn: () =>
      trackOrderCourierSteps({
        orderNumber: params.orderNumber as string,
        phone: params.phone,
      }),
    enabled: enabled && Boolean(params.orderNumber),
    staleTime: 60_000,
    retry: false,
  });
};
