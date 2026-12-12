"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ExternalLink,
  HelpCircle,
  MessageSquareReply,
  Save,
  Search,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  answerAdminQuestion,
  deleteAdminQuestion,
  getAdminProductQuestions,
  getAdminQaSettings,
  updateAdminQaSettings,
  updateAdminQuestion,
} from "@/api/admin.api";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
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
import { Textarea } from "@/components/ui/textarea";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type { AdminProductQuestion, QaStatus } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

function formatDhakaDateTime(iso: string) {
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

function statusBadgeVariant(status: QaStatus) {
  if (status === "APPROVED") return "default" as const;
  if (status === "REJECTED") return "destructive" as const;
  return "secondary" as const;
}

function AdminProductQaContent() {
  const { t, pick, formatNumber } = useTranslation();
  const qc = useQueryClient();
  const enabled = useFeatureFlag("productQa");
  const { getParam, getNumParam, setParams } = useUrlFilters();

  const page = getNumParam("page", 1, 1, 1000);
  const statusFilter = (getParam("status", "ALL") as "ALL" | QaStatus) || "ALL";
  const answeredFilter =
    (getParam("answered", "all") as "all" | "yes" | "no") || "all";
  const searchFilter = getParam("search", "");
  const [searchInput, setSearchInput] = useState(searchFilter);

  const [answerTarget, setAnswerTarget] = useState<AdminProductQuestion | null>(
    null,
  );
  const [answerText, setAnswerText] = useState("");
  const [approveOnAnswer, setApproveOnAnswer] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminProductQuestion | null>(
    null,
  );

  const [qaAutoApprove, setQaAutoApprove] = useState(false);
  const [qaTelegramAlert, setQaTelegramAlert] = useState(true);
  const [blockedWordsInput, setBlockedWordsInput] = useState("");
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const qaQuery = useQuery({
    queryKey: [
      "admin-product-qa",
      page,
      statusFilter,
      answeredFilter,
      searchFilter,
    ],
    queryFn: () =>
      getAdminProductQuestions({
        page,
        limit: 15,
        status: statusFilter,
        answered: answeredFilter,
        search: searchFilter || undefined,
      }),
    enabled,
  });

  const settingsQuery = useQuery({
    queryKey: ["admin-product-qa-settings"],
    queryFn: getAdminQaSettings,
    enabled,
  });

  useEffect(() => {
    const s = settingsQuery.data?.data;
    if (s && !settingsLoaded) {
      setQaAutoApprove(s.qaAutoApprove);
      setQaTelegramAlert(s.qaTelegramAlert);
      const blockedText = Array.isArray(s.qaBlockedWords)
        ? s.qaBlockedWords.join(", ")
        : typeof s.qaBlockedWords === "string"
          ? s.qaBlockedWords
          : "";
      setBlockedWordsInput(blockedText);
      setSettingsLoaded(true);
    }
  }, [settingsQuery.data, settingsLoaded]);

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["admin-product-qa"] });
    qc.invalidateQueries({ queryKey: ["admin-qa-unanswered-count"] });
    qc.invalidateQueries({ queryKey: ["product-questions"] });
  };

  const answerMut = useMutation({
    mutationFn: ({
      id,
      answer,
      approve,
    }: {
      id: string;
      answer: string;
      approve: boolean;
    }) => answerAdminQuestion(id, { answer, approve }),
    onSuccess: () => {
      toast.success(t("admin.qa.answerSaved"));
      setAnswerTarget(null);
      setAnswerText("");
      invalidateAll();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateStatusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: QaStatus }) =>
      updateAdminQuestion(id, { status }),
    onSuccess: () => {
      toast.success(t("admin.qa.updated"));
      invalidateAll();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteAdminQuestion(id),
    onSuccess: () => {
      toast.success(t("admin.qa.deleted"));
      setDeleteTarget(null);
      invalidateAll();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveSettingsMut = useMutation({
    mutationFn: () =>
      updateAdminQaSettings({
        qaAutoApprove,
        qaTelegramAlert,
        qaBlockedWords: blockedWordsInput
          .split(/[,\n]+/)
          .map((w) => w.trim().toLowerCase())
          .filter(Boolean)
          .join(", "),
      }),
    onSuccess: () => {
      toast.success(t("admin.qa.settingsSaved"));
      qc.invalidateQueries({ queryKey: ["admin-product-qa-settings"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!enabled) {
    return (
      <div className="space-y-4">
        <AdminPageHeader
          title={t("admin.qa.title")}
          description={t("admin.qa.subtitle")}
        />
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            {t("common.featureDisabled")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const items = qaQuery.data?.data?.items ?? [];
  const unansweredCount = qaQuery.data?.data?.unansweredCount ?? 0;
  const totalPages = qaQuery.data?.meta?.totalPages ?? 1;

  const openAnswerDialog = (row: AdminProductQuestion) => {
    setAnswerTarget(row);
    setAnswerText(row.answer ?? "");
    setApproveOnAnswer(true);
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("admin.qa.title")}
        description={t("admin.qa.subtitle")}
        actions={
          unansweredCount > 0 ? (
            <Badge className="bg-amber-500 text-white">
              <HelpCircle className="mr-1.5 size-3.5" />
              {t("admin.qa.unansweredBadge", {
                count: formatNumber(unansweredCount),
              })}
            </Badge>
          ) : null
        }
      />

      {/* Settings Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings2 className="size-4 text-primary" />
            <span>{t("admin.qa.settingsTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
              <Label
                htmlFor="qa-auto-approve"
                className="cursor-pointer text-sm leading-snug"
              >
                {t("admin.qa.autoApproveLabel")}
              </Label>
              <Switch
                id="qa-auto-approve"
                checked={qaAutoApprove}
                onCheckedChange={setQaAutoApprove}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
              <Label
                htmlFor="qa-telegram-alert"
                className="cursor-pointer text-sm leading-snug"
              >
                {t("admin.qa.telegramAlertLabel")}
              </Label>
              <Switch
                id="qa-telegram-alert"
                checked={qaTelegramAlert}
                onCheckedChange={setQaTelegramAlert}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="qa-blocked-words">
                {t("admin.qa.blockedWordsLabel")}
              </Label>
              <Input
                id="qa-blocked-words"
                value={blockedWordsInput}
                onChange={(e) => setBlockedWordsInput(e.target.value)}
                placeholder={t("admin.qa.blockedWordsPlaceholder")}
                className="min-h-11 sm:min-h-10"
              />
            </div>
            <Button
              type="button"
              onClick={() => saveSettingsMut.mutate()}
              disabled={saveSettingsMut.isPending}
              className="min-h-11 shrink-0 gap-2 sm:min-h-10"
            >
              <Save className="size-4" />
              <span>{t("admin.qa.saveSettings")}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setParams({ search: searchInput.trim() || null, page: 1 });
              }}
              className="flex flex-1 gap-2"
            >
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t("admin.qa.searchPlaceholder")}
                className="min-h-11 sm:min-h-10"
              />
              <Button
                type="submit"
                variant="outline"
                className="min-h-11 shrink-0 px-3 sm:min-h-10"
              >
                <Search className="size-4" />
              </Button>
            </form>

            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Select
                value={statusFilter}
                onValueChange={(val) =>
                  setParams({ status: val === "ALL" ? null : val, page: 1 })
                }
              >
                <SelectTrigger className="min-h-11 w-full sm:min-h-10 sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">
                    {t("admin.qa.allStatuses")}
                  </SelectItem>
                  <SelectItem value="PENDING">
                    {t("admin.qa.status.PENDING")}
                  </SelectItem>
                  <SelectItem value="APPROVED">
                    {t("admin.qa.status.APPROVED")}
                  </SelectItem>
                  <SelectItem value="REJECTED">
                    {t("admin.qa.status.REJECTED")}
                  </SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={answeredFilter}
                onValueChange={(val) =>
                  setParams({ answered: val === "all" ? null : val, page: 1 })
                }
              >
                <SelectTrigger className="min-h-11 w-full sm:min-h-10 sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("admin.qa.answeredFilter.all")}
                  </SelectItem>
                  <SelectItem value="no">
                    {t("admin.qa.answeredFilter.no")}
                  </SelectItem>
                  <SelectItem value="yes">
                    {t("admin.qa.answeredFilter.yes")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Questions List */}
      {qaQuery.isLoading ? (
        <AdminTableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {t("admin.qa.noItems")}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((row) => (
            <Card key={row.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/products/view?slug=${encodeURIComponent(row.product.slug)}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                      >
                        <span>
                          {pick(row.product.nameBn, row.product.nameEn)}
                        </span>
                        <ExternalLink className="size-3.5" />
                      </Link>
                      <Badge variant={statusBadgeVariant(row.status)}>
                        {t(`admin.qa.status.${row.status}`)}
                      </Badge>
                      {!row.answer && (
                        <Badge
                          variant="outline"
                          className="border-amber-500 text-amber-700"
                        >
                          {t("admin.qa.unansweredTag")}
                        </Badge>
                      )}
                      {!row.isActive && (
                        <Badge variant="outline">
                          {t("admin.qa.inactiveTag")}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {row.customerName}
                      {row.phone ? ` (${row.phone})` : ""} •{" "}
                      {formatDhakaDateTime(row.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openAnswerDialog(row)}
                      className="min-h-11 gap-1.5 sm:min-h-9"
                    >
                      <MessageSquareReply className="size-4" />
                      <span>{t("admin.qa.answerAction")}</span>
                    </Button>
                    {row.status !== "APPROVED" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={updateStatusMut.isPending}
                        onClick={() =>
                          updateStatusMut.mutate({
                            id: row.id,
                            status: "APPROVED",
                          })
                        }
                        className="min-h-11 gap-1 sm:min-h-9"
                      >
                        <Check className="size-4" />
                        <span>{t("admin.qa.approveAction")}</span>
                      </Button>
                    )}
                    {row.status !== "REJECTED" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={updateStatusMut.isPending}
                        onClick={() =>
                          updateStatusMut.mutate({
                            id: row.id,
                            status: "REJECTED",
                          })
                        }
                        className="min-h-11 gap-1 sm:min-h-9"
                      >
                        <X className="size-4" />
                        <span>{t("admin.qa.rejectAction")}</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(row)}
                      aria-label={t("admin.qa.deleteAction")}
                      className="min-h-11 text-destructive hover:bg-brand-red-tint hover:text-destructive sm:min-h-9"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="rounded-lg bg-muted/40 p-3 text-sm font-medium text-foreground">
                  {row.question}
                </div>

                {row.answer && (
                  <div className="rounded-lg border border-primary/20 bg-brand-mint/40 p-3 text-sm text-foreground">
                    <span className="mr-1.5 font-bold text-primary">
                      {t("productQa.aPrefix")}:
                    </span>
                    {row.answer}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 && <PaginationNav page={page} totalPages={totalPages} />}

      {/* Answer Dialog */}
      <Dialog
        open={Boolean(answerTarget)}
        onOpenChange={(open) => !open && setAnswerTarget(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("admin.qa.answerDialogTitle")}</DialogTitle>
          </DialogHeader>
          {answerTarget && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!answerText.trim()) return;
                answerMut.mutate({
                  id: answerTarget.id,
                  answer: answerText.trim(),
                  approve: approveOnAnswer,
                });
              }}
              className="space-y-4"
            >
              <div className="rounded-lg bg-muted/50 p-3 text-sm">
                <p className="font-semibold">{answerTarget.question}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {answerTarget.customerName}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-qa-answer">
                  {t("admin.qa.answerLabel")}
                </Label>
                <Textarea
                  id="admin-qa-answer"
                  required
                  minLength={2}
                  maxLength={1000}
                  rows={4}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder={t("admin.qa.answerPlaceholder")}
                />
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="admin-qa-approve"
                  checked={approveOnAnswer}
                  onCheckedChange={(checked) =>
                    setApproveOnAnswer(checked === true)
                  }
                />
                <Label htmlFor="admin-qa-approve" className="cursor-pointer">
                  {t("admin.qa.approveWithAnswer")}
                </Label>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAnswerTarget(null)}
                  className="min-h-11 sm:min-h-10"
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={answerMut.isPending}
                  className="min-h-11 sm:min-h-10"
                >
                  {t("admin.qa.saveAnswer")}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.qa.deleteAction")}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.question}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t("admin.qa.deleteAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function AdminProductQaPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={5} />}>
      <AdminProductQaContent />
    </Suspense>
  );
}
