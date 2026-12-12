"use client";

import { useMutation } from "@tanstack/react-query";
import { Award, Check, Copy, Share2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { checkLoyaltyPoints } from "@/api/order.api";
import PageHero from "@/components/shared/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBDT } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { LoyaltyCheckResponse } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

function formatDhakaDateTime(iso: string, lang: string) {
  try {
    return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "bn-BD", {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

const LAST_ORDER_STORAGE_KEY = "mishtibag_loyalty_last_order";

const TX_TYPE_LABELS: Record<
  LoyaltyCheckResponse["transactions"][number]["type"],
  {
    bn: string;
    en: string;
    badge: "success" | "secondary" | "destructive" | "outline";
  }
> = {
  EARN: { bn: "অর্জিত", en: "Earned", badge: "success" },
  REDEEM: { bn: "ব্যবহৃত", en: "Redeemed", badge: "secondary" },
  REFERRAL_BONUS: { bn: "রেফারেল বোনাস", en: "Referral Bonus", badge: "success" },
  REVERSAL: { bn: "রিভার্সাল", en: "Reversal", badge: "destructive" },
  ADMIN_ADJUST: { bn: "অ্যাডজাস্টমেন্ট", en: "Adjustment", badge: "outline" },
  EXPIRE: { bn: "মেয়াদোত্তীর্ণ", en: "Expired", badge: "destructive" },
};

export default function LoyaltyPage() {
  const { t, lang, pick, formatNumber } = useTranslation();
  const loyaltyEnabled = useFeatureFlag("loyaltyReferral");

  const [phone, setPhone] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [result, setResult] = useState<LoyaltyCheckResponse | null>(null);
  const [copiedType, setCopiedType] = useState<"code" | "link" | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LAST_ORDER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        phone?: string;
        orderNumber?: string;
      };
      if (parsed.phone) setPhone(parsed.phone);
      if (parsed.orderNumber) setOrderNumber(parsed.orderNumber);
    } catch {
      // ignore storage failure
    }
  }, []);

  const checkMutation = useMutation({
    mutationFn: checkLoyaltyPoints,
    onSuccess: (res) => {
      setResult(res.data);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !orderNumber.trim()) return;
    checkMutation.mutate({
      phone: phone.trim(),
      orderNumber: orderNumber.trim().toUpperCase(),
    });
  };

  const referralShareLink =
    typeof window !== "undefined" && result?.account.referralCode
      ? `${window.location.origin}/?ref=${encodeURIComponent(result.account.referralCode)}`
      : "";

  const handleCopy = async (text: string, type: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      toast.success(t("loyalty.copied"));
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      toast.error(t("common.error"));
    }
  };

  if (!loyaltyEnabled) {
    return (
      <div className="container-page max-w-2xl py-16 text-center space-y-4">
        <Award className="mx-auto size-12 text-muted-foreground" />
        <h1 className="text-xl font-bold">{t("loyalty.pageTitle")}</h1>
        <p className="text-sm text-muted-foreground">
          {pick(
            "এই সুবিধাটি বর্তমানে বন্ধ রয়েছে।",
            "Loyalty & referral rewards are currently disabled.",
          )}
        </p>
        <Button asChild>
          <Link href="/shop">{t("nav.shop")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <PageHero
        title={t("loyalty.pageTitle")}
        eyebrow="Loyalty & Referrals"
        description={t("loyalty.pageSubtitle")}
        icon={<Award className="size-6 text-primary" strokeWidth={1.75} />}
        crumbs={[
          { label: t("nav.home"), href: "/" },
          { label: t("loyalty.navLink") },
        ]}
      />

      <div className="container-page max-w-4xl space-y-6 pb-16">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">
              {t("loyalty.checkButton")}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {t("loyalty.verifyHint")}
            </p>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCheck}
              className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="space-y-1.5 sm:col-span-5">
                <Label htmlFor="loyalty-phone">{t("loyalty.phoneLabel")}</Label>
                <Input
                  id="loyalty-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="h-11"
                  required
                />
              </div>
              <div className="space-y-1.5 sm:col-span-5">
                <Label htmlFor="loyalty-order">
                  {t("loyalty.orderNumberLabel")}
                </Label>
                <Input
                  id="loyalty-order"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                  placeholder="MB-2026-000001"
                  className="h-11 font-mono"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  className="h-11 w-full"
                  disabled={checkMutation.isPending}
                >
                  {checkMutation.isPending ? "..." : t("loyalty.checkButton")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {result && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Card className="border-primary/30 bg-brand-green-tint">
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("loyalty.pointsBalance")}
                  </p>
                  <p className="mt-1 text-3xl font-extrabold text-primary">
                    {formatNumber(result.account.pointsBalance)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ≈{" "}
                    {formatBDT(
                      result.account.pointsBalance *
                        result.settings.loyaltyRedeemPointValueBdt,
                    )}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("loyalty.totalEarned")}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground">
                    {formatNumber(result.account.totalEarned)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("loyalty.totalRedeemed")}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground">
                    {formatNumber(result.account.totalRedeemed)}
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-primary/25 bg-brand-mint/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Share2 className="size-4 text-primary" />
                  {t("loyalty.shareLinkLabel")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-2.5">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {t("loyalty.referralCodeLabel")}
                      </p>
                      <p className="font-mono text-lg font-extrabold text-primary">
                        {result.account.referralCode}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-10"
                      onClick={() =>
                        handleCopy(result.account.referralCode, "code")
                      }
                    >
                      {copiedType === "code" ? (
                        <Check className="size-4 text-primary" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                      {t("loyalty.copyCode")}
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">
                        {t("loyalty.referralsSummary")}
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {pick(
                          `সফল: ${formatNumber(result.referralsSummary.completedCount)} · অপেক্ষমাণ: ${formatNumber(result.referralsSummary.pendingCount)} · বোনাস: ${formatNumber(result.referralsSummary.totalBonusPoints)} প.`,
                          `Completed: ${result.referralsSummary.completedCount} · Pending: ${result.referralsSummary.pendingCount} · Bonus: ${result.referralsSummary.totalBonusPoints} pts`,
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {referralShareLink && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      readOnly
                      value={referralShareLink}
                      className="h-11 bg-white font-mono text-xs"
                    />
                    <Button
                      type="button"
                      className="h-11 shrink-0"
                      onClick={() => handleCopy(referralShareLink, "link")}
                    >
                      {copiedType === "link" ? (
                        <Check className="size-4" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                      {t("loyalty.copyLink")}
                    </Button>
                  </div>
                )}

                <div className="rounded-xl border border-border bg-white p-3.5 text-xs text-muted-foreground space-y-1">
                  <p className="flex items-center gap-1.5 font-semibold text-foreground">
                    <Sparkles className="size-3.5 text-primary" />
                    {t("loyalty.howItWorks")}
                  </p>
                  <p>
                    •{" "}
                    {t("loyalty.earnRule", {
                      bdt: result.settings.loyaltyEarnBdtPerPoint,
                      pts: result.settings.loyaltyEarnPointsPerUnit,
                    })}
                  </p>
                  <p>
                    •{" "}
                    {t("loyalty.redeemRule", {
                      bdt: result.settings.loyaltyRedeemPointValueBdt,
                      min: result.settings.loyaltyMinOrderForRedeem,
                      pct: result.settings.loyaltyMaxRedeemPct,
                    })}
                  </p>
                  <p>
                    •{" "}
                    {t("loyalty.referralRule", {
                      disc: result.settings.referralDiscountAmount,
                      bonus: result.settings.referralBonusPoints,
                    })}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {t("loyalty.historyTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {result.transactions.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    {t("loyalty.noTransactions")}
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {result.transactions.map((tx) => {
                      const info = TX_TYPE_LABELS[tx.type];
                      return (
                        <div
                          key={tx.id}
                          className="flex items-start justify-between gap-3 py-3 text-sm"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={info.badge}>
                                {pick(info.bn, info.en)}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {formatDhakaDateTime(tx.createdAt, lang)}
                              </span>
                            </div>
                            <p className="text-foreground">{tx.description}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p
                              className={`font-bold ${
                                tx.points >= 0
                                  ? "text-primary"
                                  : "text-destructive"
                              }`}
                            >
                              {tx.points >= 0 ? `+${tx.points}` : tx.points}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {pick("ব্যালেন্স:", "Bal:")} {tx.balanceAfter}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
