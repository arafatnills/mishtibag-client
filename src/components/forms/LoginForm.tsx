"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import Logo from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useLogin } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { type LoginFormValues, loginUserZodSchema } from "@/validation";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [needs2fa, setNeeds2fa] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const { mutate: login, isPending } = useLogin();
  const router = useRouter();
  const { t } = useTranslation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginUserZodSchema),
  });

  const onSubmit = (data: LoginFormValues) => {
    login(
      {
        email: data.email.trim().toLowerCase(),
        password: data.password,
        ...(totpCode.trim() ? { totpCode: totpCode.trim() } : {}),
      } as Parameters<typeof login>[0],
      {
        onSuccess: (res) => {
          const payload = res?.data as
            | { requires2fa?: boolean; user?: { role?: string } }
            | undefined;
          if (payload?.requires2fa) {
            setNeeds2fa(true);
            return;
          }
          toast.success(t("admin.login.success"));
          router.replace("/admin");
        },
        onError: (err) => {
          toast.error(t("admin.login.failed"), {
            description: getErrorMessage(err),
          });
        },
      },
    );
  };

  return (
    <Card className="w-full max-w-md rounded-card border-border bg-white">
      <CardContent className="space-y-6 p-6 sm:p-8">
        <div className="flex justify-end">
          <LanguageToggle />
        </div>
        <div className="flex flex-col items-center space-y-2.5 text-center">
          <Logo size={68} showWordmark={false} href="/" />
          <h1 className="text-subtitle text-foreground">
            {t("admin.login.title")}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {t("admin.login.subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t("admin.login.email")}</Label>
            <Input
              id="email"
              type="email"
              placeholder="admin@mishtibag.com"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t("admin.login.password")}</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                aria-invalid={Boolean(errors.password)}
                className="pr-11"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Toggle password"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-sm text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          {needs2fa && (
            <div className="space-y-2 rounded-xl border border-primary/30 bg-brand-green-tint p-3">
              <Label htmlFor="totp-code">
                2FA Verification Code (6 digits)
              </Label>
              <Input
                id="totp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                autoFocus
              />
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={isPending}
            className="w-full"
          >
            {isPending ? (
              <Spinner className="size-4" />
            ) : (
              <Lock className="size-4" />
            )}
            {t("admin.login.submit")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
