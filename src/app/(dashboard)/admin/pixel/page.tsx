"use client";

import { Suspense } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { MetaTrackingCard } from "@/components/admin/MetaTrackingCard";
import { useTranslation } from "@/lib/i18n";

function AdminPixelContent() {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.pixel.title")}
        description={t("admin.pixel.subtitle")}
      />

      <MetaTrackingCard />
    </div>
  );
}

export default function AdminPixelPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminPixelContent />
    </Suspense>
  );
}
