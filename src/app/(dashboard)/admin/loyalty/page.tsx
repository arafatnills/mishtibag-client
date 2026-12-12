"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Download,
  Save,
  Search,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  adjustAdminLoyaltyPoints,
  downloadAdminLoyaltyCsv,
  getAdminLoyaltyAccounts,
  getAdminLoyaltyReferrals,
  getAdminLoyaltySettings,
  getAdminLoyaltyTransactions,
  updateAdminLoyaltySettings,
} from "@/api/admin.api";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { LoyaltySettings } from "@/types";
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

const DEFAULT_SETTINGS: LoyaltySettings = {
  loyaltyEarnBdtPerPoint: 100,
  loyaltyEarnPointsPerUnit: 1,
  loyaltyRedeemPointValueBdt: 1,
  loyaltyMaxRedeemPct: 20,
  loyaltyMinOrderForRedeem: 500,
  loyaltyPointsExpiryDays: 365,
  referralDiscountAmount: 50,
  referralBonusPoints: 50,
  loyaltyAllowWithCoupon: false,
};

function AdminLoyaltyContent() {
  const { t, lang, pick, formatNumber } = useTranslation();
  const qc = useQueryClient();
  const loyaltyEnabled = useFeatureFlag("loyaltyReferral");
  const { getParam, getNumParam, setParams } = useUrlFilters();

  const tab = getParam("tab", "accounts") as
    | "accounts"
    | "transactions"
    | "referrals"
    | "settings";
  const page = getNumParam("page", 1);
  const search = getParam("search", "");
  const txType = getParam("type", "all");
  const refStatus = getParam("status", "all");

  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebouncedValue(searchInput, 350);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    if (debouncedSearch !== search) {
      setParams({ search: debouncedSearch || null, page: 1 });
    }
  }, [debouncedSearch, search, setParams]);

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustPhone, setAdjustPhone] = useState("");
  const [adjustPoints, setAdjustPoints] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const [settingsForm, setSettingsForm] =
    useState<LoyaltySettings>(DEFAULT_SETTINGS);

  const accountsQuery = useQuery({
    queryKey: ["admin-loyalty-accounts", { page, search }],
    queryFn: () => getAdminLoyaltyAccounts({ page, limit: 20, search }),
    enabled: loyaltyEnabled && tab === "accounts",
  });

  const transactionsQuery = useQuery({
    queryKey: ["admin-loyalty-transactions", { page, search, txType }],
    queryFn: () =>
      getAdminLoyaltyTransactions({
        page,
        limit: 20,
        search,
        type: txType === "all" ? "" : txType,
      }),
    enabled: loyaltyEnabled && tab === "transactions",
  });

  const referralsQuery = useQuery({
    queryKey: ["admin-loyalty-referrals", { page, search, refStatus }],
    queryFn: () =>
      getAdminLoyaltyReferrals({
        page,
        limit: 20,
        search,
        status: refStatus === "all" ? "" : refStatus,
      }),
    enabled: loyaltyEnabled && tab === "referrals",
  });

  const settingsQuery = useQuery({
    queryKey: ["admin-loyalty-settings"],
    queryFn: getAdminLoyaltySettings,
    enabled: loyaltyEnabled,
  });

  useEffect(() => {
    if (settingsQuery.data?.data) {
      setSettingsForm(settingsQuery.data.data);
    }
  }, [settingsQuery.data]);

  const adjustMutation = useMutation({
    mutationFn: adjustAdminLoyaltyPoints,
    onSuccess: () => {
      toast.success(pick("সংরক্ষণ হয়েছে", "Saved"));
      setAdjustOpen(false);
      setAdjustPoints("");
      setAdjustReason("");
      qc.invalidateQueries({ queryKey: ["admin-loyalty-accounts"] });
      qc.invalidateQueries({ queryKey: ["admin-loyalty-transactions"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveSettingsMutation = useMutation({
    mutationFn: updateAdminLoyaltySettings,
    onSuccess: (res) => {
      if (res.data) setSettingsForm(res.data);
      qc.invalidateQueries({ queryKey: ["admin-loyalty-settings"] });
      toast.success(pick("সেটিংস সংরক্ষিত হয়েছে", "Settings saved"));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await downloadAdminLoyaltyCsv();
      toast.success(pick("CSV ডাউনলোড হয়েছে", "CSV exported"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsExporting(false);
    }
  };

  if (!loyaltyEnabled) {
    return (
      <div className="space-y-4">
        <AdminPageHeader
          title={t("admin.loyalty.title")}
          description={t("admin.loyalty.subtitle")}
        />
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {pick(
              "এই ফিচারটি বর্তমানে Super Admin প্যানেল থেকে বন্ধ রাখা হয়েছে।",
              "This feature is currently disabled in Super Admin feature toggles.",
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("admin.loyalty.title")}
        description={t("admin.loyalty.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isExporting}
              onClick={handleExport}
              className="min-h-11"
            >
              <Download className="size-4" />
              {t("admin.loyalty.exportCsv")}
            </Button>
            <Button
              type="button"
              onClick={() => {
                setAdjustPhone("");
                setAdjustPoints("");
                setAdjustReason("");
                setAdjustOpen(true);
              }}
              className="min-h-11"
            >
              <SlidersHorizontal className="size-4" />
              {t("admin.loyalty.adjustBtn")}
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {(
          [
            { id: "accounts", label: t("admin.loyalty.tabAccounts") },
            { id: "transactions", label: t("admin.loyalty.tabTransactions") },
            { id: "referrals", label: t("admin.loyalty.tabReferrals") },
            { id: "settings", label: t("admin.loyalty.tabSettings") },
          ] as const
        ).map((item) => (
          <Button
            key={item.id}
            type="button"
            variant={tab === item.id ? "default" : "outline"}
            onClick={() => setParams({ tab: item.id, page: 1, search: null })}
            className="min-h-10"
          >
            {item.id === "settings" ? (
              <Settings2 className="size-4" />
            ) : (
              <Award className="size-4" />
            )}
            {item.label}
          </Button>
        ))}
      </div>

      {tab !== "settings" && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={pick(
                "ফোন বা রেফারেল কোড দিয়ে খুঁজুন...",
                "Search phone or referral code...",
              )}
              className="h-11 pl-9"
            />
          </div>

          {tab === "transactions" && (
            <Select
              value={txType}
              onValueChange={(val) =>
                setParams({ type: val === "all" ? null : val, page: 1 })
              }
            >
              <SelectTrigger className="h-11 w-[190px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all")}</SelectItem>
                <SelectItem value="EARN">EARN</SelectItem>
                <SelectItem value="REDEEM">REDEEM</SelectItem>
                <SelectItem value="REFERRAL_BONUS">REFERRAL_BONUS</SelectItem>
                <SelectItem value="REVERSAL">REVERSAL</SelectItem>
                <SelectItem value="ADMIN_ADJUST">ADMIN_ADJUST</SelectItem>
                <SelectItem value="EXPIRE">EXPIRE</SelectItem>
              </SelectContent>
            </Select>
          )}

          {tab === "referrals" && (
            <Select
              value={refStatus}
              onValueChange={(val) =>
                setParams({ status: val === "all" ? null : val, page: 1 })
              }
            >
              <SelectTrigger className="h-11 w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all")}</SelectItem>
                <SelectItem value="PENDING">PENDING</SelectItem>
                <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                <SelectItem value="CANCELLED">CANCELLED</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {tab === "accounts" && (
        <Card>
          <CardContent className="p-0">
            {accountsQuery.isLoading ? (
              <div className="p-4">
                <AdminTableSkeleton rows={6} />
              </div>
            ) : (accountsQuery.data?.data ?? []).length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                {t("common.noData")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("loyalty.phoneLabel")}</TableHead>
                      <TableHead>{t("loyalty.referralCodeLabel")}</TableHead>
                      <TableHead>{t("loyalty.pointsBalance")}</TableHead>
                      <TableHead>{t("loyalty.totalEarned")}</TableHead>
                      <TableHead>{t("loyalty.totalRedeemed")}</TableHead>
                      <TableHead className="text-right">
                        {t("common.actions")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(accountsQuery.data?.data ?? []).map((acc) => (
                      <TableRow key={acc.id}>
                        <TableCell className="font-mono font-semibold">
                          {acc.phone}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">
                            {acc.referralCode}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-bold text-primary">
                          {formatNumber(acc.pointsBalance)}
                        </TableCell>
                        <TableCell>{formatNumber(acc.totalEarned)}</TableCell>
                        <TableCell>{formatNumber(acc.totalRedeemed)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="min-h-9"
                            onClick={() => {
                              setAdjustPhone(acc.phone);
                              setAdjustPoints("");
                              setAdjustReason("");
                              setAdjustOpen(true);
                            }}
                          >
                            {t("admin.loyalty.adjustBtn")}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {accountsQuery.data?.meta && (
              <div className="p-4">
                <PaginationNav
                  page={accountsQuery.data.meta.page}
                  totalPages={accountsQuery.data.meta.totalPages}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "transactions" && (
        <Card>
          <CardContent className="p-0">
            {transactionsQuery.isLoading ? (
              <div className="p-4">
                <AdminTableSkeleton rows={6} />
              </div>
            ) : (transactionsQuery.data?.data ?? []).length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                {t("common.noData")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("loyalty.phoneLabel")}</TableHead>
                      <TableHead>{pick("ধরন", "Type")}</TableHead>
                      <TableHead>{t("loyalty.redeemPointsLabel")}</TableHead>
                      <TableHead>{t("loyalty.pointsBalance")}</TableHead>
                      <TableHead>{pick("বিবরণ", "Description")}</TableHead>
                      <TableHead>{pick("তারিখ", "Date")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(transactionsQuery.data?.data ?? []).map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="font-mono text-xs">
                          {tx.account?.phone || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{tx.type}</Badge>
                        </TableCell>
                        <TableCell
                          className={`font-bold ${
                            tx.points >= 0 ? "text-primary" : "text-destructive"
                          }`}
                        >
                          {tx.points >= 0 ? `+${tx.points}` : tx.points}
                        </TableCell>
                        <TableCell>{tx.balanceAfter}</TableCell>
                        <TableCell className="max-w-xs text-xs">
                          <p>{tx.description}</p>
                          {tx.reason && (
                            <p className="text-muted-foreground">{tx.reason}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDhakaDateTime(tx.createdAt, lang)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {transactionsQuery.data?.meta && (
              <div className="p-4">
                <PaginationNav
                  page={transactionsQuery.data.meta.page}
                  totalPages={transactionsQuery.data.meta.totalPages}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "referrals" && (
        <Card>
          <CardContent className="p-0">
            {referralsQuery.isLoading ? (
              <div className="p-4">
                <AdminTableSkeleton rows={6} />
              </div>
            ) : (referralsQuery.data?.data ?? []).length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                {t("common.noData")}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{pick("রেফারার", "Referrer")}</TableHead>
                      <TableHead>
                        {pick("নতুন গ্রাহক", "Referred Phone")}
                      </TableHead>
                      <TableHead>{t("loyalty.referralCodeLabel")}</TableHead>
                      <TableHead>
                        {pick("ডিসকাউন্ট", "Referee Discount")}
                      </TableHead>
                      <TableHead>{pick("বোনাস পয়েন্ট", "Bonus Pts")}</TableHead>
                      <TableHead>{t("common.status")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(referralsQuery.data?.data ?? []).map((ref) => (
                      <TableRow key={ref.id}>
                        <TableCell className="font-mono text-xs">
                          {ref.referrerAccount?.phone || "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {ref.referredPhone}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {ref.referralCode}
                        </TableCell>
                        <TableCell>৳{ref.refereeDiscountAmount}</TableCell>
                        <TableCell>{ref.referrerBonusPoints}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              ref.status === "COMPLETED"
                                ? "success"
                                : ref.status === "CANCELLED"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {ref.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {referralsQuery.data?.meta && (
              <div className="p-4">
                <PaginationNav
                  page={referralsQuery.data.meta.page}
                  totalPages={referralsQuery.data.meta.totalPages}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "settings" && (
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.loyalty.tabSettings")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="set-earn-bdt">
                  {pick("কত টাকা খরচ = ১ ইউনিট (BDT)", "BDT Spent Per Earn Unit")}
                </Label>
                <Input
                  id="set-earn-bdt"
                  type="number"
                  min={1}
                  value={settingsForm.loyaltyEarnBdtPerPoint}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      loyaltyEarnBdtPerPoint: Number(e.target.value) || 1,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-earn-pts">
                  {pick("প্রতি ইউনিটে অর্জিত পয়েন্ট", "Points Earned Per Unit")}
                </Label>
                <Input
                  id="set-earn-pts"
                  type="number"
                  min={0}
                  value={settingsForm.loyaltyEarnPointsPerUnit}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      loyaltyEarnPointsPerUnit: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-redeem-bdt">
                  {pick("১ পয়েন্ট সমান কত টাকা (BDT)", "BDT Value Per Point")}
                </Label>
                <Input
                  id="set-redeem-bdt"
                  type="number"
                  min={1}
                  value={settingsForm.loyaltyRedeemPointValueBdt}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      loyaltyRedeemPointValueBdt: Number(e.target.value) || 1,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-max-pct">
                  {pick("অর্ডারে সর্বোচ্চ রিডিম %", "Max Redeem % of Subtotal")}
                </Label>
                <Input
                  id="set-max-pct"
                  type="number"
                  min={0}
                  max={100}
                  value={settingsForm.loyaltyMaxRedeemPct}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      loyaltyMaxRedeemPct: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-min-order">
                  {pick(
                    "রিডিমের সর্বনিম্ন অর্ডার (৳)",
                    "Min Order Subtotal for Redeem (BDT)",
                  )}
                </Label>
                <Input
                  id="set-min-order"
                  type="number"
                  min={0}
                  value={settingsForm.loyaltyMinOrderForRedeem}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      loyaltyMinOrderForRedeem: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-expiry">
                  {pick(
                    "পয়েন্ট মেয়াদ (দিন, ০ = সীমাহীন)",
                    "Points Expiry Days (0 = never)",
                  )}
                </Label>
                <Input
                  id="set-expiry"
                  type="number"
                  min={0}
                  value={settingsForm.loyaltyPointsExpiryDays}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      loyaltyPointsExpiryDays: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-ref-disc">
                  {pick(
                    "নতুন বন্ধুর রেফারেল ছাড় (৳)",
                    "Friend First-Order Discount (BDT)",
                  )}
                </Label>
                <Input
                  id="set-ref-disc"
                  type="number"
                  min={0}
                  value={settingsForm.referralDiscountAmount}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      referralDiscountAmount: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-ref-bonus">
                  {pick("রেফারার বোনাস পয়েন্ট", "Referrer Bonus Points")}
                </Label>
                <Input
                  id="set-ref-bonus"
                  type="number"
                  min={0}
                  value={settingsForm.referralBonusPoints}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      referralBonusPoints: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-3.5">
              <Label htmlFor="set-allow-coupon" className="cursor-pointer">
                {pick(
                  "কুপনের সাথে লয়্যালটি/রেফারেল ব্যবহারের অনুমতি দিন",
                  "Allow stacking loyalty/referral with coupons",
                )}
              </Label>
              <Switch
                id="set-allow-coupon"
                checked={settingsForm.loyaltyAllowWithCoupon}
                onCheckedChange={(v) =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    loyaltyAllowWithCoupon: v,
                  }))
                }
              />
            </div>

            <Button
              type="button"
              onClick={() => saveSettingsMutation.mutate(settingsForm)}
              disabled={saveSettingsMutation.isPending}
              className="min-h-11"
            >
              <Save className="size-4" />
              {t("admin.loyalty.saveSettings")}
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.loyalty.adjustTitle")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="adj-phone">{t("loyalty.phoneLabel")}</Label>
              <Input
                id="adj-phone"
                value={adjustPhone}
                onChange={(e) => setAdjustPhone(e.target.value)}
                placeholder="017XXXXXXXX"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adj-points">
                {t("admin.loyalty.adjustPointsLabel")}
              </Label>
              <Input
                id="adj-points"
                type="number"
                value={adjustPoints}
                onChange={(e) => setAdjustPoints(e.target.value)}
                placeholder="e.g. 50 or -20"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adj-reason">
                {t("admin.loyalty.adjustReasonLabel")}
              </Label>
              <Textarea
                id="adj-reason"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                rows={3}
                placeholder={pick(
                  "অ্যাডজাস্টমেন্টের কারণ লিখুন (কমপক্ষে ৫ অক্ষর)...",
                  "Enter audit reason (at least 5 characters)...",
                )}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdjustOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              disabled={adjustMutation.isPending}
              onClick={() =>
                adjustMutation.mutate({
                  phone: adjustPhone.trim(),
                  points: Number(adjustPoints),
                  reason: adjustReason.trim(),
                })
              }
            >
              {t("admin.loyalty.adjustBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminLoyaltyPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} />}>
      <AdminLoyaltyContent />
    </Suspense>
  );
}
