"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useSiteSettings } from "@/hooks";

export default function AnnouncementBar({
  initialText,
  initialActive = true,
}: {
  initialText?: string;
  initialActive?: boolean;
}) {
  const { data } = useSiteSettings();
  const setting = data?.data;

  const isActive = setting ? setting.announcementActive : initialActive;
  const text =
    setting?.announcementText ||
    initialText ||
    "খেজুরের পাটালি গুড় মাত্র ৩৯৯ টাকা/কেজি — ৫ কেজি নিলে ১ কেজি সম্পূর্ণ ফ্রি!";

  if (!isActive || !text) return null;

  return (
    <div className="bg-linear-to-r from-brand-red-dark via-primary to-brand-red-dark text-white">
      <div className="container-page flex items-center justify-center gap-2 py-2.5 text-center text-sm leading-relaxed font-medium">
        <Sparkles className="size-4 shrink-0 text-brand-mango" />
        <Link href="/offers" className="hover:underline">
          {text}
        </Link>
      </div>
    </div>
  );
}
