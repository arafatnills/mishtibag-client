"use client";

import { Check, Copy, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  enableSuperAdmin2FA,
  setupSuperAdmin2FA,
  superAdminLogin,
} from "@/api/superAdmin.api";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useTranslation } from "@/lib/i18n";
import {
  type SuperAdminSessionState,
  setSuperAdminSession,
} from "@/lib/superAdminAuth";
import { getErrorMessage } from "@/utils/getErrorMessage";

type AuthStep =
  | "credentials"
  | "totp_verify"
  | "enroll_setup"
  | "recovery_once";

export function SuperAdminLoginCard({
  onAuthenticated,
}: {
  onAuthenticated: () => void;
}) {
  const { pick } = useTranslation();
  const [step, setStep] = useState<AuthStep>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [enrollData, setEnrollData] = useState<{
    secret: string;
    otpAuthUri: string;
  } | null>(null);
  const [enrollCode, setEnrollCode] = useState("");
  const [recoveryCodesOnce, setRecoveryCodesOnce] = useState<string[]>([]);
  const [pendingActiveSession, setPendingActiveSession] =
    useState<SuperAdminSessionState | null>(null);
  const [copiedUri, setCopiedUri] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    try {
      const res = await superAdminLogin({
        email: email.trim().toLowerCase(),
        password,
        ...(step === "totp_verify" && !useRecovery && totpCode.trim()
          ? { totpCode: totpCode.trim() }
          : {}),
        ...(step === "totp_verify" && useRecovery && recoveryCode.trim()
          ? { recoveryCode: recoveryCode.trim() }
          : {}),
      });
      const d = res.data;
      if ("requires2faEnrollment" in d && d.requires2faEnrollment) {
        const setupRes = await setupSuperAdmin2FA();
        setEnrollData(setupRes.data);
        setStep("enroll_setup");
        return;
      }
      if ("requires2fa" in d && d.requires2fa) {
        setStep("totp_verify");
        return;
      }
      toast.success(pick("লগইন সফল হয়েছে", "Signed in successfully"));
      onAuthenticated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsPending(false);
    }
  };

  const handleConfirmEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    try {
      const res = await enableSuperAdmin2FA(enrollCode.trim());
      setRecoveryCodesOnce(res.data?.recoveryCodes || []);
      if (res.data?.accessToken) {
        setPendingActiveSession({
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        });
      }
      setStep("recovery_once");
      toast.success(
        pick("2FA সক্রিয় হয়েছে", "Two-factor authentication enabled"),
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-brand-green-tint px-4 py-8">
      <Card className="w-full max-w-md rounded-card border-border bg-white">
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-brand-mint text-primary">
              <ShieldCheck className="size-5" strokeWidth={1.75} />
            </span>
            <LanguageToggle />
          </div>
          <CardTitle className="text-lg font-bold text-foreground">
            {step === "enroll_setup"
              ? pick("প্রথমবার ২FA সেটআপ বাধ্যতামূলক", "Mandatory 2FA Setup")
              : step === "recovery_once"
                ? pick("রিকভারি কোড সংরক্ষণ করুন", "Save Your Recovery Codes")
                : pick("ওনার কন্ট্রোল সাইন-ইন", "Owner Control Sign In")}
          </CardTitle>
        </CardHeader>

        <CardContent>
          {(step === "credentials" || step === "totp_verify") && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="sa-email">
                  {pick("ইমেইল", "Email Address")}
                </Label>
                <Input
                  id="sa-email"
                  type="email"
                  autoComplete="username"
                  required
                  disabled={step === "totp_verify"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sa-password">
                  {pick("পাসওয়ার্ড", "Password")}
                </Label>
                <Input
                  id="sa-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  disabled={step === "totp_verify"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {step === "totp_verify" && (
                <div className="space-y-3 rounded-xl border border-primary/25 bg-brand-green-tint p-3.5">
                  {!useRecovery ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="sa-totp">
                        {pick("৬-অঙ্কের TOTP কোড", "6-Digit Authenticator Code")}
                      </Label>
                      <Input
                        id="sa-totp"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="000000"
                        required
                        autoFocus
                        value={totpCode}
                        onChange={(e) => setTotpCode(e.target.value)}
                        className="font-mono text-base tracking-normal"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label htmlFor="sa-recovery">
                        {pick(
                          "একবার ব্যবহারযোগ্য রিকভারি কোড",
                          "Single-Use Recovery Code",
                        )}
                      </Label>
                      <Input
                        id="sa-recovery"
                        placeholder="XXXXX-XXXXX"
                        required
                        autoFocus
                        value={recoveryCode}
                        onChange={(e) => setRecoveryCode(e.target.value)}
                        className="font-mono uppercase"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setUseRecovery((v) => !v);
                      setTotpCode("");
                      setRecoveryCode("");
                    }}
                    className="text-xs font-semibold text-primary underline underline-offset-2"
                  >
                    {useRecovery
                      ? pick(
                          "অথেনটিকেটর কোড ব্যবহার করুন",
                          "Use 6-digit TOTP code instead",
                        )
                      : pick(
                          "রিকভারি কোড ব্যবহার করুন",
                          "Use a single-use recovery code",
                        )}
                  </button>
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
                  <Lock className="size-4" strokeWidth={1.75} />
                )}
                {step === "totp_verify"
                  ? pick("যাচাই করে প্রবেশ করুন", "Verify & Enter Console")
                  : pick("পরবর্তী ধাপ", "Continue")}
              </Button>
            </form>
          )}

          {step === "enroll_setup" && enrollData && (
            <form onSubmit={handleConfirmEnrollment} className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {pick(
                  "প্রবেশের আগে Google Authenticator বা Authy অ্যাপে নিচের সিক্রেট কী যোগ করুন এবং ৬-অঙ্কের কোড দিন।",
                  "Add this secret key to your authenticator app before accessing the console, then confirm with a 6-digit code.",
                )}
              </p>

              <div className="space-y-2 rounded-xl border border-border bg-brand-green-tint/50 p-3 text-xs">
                <p className="font-semibold text-foreground">
                  {pick("সিক্রেট কী (Base32)", "Secret Key (Base32)")}
                </p>
                <p
                  data-testid="enroll-secret"
                  className="font-mono text-sm font-bold break-all text-primary"
                >
                  {enrollData.secret}
                </p>
                <p className="pt-1 font-semibold text-foreground">
                  otpauth URI
                </p>
                <p
                  data-testid="enroll-uri"
                  className="font-mono text-[11px] break-all text-muted-foreground"
                >
                  {enrollData.otpAuthUri}
                </p>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={async () => {
                    await navigator.clipboard?.writeText(enrollData.secret);
                    setCopiedUri(true);
                    window.setTimeout(() => setCopiedUri(false), 1500);
                  }}
                  className="mt-1 gap-1.5"
                >
                  {copiedUri ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  {pick("সিক্রেট কপি করুন", "Copy Secret")}
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enroll-code">
                  {pick("৬-অঙ্কের কনফার্মেশন কোড", "6-Digit Confirmation Code")}
                </Label>
                <Input
                  id="enroll-code"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  required
                  value={enrollCode}
                  onChange={(e) => setEnrollCode(e.target.value)}
                  className="font-mono"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isPending}
                className="w-full"
              >
                {isPending ? (
                  <Spinner className="size-4" />
                ) : (
                  <KeyRound className="size-4" />
                )}
                {pick("2FA সক্রিয় করুন", "Verify & Enable 2FA")}
              </Button>
            </form>
          )}

          {step === "recovery_once" && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-destructive">
                {pick(
                  "এই রিকভারি কোডগুলো শুধুমাত্র একবারই দেখানো হচ্ছে। নিরাপদ স্থানে সংরক্ষণ করুন — প্রতিটি কোড একবার ব্যবহার করা যাবে।",
                  "These single-use recovery codes are shown ONLY ONCE. Store them offline safely before continuing.",
                )}
              </p>

              <div
                data-testid="recovery-codes-box"
                className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-muted/40 p-3 font-mono text-xs font-bold text-foreground"
              >
                {recoveryCodesOnce.map((c) => (
                  <div
                    key={c}
                    className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-center"
                  >
                    {c}
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 gap-1.5"
                  onClick={() => {
                    void navigator.clipboard?.writeText(
                      recoveryCodesOnce.join("\n"),
                    );
                    toast.success(pick("কোড কপি হয়েছে", "Codes copied"));
                  }}
                >
                  <Copy className="size-4" />
                  {pick("সব কপি করুন", "Copy All")}
                </Button>
                <Button
                  type="button"
                  className="flex-1"
                  onClick={() => {
                    if (pendingActiveSession) {
                      setSuperAdminSession(pendingActiveSession);
                    }
                    onAuthenticated();
                  }}
                >
                  {pick("সংরক্ষণ করেছি, প্রবেশ করুন", "I Saved Them — Continue")}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
