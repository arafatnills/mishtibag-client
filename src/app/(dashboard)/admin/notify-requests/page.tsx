"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellRing,
  Check,
  Download,
  ExternalLink,
  MessageCircle,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import {
  deleteAdminNotifyRequest,
  downloadNotifyRequestsCsv,
  getAdminNotifyRequests,
  getAdminNotifySummary,
  notifyProductSubscribers,
  updateAdminNotifyRequestStatus,
} from "@/api/admin.api";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { NotifySettingsCard } from "@/components/admin/NotifySettingsCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PaginationNav } from "@/components/ui/pagination-nav";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type {
  NotifyChannel,
  NotifyProductSubscribersResult,
  NotifyRequestStatus,
} from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

function formatShortDate(iso?: string | null) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("bn-BD", {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

function AdminNotifyRequestsContent() {
  const { t, pick, formatNumber } = useTranslation();
  const qc = useQueryClient();
  const notifyEnabled = useFeatureFlag("notifyMe");
  const { getParam, getNumParam, setParams } = useUrlFilters();

  const activeTab = getParam("tab", "summary");
  const page = getNumParam("page", 1, 1, 1000);
  const productIdFilter = getParam("productId", "");
  const statusFilter = getParam("status", "ALL") as NotifyRequestStatus | "ALL";
  const channelFilter = getParam("channel", "ALL") as NotifyChannel | "ALL";
  const searchFilter = getParam("search", "");
  const dateFrom = getParam("dateFrom", "");
  const dateTo = getParam("dateTo", "");

  const [searchInput, setSearchInput] = useState(searchFilter);
  const [linksModalResult, setLinksModalResult] =
    useState<NotifyProductSubscribersResult | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ["admin-notify-summary", page, searchFilter],
    queryFn: () =>
      getAdminNotifySummary({
        page,
        limit: 20,
        status: "PENDING",
        search: searchFilter || undefined,
      }),
    enabled: notifyEnabled && activeTab === "summary",
  });

  const requestsQuery = useQuery({
    queryKey: [
      "admin-notify-requests",
      page,
      productIdFilter,
      statusFilter,
      channelFilter,
      searchFilter,
      dateFrom,
      dateTo,
    ],
    queryFn: () =>
      getAdminNotifyRequests({
        page,
        limit: 20,
        productId: productIdFilter || undefined,
        status: statusFilter,
        channel: channelFilter,
        search: searchFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    enabled: notifyEnabled && activeTab === "requests",
  });

  const notifyMutation = useMutation({
    mutationFn: (productId: string) =>
      notifyProductSubscribers(productId, { sendWhatsapp: true }),
    onSuccess: (res) => {
      const payload = res.data;
      toast.success(
        t("admin.notify.notifySuccess", {
          count: formatNumber(payload?.notifiedCount ?? 0),
        }),
      );
      qc.invalidateQueries({ queryKey: ["admin-notify-summary"] });
      qc.invalidateQueries({ queryKey: ["admin-notify-requests"] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      if (payload && payload.links.length > 0) {
        setLinksModalResult(payload);
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: NotifyRequestStatus }) =>
      updateAdminNotifyRequestStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-notify-summary"] });
      qc.invalidateQueries({ queryKey: ["admin-notify-requests"] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      toast.success(pick("স্ট্যাটাস আপডেট হয়েছে", "Status updated"));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAdminNotifyRequest,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-notify-summary"] });
      qc.invalidateQueries({ queryKey: ["admin-notify-requests"] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      toast.success(pick("অনুরোধ মুছে ফেলা হয়েছে", "Request deleted"));
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!notifyEnabled) {
    return (
      <div className="space-y-5">
        <AdminPageHeader
          title={t("admin.notify.title")}
          description={t("admin.notify.subtitle")}
        />
        <div className="rounded-card border border-border bg-white p-6 text-sm text-muted-foreground">
          {t("admin.notify.noSummary")}
        </div>
      </div>
    );
  }

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      await downloadNotifyRequestsCsv({
        productId: productIdFilter || undefined,
        status: statusFilter,
        channel: channelFilter,
        search: searchFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExportingCsv(false);
    }
  };

  const summaryItems = summaryQuery.data?.data ?? [];
  const summaryMeta = summaryQuery.data?.meta;
  const requestItems = requestsQuery.data?.data ?? [];
  const requestMeta = requestsQuery.data?.meta;

  const statusBadge = (status: NotifyRequestStatus) => {
    if (status === "NOTIFIED") {
      return (
        <Badge className="bg-brand-mint text-primary">
          {t("admin.notify.status.NOTIFIED")}
        </Badge>
      );
    }
    if (status === "CANCELLED") {
      return (
        <Badge variant="outline" className="text-muted-foreground">
          {t("admin.notify.status.CANCELLED")}
        </Badge>
      );
    }
    return (
      <Badge className="border border-[#F2A516]/40 bg-[#FEF6E6] text-[#9A6506]">
        {t("admin.notify.status.PENDING")}
      </Badge>
    );
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.notify.title")}
        description={t("admin.notify.subtitle")}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCsv}
            disabled={exportingCsv}
            className="min-h-11 gap-2"
          >
            <Download className="size-4" strokeWidth={1.75} />
            {t("admin.notify.exportCsv")}
          </Button>
        }
      />

      <Tabs
        value={activeTab}
        onValueChange={(nextTab) =>
          setParams(
            { tab: nextTab, page: 1 },
            { defaults: { tab: "summary", page: 1 } },
          )
        }
      >
        <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
          <TabsTrigger value="summary" className="min-h-10">
            {t("admin.notify.tabSummary")}
          </TabsTrigger>
          <TabsTrigger value="requests" className="min-h-10">
            {t("admin.notify.tabRequests")}
          </TabsTrigger>
          <TabsTrigger value="settings" className="min-h-10">
            {t("admin.notify.tabSettings")}
          </TabsTrigger>
        </TabsList>

        <div className="mt-4">
          {activeTab !== "settings" && (
            <div className="mb-4 flex flex-col gap-3 rounded-card border border-border bg-white p-3.5 sm:flex-row sm:flex-wrap sm:items-center">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setParams(
                    { search: searchInput.trim(), page: 1 },
                    { defaults: { page: 1 } },
                  );
                }}
                className="flex flex-1 gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder={t("admin.notify.searchPlaceholder")}
                    className="min-h-11 pl-9"
                  />
                </div>
                <Button type="submit" variant="outline" className="min-h-11">
                  {t("common.search")}
                </Button>
              </form>

              {activeTab === "requests" && (
                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <Select
                    value={statusFilter}
                    onValueChange={(v) =>
                      setParams(
                        { status: v, page: 1 },
                        { defaults: { status: "ALL", page: 1 } },
                      )
                    }
                  >
                    <SelectTrigger className="min-h-11 sm:w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">
                        {t("admin.notify.allStatuses")}
                      </SelectItem>
                      <SelectItem value="PENDING">
                        {t("admin.notify.status.PENDING")}
                      </SelectItem>
                      <SelectItem value="NOTIFIED">
                        {t("admin.notify.status.NOTIFIED")}
                      </SelectItem>
                      <SelectItem value="CANCELLED">
                        {t("admin.notify.status.CANCELLED")}
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={channelFilter}
                    onValueChange={(v) =>
                      setParams(
                        { channel: v, page: 1 },
                        { defaults: { channel: "ALL", page: 1 } },
                      )
                    }
                  >
                    <SelectTrigger className="min-h-11 sm:w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">
                        {t("admin.notify.allChannels")}
                      </SelectItem>
                      <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                      <SelectItem value="CALL">
                        {t("notifyMe.channel.CALL")}
                      </SelectItem>
                      <SelectItem value="SMS">SMS</SelectItem>
                    </SelectContent>
                  </Select>

                  {productIdFilter && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setParams(
                          { productId: "", page: 1 },
                          { defaults: { page: 1 } },
                        )
                      }
                      className="min-h-11 gap-1"
                    >
                      <X className="size-4" />
                      {t("common.clearAll")}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 1: DEMAND SUMMARY BY PRODUCT */}
          <TabsContent value="summary" className="space-y-4">
            {summaryQuery.isLoading ? (
              <AdminTableSkeleton rows={5} />
            ) : summaryItems.length === 0 ? (
              <div className="rounded-card border border-border bg-white p-8 text-center text-sm text-muted-foreground">
                {t("admin.notify.noSummary")}
              </div>
            ) : (
              <>
                <div className="hidden overflow-hidden rounded-card border border-border bg-white md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("admin.reports.productName")}</TableHead>
                        <TableHead>{t("common.status")}</TableHead>
                        <TableHead>{t("admin.notify.pendingCount")}</TableHead>
                        <TableHead>{t("admin.notify.notifiedCount")}</TableHead>
                        <TableHead>{t("admin.notify.lastRequest")}</TableHead>
                        <TableHead className="text-right">
                          {t("common.actions")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {summaryItems.map((item) => (
                        <TableRow key={item.productId}>
                          <TableCell className="font-semibold">
                            <Link
                              href={`/products/${item.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 hover:text-primary hover:underline"
                            >
                              {pick(item.nameBn, item.nameEn)}
                              <ExternalLink className="size-3.5 text-muted-foreground" />
                            </Link>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {t(
                                `availability.${item.effectiveAvailabilityStatus}`,
                              )}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className="bg-brand-honey-tint font-bold text-[#9A6506]">
                              {formatNumber(item.pendingCount)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {formatNumber(item.notifiedCount)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {formatShortDate(item.lastRequestAt)}
                          </TableCell>
                          <TableCell className="space-x-2 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setParams({
                                  tab: "requests",
                                  productId: item.productId,
                                  page: 1,
                                })
                              }
                            >
                              {t("admin.notify.tabRequests")}
                            </Button>
                            <Button
                              size="sm"
                              disabled={
                                item.pendingCount === 0 ||
                                notifyMutation.isPending
                              }
                              onClick={() =>
                                notifyMutation.mutate(item.productId)
                              }
                              className="gap-1.5"
                            >
                              <Send className="size-3.5" strokeWidth={1.75} />
                              {t("admin.notify.notifyAll", {
                                count: formatNumber(item.pendingCount),
                              })}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Cards */}
                <div className="space-y-3 md:hidden">
                  {summaryItems.map((item) => (
                    <div
                      key={item.productId}
                      className="space-y-3 rounded-card border border-border bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <p className="font-semibold text-foreground">
                            {pick(item.nameBn, item.nameEn)}
                          </p>
                          <Badge variant="outline">
                            {t(
                              `availability.${item.effectiveAvailabilityStatus}`,
                            )}
                          </Badge>
                        </div>
                        <Badge className="bg-brand-honey-tint font-bold text-[#9A6506]">
                          {formatNumber(item.pendingCount)}{" "}
                          {t("admin.notify.pendingCount")}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t("admin.notify.lastRequest")}:{" "}
                        {formatShortDate(item.lastRequestAt)}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          className="min-h-11"
                          onClick={() =>
                            setParams({
                              tab: "requests",
                              productId: item.productId,
                              page: 1,
                            })
                          }
                        >
                          {t("admin.notify.tabRequests")}
                        </Button>
                        <Button
                          className="min-h-11 gap-1.5"
                          disabled={
                            item.pendingCount === 0 || notifyMutation.isPending
                          }
                          onClick={() => notifyMutation.mutate(item.productId)}
                        >
                          <Send className="size-4" strokeWidth={1.75} />
                          {t("admin.notify.notifyAll", {
                            count: formatNumber(item.pendingCount),
                          })}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <PaginationNav
                  page={summaryMeta?.page ?? page}
                  totalPages={summaryMeta?.totalPages ?? 0}
                />
              </>
            )}
          </TabsContent>

          {/* TAB 2: ALL REQUESTS */}
          <TabsContent value="requests" className="space-y-4">
            {requestsQuery.isLoading ? (
              <AdminTableSkeleton rows={6} />
            ) : requestItems.length === 0 ? (
              <div className="rounded-card border border-border bg-white p-8 text-center text-sm text-muted-foreground">
                {t("admin.notify.noRequests")}
              </div>
            ) : (
              <>
                <div className="hidden overflow-hidden rounded-card border border-border bg-white md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("admin.reports.productName")}</TableHead>
                        <TableHead>Phone / Customer</TableHead>
                        <TableHead>Channel</TableHead>
                        <TableHead>{t("common.status")}</TableHead>
                        <TableHead>{t("admin.notify.lastRequest")}</TableHead>
                        <TableHead className="text-right">
                          {t("common.actions")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {requestItems.map((reqRow) => (
                        <TableRow key={reqRow.id}>
                          <TableCell>
                            <p className="font-medium text-foreground">
                              {pick(
                                reqRow.product.nameBn,
                                reqRow.product.nameEn,
                              )}
                            </p>
                            {reqRow.variant && (
                              <span className="text-xs text-muted-foreground">
                                {pick(
                                  reqRow.variant.nameBn,
                                  reqRow.variant.nameEn,
                                )}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <p className="font-mono text-sm font-semibold">
                              {reqRow.phone}
                            </p>
                            {reqRow.name && (
                              <p className="text-xs text-muted-foreground">
                                {reqRow.name}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{reqRow.channel}</Badge>
                          </TableCell>
                          <TableCell>{statusBadge(reqRow.status)}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {formatShortDate(reqRow.createdAt)}
                          </TableCell>
                          <TableCell className="space-x-1.5 text-right">
                            {reqRow.whatsappClickToChat && (
                              <Button
                                size="icon-sm"
                                variant="outline"
                                asChild
                                title={t("admin.notify.waLink")}
                                aria-label={t("admin.notify.waLink")}
                              >
                                <a
                                  href={reqRow.whatsappClickToChat}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <MessageCircle />
                                </a>
                              </Button>
                            )}
                            {reqRow.status === "PENDING" && (
                              <>
                                <Button
                                  size="icon-sm"
                                  variant="outline"
                                  onClick={() =>
                                    updateStatusMutation.mutate({
                                      id: reqRow.id,
                                      status: "NOTIFIED",
                                    })
                                  }
                                  title={t("admin.notify.markNotified")}
                                  aria-label={t("admin.notify.markNotified")}
                                >
                                  <Check />
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="outline"
                                  onClick={() =>
                                    updateStatusMutation.mutate({
                                      id: reqRow.id,
                                      status: "CANCELLED",
                                    })
                                  }
                                  title={t("admin.notify.cancelRequest")}
                                  aria-label={t("admin.notify.cancelRequest")}
                                >
                                  <X />
                                </Button>
                              </>
                            )}
                            <Button
                              size="icon-sm"
                              variant="destructive"
                              onClick={() => deleteMutation.mutate(reqRow.id)}
                              title={t("admin.notify.deleteRequest")}
                              aria-label={t("admin.notify.deleteRequest")}
                            >
                              <Trash2 />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Cards */}
                <div className="space-y-3 md:hidden">
                  {requestItems.map((reqRow) => (
                    <div
                      key={reqRow.id}
                      className="space-y-2.5 rounded-card border border-border bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-base font-bold text-foreground">
                            {reqRow.phone}
                          </p>
                          {reqRow.name && (
                            <p className="text-xs text-muted-foreground">
                              {reqRow.name}
                            </p>
                          )}
                        </div>
                        {statusBadge(reqRow.status)}
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        {pick(reqRow.product.nameBn, reqRow.product.nameEn)}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{reqRow.channel}</span>
                        <span>{formatShortDate(reqRow.createdAt)}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {reqRow.whatsappClickToChat && (
                          <Button
                            size="sm"
                            variant="outline"
                            asChild
                            className="min-h-11 flex-1 gap-1.5"
                          >
                            <a
                              href={reqRow.whatsappClickToChat}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <MessageCircle className="size-4" />
                              {t("admin.notify.waLink")}
                            </a>
                          </Button>
                        )}
                        {reqRow.status === "PENDING" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-11"
                            onClick={() =>
                              updateStatusMutation.mutate({
                                id: reqRow.id,
                                status: "NOTIFIED",
                              })
                            }
                          >
                            <Check className="size-4" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="destructive"
                          className="min-h-11"
                          onClick={() => deleteMutation.mutate(reqRow.id)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <PaginationNav
                  page={requestMeta?.page ?? page}
                  totalPages={requestMeta?.totalPages ?? 0}
                />
              </>
            )}
          </TabsContent>

          {/* TAB 3: SETTINGS & TEMPLATES */}
          <TabsContent value="settings">
            <NotifySettingsCard />
          </TabsContent>
        </div>
      </Tabs>

      {/* Notify All Ready Click-to-Chat Links Modal */}
      <Dialog
        open={Boolean(linksModalResult)}
        onOpenChange={(open) => {
          if (!open) setLinksModalResult(null);
        }}
      >
        <DialogContent className="bg-white sm:max-w-lg">
          <DialogHeader className="border-b border-border pb-3 pr-8">
            <DialogTitle className="flex items-center gap-2">
              <BellRing className="size-4 text-primary" strokeWidth={1.75} />
              {t("admin.notify.linksDialogTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("admin.notify.linksDialogDesc")}
            </DialogDescription>
          </DialogHeader>

          {linksModalResult && (
            <div className="space-y-3">
              {linksModalResult.whatsappConfigured && (
                <p className="rounded-lg border border-border bg-brand-green-tint px-3 py-2 text-xs text-foreground">
                  WhatsApp Cloud API: Sent {linksModalResult.whatsappSent},
                  Failed {linksModalResult.whatsappFailed}
                </p>
              )}
              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {linksModalResult.links.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {entry.phone}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {entry.name || entry.channel} ({entry.language})
                      </p>
                    </div>
                    <Button size="sm" asChild className="min-h-10 gap-1.5">
                      <a
                        href={entry.whatsappClickToChat}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="size-4" strokeWidth={1.75} />
                        {t("admin.notify.waLink")}
                      </a>
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminNotifyRequestsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={6} />}>
      <AdminNotifyRequestsContent />
    </Suspense>
  );
}
