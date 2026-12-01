"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useGetMe } from "@/hooks";
import AuthLoading from "./auth.loading";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data, isPending, isError } = useGetMe();
  const user = data?.data;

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

  return <>{children}</>;
}
