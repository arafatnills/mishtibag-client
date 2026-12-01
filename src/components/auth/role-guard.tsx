"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useGetMe } from "@/hooks";
import type { UserRole } from "@/types";
import AccessDenied from "./access.denied";
import AuthLoading from "./auth.loading";

interface RoleGuardProps {
  children: React.ReactNode;
  roles: UserRole[];
}

export function RoleGuard({ children, roles }: RoleGuardProps) {
  const router = useRouter();
  const { data, isPending, isError } = useGetMe();
  const user = data?.data;

  const isAuthorized = !!user && roles.includes(user.role as UserRole);

  useEffect(() => {
    if (isPending) return;
    if (isError || !user) {
      router.replace("/admin/login");
    }
  }, [isPending, isError, user, router]);

  if (isPending) {
    return <AuthLoading label="অ্যাকাউন্ট যাচাই হচ্ছে..." />;
  }
  if (isError || !user) {
    return <AuthLoading label="লগইন পৃষ্ঠায় নেওয়া হচ্ছে..." />;
  }

  if (isAuthorized) {
    return <>{children}</>;
  }

  return <AccessDenied />;
}
