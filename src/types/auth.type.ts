import type { LucideIcon } from "lucide-react";

export type UserRole = "ADMIN" | "CUSTOMER" | "SUPER_ADMIN";
export type UserStatus = "ACTIVE" | "BLOCKED";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  status?: UserStatus;
  imageUrl?: string;
  needPasswordChange?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  totpCode?: string;
}

export interface LoginResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: User;
  requires2fa?: boolean;
}

export interface SubRouteItem {
  title: string;
  url: string;
}

export interface MainRouteItem {
  title: string;
  url?: string;
  icon?: LucideIcon;
  isActive?: boolean;
  items?: SubRouteItem[];
}

export type RouteConfig = MainRouteItem[];
