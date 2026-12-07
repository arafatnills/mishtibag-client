"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChangePassword, useGetMe, useUpdateProfile } from "@/hooks";
import { toInputString, toNullableString } from "@/lib/formHelpers";
import { useTranslation } from "@/lib/i18n";
import { getErrorMessage } from "@/utils/getErrorMessage";
import {
  type ChangePasswordFormValues,
  changePasswordZodSchema,
} from "@/validation";

export default function AdminAccountPage() {
  const { t } = useTranslation();
  const { data } = useGetMe();
  const user = data?.data;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (user) {
      setName(toInputString(user.name));
      setPhone(toInputString(user.phone));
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
      <AdminPageHeader
        title={t("admin.account.title")}
        description={t("admin.account.subtitle")}
      />

      <Card className="rounded-2xl border-border/80 bg-white shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-bold leading-[1.35]">
            {t("admin.account.profileTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProfile(
                {
                  name: name.trim(),
                  phone: toNullableString(phone) ?? undefined,
                },
                {
                  onSuccess: () => toast.success(t("common.save")),
                  onError: (err) => toast.error(getErrorMessage(err)),
                },
              );
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label>{t("admin.login.email")}</Label>
              <Input value={user?.email || ""} disabled />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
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
              className="w-full sm:w-auto"
            >
              {t("admin.account.saveProfile")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/80 bg-white shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-bold leading-[1.35]">
            {t("admin.account.passwordTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Current Password</Label>
              <Input type="password" {...register("currentPassword")} />
              {errors.currentPassword && (
                <p className="text-xs text-primary">
                  {errors.currentPassword.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <Input type="password" {...register("newPassword")} />
              {errors.newPassword && (
                <p className="text-xs text-primary">
                  {errors.newPassword.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Confirm Password</Label>
              <Input type="password" {...register("confirmPassword")} />
              {errors.confirmPassword && (
                <p className="text-xs text-primary">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>
            <Button
              type="submit"
              variant="secondary"
              disabled={isSavingPass}
              className="w-full sm:w-auto"
            >
              {t("admin.account.updatePassword")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
