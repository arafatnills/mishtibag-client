"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Check, MessageSquare, Plus, Search, Star, Trash2 } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createTestimonial,
  deleteContactMessage,
  deleteTestimonial,
  getAdminContactMessages,
  getAdminTestimonials,
  markContactMessageRead,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useDebouncedValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import { getErrorMessage } from "@/utils/getErrorMessage";

const TAB_OPTS = ["messages", "testimonials"] as const;
const READ_OPTS = ["", "true", "false"] as const;

function AdminEngagementContent() {
  const qc = useQueryClient();
  const { t, pick } = useTranslation();
  const { getParam, getEnumParam, getNumParam, setParams } = useUrlFilters();

  const tab = getEnumParam<"messages" | "testimonials">(
    "tab",
    TAB_OPTS,
    "messages",
  );
  const urlSearch = getParam("search", "");
  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 400);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      setParams({ search: debouncedSearch });
    }
  }, [debouncedSearch, urlSearch, setParams]);

  const isRead = getEnumParam<"true" | "false" | "">("isRead", READ_OPTS, "");
  const page = getNumParam("page", 1, 1, 1000);
  const testimonialPage = getNumParam("testimonialPage", 1, 1, 1000);

  const [testOpen, setTestOpen] = useState(false);
  const [name, setName] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [location, setLocation] = useState("");
  const [locationEn, setLocationEn] = useState("");
  const [content, setContent] = useState("");
  const [contentEn, setContentEn] = useState("");
  const [rating, setRating] = useState("5");

  const { data: testRes } = useQuery({
    queryKey: [
      "admin-testimonials",
      {
        page: testimonialPage,
        limit: PAGINATION_LIMITS.ADMIN_TESTIMONIALS,
        search: urlSearch,
      },
    ],
    queryFn: () =>
      getAdminTestimonials({
        page: testimonialPage,
        limit: PAGINATION_LIMITS.ADMIN_TESTIMONIALS,
        search: urlSearch.trim() || undefined,
      }),
    placeholderData: keepPreviousData,
  });
  const { data: msgRes } = useQuery({
    queryKey: [
      "admin-contacts",
      {
        page,
        limit: PAGINATION_LIMITS.ADMIN_MESSAGES,
        search: urlSearch,
        isRead,
      },
    ],
    queryFn: () =>
      getAdminContactMessages({
        page,
        limit: PAGINATION_LIMITS.ADMIN_MESSAGES,
        search: urlSearch.trim() || undefined,
        isRead,
      }),
    placeholderData: keepPreviousData,
  });

  const testimonials = testRes?.data || [];
  const testMeta = testRes?.meta;
  const messages = msgRes?.data || [];
  const msgMeta = msgRes?.meta;

  useEffect(() => {
    if (msgMeta && msgMeta.totalPages >= 1 && page > msgMeta.totalPages) {
      setParams({ page: msgMeta.totalPages }, { resetPage: false });
    }
  }, [msgMeta, page, setParams]);

  useEffect(() => {
    if (
      testMeta &&
      testMeta.totalPages >= 1 &&
      testimonialPage > testMeta.totalPages
    ) {
      setParams({ testimonialPage: testMeta.totalPages }, { resetPage: false });
    }
  }, [testMeta, testimonialPage, setParams]);

  const { mutate: addTestimonial } = useMutation({
    mutationFn: () =>
      createTestimonial({
        name,
        nameEn: nameEn.trim() || undefined,
        location: location || undefined,
        locationEn: locationEn.trim() || undefined,
        content,
        contentEn: contentEn.trim() || undefined,
        rating: Number(rating) || 5,
      }),
    onSuccess: () => {
      toast.success(t("common.create"));
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
      setTestOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeTestimonial } = useMutation({
    mutationFn: deleteTestimonial,
    onSuccess: () => {
      toast.success(t("common.delete"));
      qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    },
  });

  const { mutate: markRead } = useMutation({
    mutationFn: (id: string) => markContactMessageRead(id, true),
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["admin-contacts"] });
    },
  });

  const { mutate: removeMessage } = useMutation({
    mutationFn: deleteContactMessage,
    onSuccess: () => {
      toast.success(t("common.delete"));
      qc.invalidateQueries({ queryKey: ["admin-contacts"] });
    },
  });

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.engagement.title")}
        description={t("admin.engagement.subtitle")}
      />

      <div className="flex flex-col gap-3 rounded-card border border-border bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="relative w-full sm:max-w-sm">
          <Input
            placeholder={t("common.search")}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pr-10"
          />
          <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
        </div>
        {tab === "messages" && (
          <Select
            value={isRead || "ALL"}
            onValueChange={(v) => setParams({ isRead: v === "ALL" ? "" : v })}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("common.all")}</SelectItem>
              <SelectItem value="false">Unread</SelectItem>
              <SelectItem value="true">Read</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) =>
          setParams({ tab: v, page: 1 }, { defaults: { tab: "messages" } })
        }
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl p-1 sm:w-auto">
          <TabsTrigger
            value="messages"
            className="min-h-10 flex-1 sm:flex-none"
          >
            {t("admin.engagement.tabMessages")}
          </TabsTrigger>
          <TabsTrigger
            value="testimonials"
            className="min-h-10 flex-1 sm:flex-none"
          >
            {t("admin.engagement.tabTestimonials")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="messages" className="space-y-3 pt-3">
          {messages.length === 0 ? (
            <AdminEmptyState icon={MessageSquare} title={t("common.noData")} />
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-4 rounded-card border border-border bg-white p-4 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{m.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {m.phone}
                    </span>
                    {!m.isRead && <Badge variant="default">New</Badge>}
                  </div>
                  {m.subject && (
                    <p className="text-xs font-semibold text-primary">
                      {m.subject}
                    </p>
                  )}
                  <p className="text-sm leading-relaxed text-foreground">
                    {m.message}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!m.isRead && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markRead(m.id)}
                      className="gap-1.5"
                    >
                      <Check className="size-3.5" />{" "}
                      {t("admin.engagement.markRead")}
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={t("common.delete")}
                    onClick={() => removeMessage(m.id)}
                    className="text-destructive hover:bg-brand-red-tint"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
          <PaginationNav
            page={msgMeta?.page ?? page}
            totalPages={msgMeta?.totalPages ?? 0}
          />
        </TabsContent>

        <TabsContent value="testimonials" className="space-y-4 pt-3">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setName("");
                setNameEn("");
                setLocation("");
                setLocationEn("");
                setContent("");
                setContentEn("");
                setTestOpen(true);
              }}
              className="w-full gap-2 sm:w-auto"
            >
              <Plus className="size-4" />
              {t("admin.engagement.addTestimonial")}
            </Button>
          </div>

          {testimonials.length === 0 ? (
            <AdminEmptyState icon={Star} title={t("common.noData")} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {testimonials.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-card border border-border bg-white p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold">{pick(item.name, item.nameEn)}</p>
                    <p className="text-xs text-muted-foreground">
                      {pick(item.location, item.locationEn)}
                    </p>
                    <p className="pt-1 text-sm leading-relaxed">
                      {pick(item.content, item.contentEn)}
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={t("common.delete")}
                    onClick={() => removeTestimonial(item.id)}
                    className="shrink-0 text-destructive hover:bg-brand-red-tint"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <PaginationNav
            page={testMeta?.page ?? testimonialPage}
            totalPages={testMeta?.totalPages ?? 0}
            pageParamKey="testimonialPage"
          />
        </TabsContent>
      </Tabs>

      <Dialog open={testOpen} onOpenChange={setTestOpen}>
        <DialogContent className="bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("admin.engagement.addTestimonial")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addTestimonial();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Name (Bn) *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Name (En)</Label>
                <Input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Location (Bn)</Label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Location (En)</Label>
                <Input
                  value={locationEn}
                  onChange={(e) => setLocationEn(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Rating (1-5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Review (Bn) *</Label>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Review (En)</Label>
              <Textarea
                value={contentEn}
                onChange={(e) => setContentEn(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full">
              {t("common.save")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminEngagementPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminEngagementContent />
    </Suspense>
  );
}
