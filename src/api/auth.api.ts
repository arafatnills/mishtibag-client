import apiClient from "@/lib/apiClient";
import type { ApiResponse, LoginPayload, LoginResponse, User } from "@/types";

export function adminLogin(payload: LoginPayload) {
  return apiClient<ApiResponse<LoginResponse>>("/auth/login", {
    method: "POST",
    body: payload,
  });
}

export function adminLogout() {
  return apiClient<ApiResponse<null>>("/auth/logout", {
    method: "POST",
  });
}

export function getMe() {
  return apiClient<ApiResponse<User>>("/auth/me");
}

export function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}) {
  return apiClient<ApiResponse<null>>("/auth/change-password", {
    method: "PATCH",
    body: payload,
  });
}

export function updateProfile(payload: { name?: string; phone?: string }) {
  return apiClient<ApiResponse<User>>("/auth/profile", {
    method: "PATCH",
    body: payload,
  });
}
