"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createBanner,
  deleteBanner,
  getAdminBanners,
  getSiteSettings,
  triggerSiteRebuild,
  updateSiteSettings,
} from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { SiteSetting } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

export default function AdminSettingsPage() {
  const qc = useQueryClient();
  const { data: settingsRes } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSiteSettings,
  });
  const { data: bannersRes } = useQuery({
    queryKey: ["admin-banners"],
    queryFn: getAdminBanners,
  });

  const [form, setForm] = useState<Partial<SiteSetting>>({});
  const [bannerOpen, setBannerOpen] = useState(false);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerLink, setBannerLink] = useState("/shop");
  const [bannerBtn, setBannerBtn] = useState("অর্ডার করুন");
  const [bannerFile, setBannerFile] = useState<File | null>(null);

  useEffect(() => {
    if (settingsRes?.data) {
      setForm(settingsRes.data);
    }
  }, [settingsRes]);

  const { mutate: saveSettings, isPending: isSaving } = useMutation({
    mutationFn: () => updateSiteSettings(form),
    onSuccess: () => {
      toast.success("সাইট সেটিংস আপডেট হয়েছে");
      qc.invalidateQueries({ queryKey: ["site-settings"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: rebuild, isPending: isRebuilding } = useMutation({
    mutationFn: triggerSiteRebuild,
    onSuccess: () => toast.success("স্ট্যাটিক সাইট রিবিল্ড ট্রিগার হয়েছে!"),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: addBanner, isPending: isAddingBanner } = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append(
        "data",
        JSON.stringify({
          title: bannerTitle,
          subtitle: bannerSubtitle || undefined,
          link: bannerLink || undefined,
          buttonText: bannerBtn || undefined,
          isActive: true,
        }),
      );
      if (bannerFile) fd.append("image", bannerFile);
      return createBanner(fd);
    },
    onSuccess: () => {
      toast.success("নতুন ব্যানার যোগ হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-banners"] });
      setBannerOpen(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { mutate: removeBanner } = useMutation({
    mutationFn: deleteBanner,
    onSuccess: () => {
      toast.success("ব্যানার মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["admin-banners"] });
    },
  });

  const banners = bannersRes?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-subtitle text-foreground">ব্যানার ও সাইট সেটিংস</h1>
        <Button
          variant="outline"
          disabled={isRebuilding}
          onClick={() => rebuild()}
          className="rounded-xl gap-2 border-[#2D620B] text-secondary"
        >
          <RefreshCw className="h-4 w-4" />
          স্ট্যাটিক সাইট রিবিল্ড (Vercel)
        </Button>
      </div>

      <Tabs defaultValue="settings">
        <TabsList>
          <TabsTrigger value="settings">সাধারণ ও বিকাশ সেটিংস</TabsTrigger>
          <TabsTrigger value="banners">হিরো ব্যানার</TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="pt-4">
          <Card className="border-border rounded-2xl bg-white shadow-soft">
            <CardHeader>
              <CardTitle className="text-base font-bold">
                শপ, যোগাযোগ ও বিকাশ পেমেন্ট তথ্য
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveSettings();
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>শপের নাম</Label>
                    <Input
                      value={form.shopName || ""}
                      onChange={(e) =>
                        setForm({ ...form, shopName: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>ট্যাগলাইন</Label>
                    <Input
                      value={form.tagline || ""}
                      onChange={(e) =>
                        setForm({ ...form, tagline: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>ফোন নম্বর</Label>
                    <Input
                      value={form.phone || ""}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>WhatsApp নম্বর (880...)</Label>
                    <Input
                      value={form.whatsapp || ""}
                      onChange={(e) =>
                        setForm({ ...form, whatsapp: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>ইমেইল</Label>
                    <Input
                      value={form.email || ""}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Facebook পেজ লিংক</Label>
                    <Input
                      value={form.facebookUrl || ""}
                      onChange={(e) =>
                        setForm({ ...form, facebookUrl: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="space-y-1">
                    <Label>বিকাশ নম্বর *</Label>
                    <Input
                      value={form.bkashNumber || ""}
                      onChange={(e) =>
                        setForm({ ...form, bkashNumber: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>বিকাশ অ্যাকাউন্ট টাইপ</Label>
                    <Select
                      value={form.bkashAccountType || "Personal"}
                      onValueChange={(v) =>
                        setForm({ ...form, bkashAccountType: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Personal">Personal</SelectItem>
                        <SelectItem value="Merchant">Merchant</SelectItem>
                        <SelectItem value="Agent">Agent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>ফ্রি ডেলিভারি সীমা (৳, 0 = বন্ধ)</Label>
                    <Input
                      type="number"
                      value={form.freeDeliveryThreshold ?? 0}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          freeDeliveryThreshold: Number(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>বিকাশ নির্দেশনা (চেকআউটে দেখাবে)</Label>
                  <Textarea
                    rows={3}
                    value={form.bkashInstructions || ""}
                    onChange={(e) =>
                      setForm({ ...form, bkashInstructions: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-1">
                  <Label>অ্যানাউন্সমেন্ট বার টেক্সট</Label>
                  <Input
                    value={form.announcementText || ""}
                    onChange={(e) =>
                      setForm({ ...form, announcementText: e.target.value })
                    }
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={Boolean(form.announcementActive)}
                    onCheckedChange={(v) =>
                      setForm({ ...form, announcementActive: v })
                    }
                  />
                  <Label>অ্যানাউন্সমেন্ট বার চালু রাখুন</Label>
                </div>

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-primary hover:bg-brand-red-dark text-white gap-2"
                >
                  <Save className="h-4 w-4" />
                  {isSaving ? "সংরক্ষণ হচ্ছে..." : "সেটিংস সংরক্ষণ করুন"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="banners" className="space-y-4 pt-4">
          <div className="flex justify-end">
            <Button
              onClick={() => setBannerOpen(true)}
              className="rounded-xl bg-primary hover:bg-brand-red-dark text-white gap-2"
            >
              <Plus className="h-4 w-4" />
              নতুন ব্যানার যোগ
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-border bg-white overflow-hidden"
              >
                <div className="relative h-44 w-full bg-muted">
                  <Image
                    src={b.imageUrl}
                    alt={b.title}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">{b.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.subtitle}
                    </p>
                  </div>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    onClick={() => removeBanner(b.id)}
                    className="text-primary"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={bannerOpen} onOpenChange={setBannerOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>নতুন ব্যানার</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addBanner();
            }}
            className="space-y-4"
          >
            <div className="space-y-1">
              <Label>শিরোনাম *</Label>
              <Input
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>সাবটাইটেল</Label>
              <Input
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>লিংক</Label>
                <Input
                  value={bannerLink}
                  onChange={(e) => setBannerLink(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>বাটন টেক্সট</Label>
                <Input
                  value={bannerBtn}
                  onChange={(e) => setBannerBtn(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>ব্যানার ছবি *</Label>
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <Button
              type="submit"
              disabled={isAddingBanner}
              className="w-full bg-primary hover:bg-brand-red-dark text-white"
            >
              {isAddingBanner ? "আপলোড হচ্ছে..." : "ব্যানার যোগ করুন"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
