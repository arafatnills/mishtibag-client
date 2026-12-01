"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChangePassword, useGetMe, useUpdateProfile } from "@/hooks";
import { getErrorMessage } from "@/utils/getErrorMessage";
import {
  type ChangePasswordFormValues,
  changePasswordZodSchema,
} from "@/validation";

export default function AdminAccountPage() {
  const { data } = useGetMe();
  const user = data?.data;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || "");
    }
  }, [user]);

  const { mutate: saveProfile, isPending: isSavingProfile } =
    useUpdateProfile();
  const { mutate: savePassword, isPending: isSavingPass } = useChangePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordZodSchema),
  });

  const onPasswordSubmit = (values: ChangePasswordFormValues) => {
    savePassword(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          toast.success("পাসওয়ার্ড পরিবর্তন সফল হয়েছে");
          reset();
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-subtitle text-foreground">অ্যাকাউন্ট ও পাসওয়ার্ড</h1>

      <Card className="border-border rounded-2xl bg-white shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-bold">অ্যাডমিন প্রোফাইল</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProfile(
                { name, phone: phone || undefined },
                {
                  onSuccess: () => toast.success("প্রোফাইল আপডেট হয়েছে"),
                  onError: (err) => toast.error(getErrorMessage(err)),
                },
              );
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label>ইমেইল</Label>
              <Input value={user?.email || ""} disabled />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>নাম</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>মোবাইল নম্বর</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                />
              </div>
            </div>
            <Button
              type="submit"
              disabled={isSavingProfile}
              className="rounded-xl bg-primary hover:bg-brand-red-dark text-white"
            >
              প্রোফাইল সংরক্ষণ
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border rounded-2xl bg-white shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-bold">পাসওয়ার্ড পরিবর্তন</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-4">
            <div className="space-y-1">
              <Label>বর্তমান পাসওয়ার্ড</Label>
              <Input type="password" {...register("currentPassword")} />
              {errors.currentPassword && (
                <p className="text-xs text-primary">
                  {errors.currentPassword.message}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label>নতুন পাসওয়ার্ড</Label>
              <Input type="password" {...register("newPassword")} />
              {errors.newPassword && (
                <p className="text-xs text-primary">
                  {errors.newPassword.message}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label>নতুন পাসওয়ার্ড নিশ্চিত করুন</Label>
              <Input type="password" {...register("confirmPassword")} />
              {errors.confirmPassword && (
                <p className="text-xs text-primary">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>
            <Button
              type="submit"
              disabled={isSavingPass}
              className="rounded-xl bg-[#2D620B] hover:bg-[#234818] text-white"
            >
              পাসওয়ার্ড আপডেট করুন
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
