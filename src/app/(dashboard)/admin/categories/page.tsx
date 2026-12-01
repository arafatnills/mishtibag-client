"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  updateCategory,
} from "@/api";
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
import { toBanglaDigits } from "@/lib/format";
import type { Category } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

export default function AdminCategoriesPage() {
  const qc = useQueryClient();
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

  const { data } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: getAdminCategories,
  });
  const categories = data?.data || [];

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
          nameBn,
          nameEn,
          slug: slug || undefined,
          description: description || undefined,
          sortOrder: Number(sortOrder) || 0,
          isActive,
        }),
      );
      if (file) fd.append("image", file);
      return editing ? updateCategory(editing.id, fd) : createCategory(fd);
    },
    onSuccess: () => {
      toast.success(editing ? "ক্যাটাগরি আপডেট হয়েছে" : "ক্যাটাগরি তৈরি হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      setOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: remove } = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      toast.success("ক্যাটাগরি মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-subtitle text-foreground">ক্যাটাগরি ব্যবস্থাপনা</h1>
        <Button
          onClick={() => openForm()}
          className="rounded-xl bg-primary hover:bg-brand-red-dark text-white gap-2"
        >
          <Plus className="h-4 w-4" />
          নতুন ক্যাটাগরি
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ক্যাটাগরি</TableHead>
              <TableHead>স্লাগ</TableHead>
              <TableHead>পণ্য সংখ্যা</TableHead>
              <TableHead>স্ট্যাটাস</TableHead>
              <TableHead className="text-right">অ্যাকশন</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="flex items-center gap-3">
                  <div className="relative h-10 w-10 rounded-lg overflow-hidden border border-border">
                    <Image
                      src={c.imageUrl || "/logo.png"}
                      alt={c.nameBn}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-bold">{c.nameBn}</p>
                    <p className="text-xs text-muted-foreground">{c.nameEn}</p>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">{c.slug}</TableCell>
                <TableCell>{toBanglaDigits(c._count?.products || 0)}</TableCell>
                <TableCell>
                  <Badge variant={c.isActive ? "default" : "secondary"}>
                    {c.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    size="icon-sm"
                    variant="outline"
                    onClick={() => openForm(c)}
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    onClick={() => setDeleteTarget(c)}
                    className="text-primary"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>{editing ? "ক্যাটাগরি সম্পাদনা" : "নতুন ক্যাটাগরি"}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>বাংলা নাম *</Label>
                <Input
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>ইংরেজি নাম *</Label>
                <Input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>স্লাগ</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>বিবরণ</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>ছবি আপলোড</Label>
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <Label>সক্রিয়</Label>
            </div>
            <Button
              type="submit"
              disabled={isPending}
              className="w-full bg-primary hover:bg-brand-red-dark text-white"
            >
              {isPending ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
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
            <AlertDialogTitle>ক্যাটাগরি মুছে ফেলতে চান?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleteTarget?.nameBn}” মুছে ফেলা হবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && remove(deleteTarget.id)}
              className="bg-[#BB020E] text-white"
            >
              মুছে ফেলুন
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
