"use client";

import Link from "next/link";
import { useSiteSettings } from "@/hooks";
import { useTranslation } from "@/lib/i18n";

export default function AnnouncementBar({
  initialText,
  initialActive = true,
}: {
  initialText?: string;
  initialActive?: boolean;
}) {
  const { pick } = useTranslation();
  const { data } = useSiteSettings();
  const setting = data?.data;

  const isActive = setting ? setting.announcementActive : initialActive;
  const text =
    pick(setting?.announcementText, setting?.announcementTextEn) ||
    initialText ||
    "খেজুরের পাটালি গুড় মাত্র ৩৯৯ টাকা/কেজি — ৫ কেজি নিলে ১ কেজি সম্পূর্ণ ফ্রি!";

  if (!isActive || !text) return null;

  return (
    <div className="border-b border-border bg-brand-header-tint text-foreground">
      <div className="container-page flex items-center justify-center py-2 text-center text-sm leading-relaxed font-medium">
        <Link href="/offers" className="hover:text-primary hover:underline">
          {text}
        </Link>
      </div>
    </div>
  );
}
