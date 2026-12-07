"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Edit, FolderTree, Plus, Search, Trash2 } from "lucide-react";
import Image from "next/image";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  updateCategory,
} from "@/api";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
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
import { toNullableString, toOptionalString } from "@/lib/formHelpers";
import { useTranslation } from "@/lib/i18n";
import { PAGINATION_LIMITS } from "@/lib/pagination";
import type { Category } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

const STATUS_OPTS = ["", "active", "inactive"] as const;

function AdminCategoriesContent() {
  const qc = useQueryClient();
  const { t, pick, formatNumber } = useTranslation();
  const { getParam, getEnumParam, getNumParam, setParams } = useUrlFilters();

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

  const status = getEnumParam<"active" | "inactive" | "">(
    "status",
    STATUS_OPTS,
    "",
  );

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [file, setFile] = useState<File | null>(null);

  const page = getNumParam("page", 1, 1, 1000);
  const limit = PAGINATION_LIMITS.ADMIN_CATEGORIES;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-categories", { page, limit, search: urlSearch, status }],
    queryFn: () =>
      getAdminCategories({
        page,
        limit,
        search: urlSearch.trim() || undefined,
        status,
      }),
    placeholderData: keepPreviousData,
  });
  const categories = data?.data || [];
  const meta = data?.meta;

  useEffect(() => {
    if (meta && meta.totalPages >= 1 && page > meta.totalPages) {
      setParams({ page: meta.totalPages }, { resetPage: false });
    }
  }, [meta, page, setParams]);

  const openForm = (cat?: Category) => {
    setEditing(cat || null);
    setNameBn(cat?.nameBn || "");
    setNameEn(cat?.nameEn || "");
    setSlug(cat?.slug || "");
    setDescription(cat?.description || "");
    setSortOrder(String(cat?.sortOrder ?? 0));
    setIsActive(cat?.isActive ?? true);
    setFile(null);
    setOpen(true);
  };

  const { mutate: save, isPending } = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append(
        "data",
        JSON.stringify({
          nameBn: nameBn.trim(),
          nameEn: nameEn.trim(),
          slug: toOptionalString(slug),
          description: toNullableString(description),
          sortOrder: Number(sortOrder) || 0,
          isActive,
        }),
      );
      if (file) fd.append("image", file);
      return editing ? updateCategory(editing.id, fd) : createCategory(fd);
    },
    onSuccess: () => {
      toast.success(t("common.save"));
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      setOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: remove } = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      toast.success(t("common.delete"));
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.categories.title")}
        description={t("admin.categories.subtitle")}
        actions={
          <Button onClick={() => openForm()} className="w-full gap-2 sm:w-auto">
            <Plus className="size-4" />
            {t("admin.categories.addNew")}
          </Button>
        }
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
        <Select
          value={status || "ALL"}
          onValueChange={(v) => setParams({ status: v === "ALL" ? "" : v })}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("common.all")}</SelectItem>
            <SelectItem value="active">{t("common.active")}</SelectItem>
            <SelectItem value="inactive">{t("common.inactive")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading && categories.length === 0 ? (
        <AdminTableSkeleton rows={4} />
      ) : categories.length === 0 ? (
        <AdminEmptyState
          icon={FolderTree}
          title={t("admin.categories.emptyTitle")}
          description={t("admin.categories.emptyDesc")}
          action={
            <Button onClick={() => openForm()} className="gap-2">
              <Plus className="size-4" />
              {t("admin.categories.addNew")}
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {categories.map((c) => (
              <div
                key={c.id}
                className="space-y-3 rounded-card border border-border bg-white p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border">
                    <Image
                      src={c.imageUrl || "/logo.png"}
                      alt={pick(c.nameBn, c.nameEn)}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">
                      {pick(c.nameBn, c.nameEn)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.nameEn} · {c.slug}
                    </p>
                  </div>
                  <Badge variant={c.isActive ? "default" : "secondary"}>
                    {c.isActive ? t("common.active") : t("common.inactive")}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                  <span>
                    {t("admin.nav.products")}:{" "}
                    {formatNumber(c._count?.products || 0)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => openForm(c)}
                    className="w-full gap-1.5"
                  >
                    <Edit className="size-4" />
                    {t("common.edit")}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setDeleteTarget(c)}
                    className="w-full gap-1.5 text-destructive hover:bg-brand-red-tint"
                  >
                    <Trash2 className="size-4" />
                    {t("common.delete")}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-card border border-border bg-white md:block">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-brand-mint/70">
                  <TableRow>
                    <TableHead>{t("admin.nav.categories")}</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>{t("admin.nav.products")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="text-right">
                      {t("common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((c) => (
                    <TableRow
                      key={c.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell className="flex items-center gap-3">
                        <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border">
                          <Image
                            src={c.imageUrl || "/logo.png"}
                            alt={pick(c.nameBn, c.nameEn)}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-bold">
                            {pick(c.nameBn, c.nameEn)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {c.nameEn}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {c.slug}
                      </TableCell>
                      <TableCell>
                        {formatNumber(c._count?.products || 0)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.isActive ? "default" : "secondary"}>
                          {c.isActive
                            ? t("common.active")
                            : t("common.inactive")}
                        </Badge>
                      </TableCell>
                      <TableCell className="space-x-2 text-right">
                        <Button
                          size="icon-sm"
                          variant="outline"
                          onClick={() => openForm(c)}
                          aria-label={`${c.nameBn} ${t("common.edit")}`}
                        >
                          <Edit className="size-3.5" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="outline"
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`${c.nameBn} ${t("common.delete")}`}
                          className="text-destructive hover:bg-brand-red-tint"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}

      <PaginationNav
        page={meta?.page ?? page}
        totalPages={meta?.totalPages ?? 0}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("admin.categories.editTitle")
                : t("admin.categories.createTitle")}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("admin.products.nameBn")}</Label>
                <Input
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.products.nameEn")}</Label>
                <Input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.products.desc")}</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Image</Label>
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <Label>{t("common.active")}</Label>
            </div>
            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? t("common.saving") : t("common.save")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.categories.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.categories.deleteDesc", {
                name: pick(deleteTarget?.nameBn, deleteTarget?.nameEn),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && remove(deleteTarget.id)}
              className="bg-destructive text-white hover:bg-brand-red-dark"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminCategoriesContent />
    </Suspense>
  );
}
