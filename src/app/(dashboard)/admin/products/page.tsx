"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit, Plus, Search, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import {
  createProduct,
  deleteProduct,
  deleteProductImage,
  getAdminCategories,
  getAdminProducts,
  updateProduct,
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
import { formatBDT, toBanglaDigits } from "@/lib/format";
import type { Product, UnitType } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

interface VariantFormItem {
  id?: string;
  nameBn: string;
  nameEn: string;
  price: string;
  salePrice: string;
  stock: string;
}

export default function AdminProductsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Form states
  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [origin, setOrigin] = useState("");
  const [unitType, setUnitType] = useState<UnitType>("KG");
  const [basePrice, setBasePrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stock, setStock] = useState("0");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [variants, setVariants] = useState<VariantFormItem[]>([]);
  const [files, setFiles] = useState<File[]>([]);

  const { data: prodRes, isLoading } = useQuery({
    queryKey: ["admin-products", search],
    queryFn: () =>
      getAdminProducts({ search: search.trim() || undefined, limit: 100 }),
  });

  const { data: catRes } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: getAdminCategories,
  });

  const products = prodRes?.data || [];
  const categories = catRes?.data || [];

  const openCreate = () => {
    setEditing(null);
    setNameBn("");
    setNameEn("");
    setSlug("");
    setCategoryId(categories[0]?.id || "");
    setOrigin("");
    setUnitType("KG");
    setBasePrice("");
    setSalePrice("");
    setStock("0");
    setShortDescription("");
    setDescription("");
    setIsFeatured(false);
    setIsActive(true);
    setMetaTitle("");
    setMetaDescription("");
    setVariants([]);
    setFiles([]);
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setNameBn(p.nameBn);
    setNameEn(p.nameEn);
    setSlug(p.slug);
    setCategoryId(p.categoryId);
    setOrigin(p.origin || "");
    setUnitType(p.unitType);
    setBasePrice(String(p.basePrice));
    setSalePrice(p.salePrice ? String(p.salePrice) : "");
    setStock(String(p.stock));
    setShortDescription(p.shortDescription || "");
    setDescription(p.description || "");
    setIsFeatured(p.isFeatured);
    setIsActive(p.isActive);
    setMetaTitle(p.metaTitle || "");
    setMetaDescription(p.metaDescription || "");
    setVariants(
      (p.variants || []).map((v) => ({
        id: v.id,
        nameBn: v.nameBn,
        nameEn: v.nameEn || "",
        price: String(v.price),
        salePrice: v.salePrice ? String(v.salePrice) : "",
        stock: String(v.stock),
      })),
    );
    setFiles([]);
    setDialogOpen(true);
  };

  const { mutate: saveProduct, isPending: isSaving } = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      const payload = {
        nameBn,
        nameEn,
        slug: slug || undefined,
        categoryId,
        origin: origin || undefined,
        unitType,
        basePrice: Number(basePrice),
        salePrice: salePrice ? Number(salePrice) : null,
        stock: Number(stock) || 0,
        shortDescription: shortDescription || undefined,
        description,
        isFeatured,
        isActive,
        metaTitle: metaTitle || undefined,
        metaDescription: metaDescription || undefined,
        variants: variants
          .filter((v) => v.nameBn.trim() && v.price)
          .map((v, idx) => ({
            ...(v.id ? { id: v.id } : {}),
            nameBn: v.nameBn.trim(),
            nameEn: v.nameEn.trim() || undefined,
            price: Number(v.price),
            salePrice: v.salePrice ? Number(v.salePrice) : null,
            stock: Number(v.stock) || 0,
            sortOrder: idx,
          })),
      };
      fd.append("data", JSON.stringify(payload));
      for (const file of files) {
        fd.append("images", file);
      }
      return editing ? updateProduct(editing.id, fd) : createProduct(fd);
    },
    onSuccess: () => {
      toast.success(editing ? "পণ্য আপডেট হয়েছে" : "নতুন পণ্য যোগ হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      setDialogOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeProduct } = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      toast.success("পণ্য মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeImage } = useMutation({
    mutationFn: ({
      productId,
      imageId,
    }: {
      productId: string;
      imageId: string;
    }) => deleteProductImage(productId, imageId),
    onSuccess: () => {
      toast.success("ছবি মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      if (editing) {
        setEditing({
          ...editing,
          images: editing.images.filter((i) => i.id !== undefined),
        });
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-subtitle text-foreground">পণ্য ব্যবস্থাপনা</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            নতুন পণ্য যোগ করুন, ভ্যারিয়েন্ট ও স্টক আপডেট করুন
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="rounded-xl bg-primary hover:bg-brand-red-dark text-white gap-2"
        >
          <Plus className="h-4 w-4" />
          নতুন পণ্য যোগ করুন
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Input
          placeholder="পণ্যের নাম দিয়ে খুঁজুন..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pr-8 rounded-xl bg-white border-border"
        />
        <Search className="h-4 w-4 text-muted-foreground absolute right-2.5 top-2.5" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>পণ্য</TableHead>
              <TableHead>ক্যাটাগরি</TableHead>
              <TableHead>মূল্য</TableHead>
              <TableHead>স্টক</TableHead>
              <TableHead>স্ট্যাটাস</TableHead>
              <TableHead className="text-right">অ্যাকশন</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  লোড হচ্ছে...
                </TableCell>
              </TableRow>
            ) : (
              products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="relative h-11 w-11 rounded-lg overflow-hidden border border-border shrink-0">
                        <Image
                          src={p.images?.[0]?.url || "/logo.png"}
                          alt={p.nameBn}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-bold text-sm">{p.nameBn}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.nameEn}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{p.category?.nameBn}</TableCell>
                  <TableCell className="font-bold text-primary">
                    {formatBDT(p.effectivePrice)}
                    {p.variants.length > 0 && (
                      <span className="text-xs font-normal text-muted-foreground block">
                        {toBanglaDigits(p.variants.length)}টি ধরন
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        p.stock > 10
                          ? "bg-[#EAF4E4] text-secondary"
                          : "bg-amber-100 text-amber-800"
                      }
                    >
                      {toBanglaDigits(p.stock)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={p.isActive ? "default" : "secondary"}>
                        {p.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}
                      </Badge>
                      {p.isFeatured && (
                        <Badge className="bg-[#FC9B04] text-foreground">
                          ফিচার্ড
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      size="icon-sm"
                      variant="outline"
                      onClick={() => openEdit(p)}
                      className="rounded-lg"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="outline"
                      onClick={() => setDeleteTarget(p)}
                      className="rounded-lg text-primary"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create/Edit Product Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle>
              {editing ? "পণ্য সম্পাদনা করুন" : "নতুন পণ্য যোগ করুন"}
            </DialogTitle>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProduct();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>ক্যাটাগরি *</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="বাছাই করুন" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nameBn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>ইউনিট</Label>
                <Select
                  value={unitType}
                  onValueChange={(v) => setUnitType(v as UnitType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="KG">কেজি (KG)</SelectItem>
                    <SelectItem value="GRAM">গ্রাম (GRAM)</SelectItem>
                    <SelectItem value="LITER">লিটার (LITER)</SelectItem>
                    <SelectItem value="PIECE">পিস (PIECE)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>উৎস (Origin)</Label>
                <Input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="যেমন: রাজশাহী"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>মূল দাম (৳) *</Label>
                <Input
                  type="number"
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>অফার দাম (ঐচ্ছিক)</Label>
                <Input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>স্টক</Label>
                <Input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>সংক্ষিপ্ত বিবরণ</Label>
              <Input
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label>বিস্তারিত বিবরণ</Label>
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Variants */}
            <div className="space-y-2 rounded-xl border border-border p-3 bg-muted/60">
              <div className="flex items-center justify-between">
                <Label className="font-bold">ভ্যারিয়েন্ট / ওজন (ঐচ্ছিক)</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      {
                        nameBn: "",
                        nameEn: "",
                        price: "",
                        salePrice: "",
                        stock: "0",
                      },
                    ])
                  }
                >
                  + ভ্যারিয়েন্ট যোগ
                </Button>
              </div>
              {variants.map((v, idx) => (
                <div
                  key={`var-${idx}`}
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center"
                >
                  <Input
                    placeholder="নাম (যেমন: ৫ কেজি)"
                    value={v.nameBn}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, nameBn: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder="দাম"
                    value={v.price}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, price: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder="সেল দাম"
                    value={v.salePrice}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, salePrice: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Input
                    type="number"
                    placeholder="স্টক"
                    value={v.stock}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, stock: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <X className="h-4 w-4 text-primary" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Images */}
            <div className="space-y-2">
              <Label>পণ্যের ছবি আপলোড (Cloudinary, সর্বোচ্চ ৫MB)</Label>
              <Input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
              {editing?.images && editing.images.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {editing.images.map((img) => (
                    <div
                      key={img.id}
                      className="relative h-16 w-16 rounded-lg overflow-hidden border border-border"
                    >
                      <Image
                        src={img.url}
                        alt=""
                        fill
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          removeImage({
                            productId: editing.id,
                            imageId: img.id,
                          })
                        }
                        className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>SEO Title</Label>
                <Input
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Slug (ঐচ্ছিক)</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2">
              <div className="flex items-center gap-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label>সক্রিয় (Active)</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
                <Label>হোম পেজে ফিচার্ড</Label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                বাতিল
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-primary hover:bg-brand-red-dark text-white"
              >
                {isSaving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>পণ্যটি মুছে ফেলতে চান?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleteTarget?.nameBn}” স্থায়ীভাবে মুছে ফেলা হবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && removeProduct(deleteTarget.id)}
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
