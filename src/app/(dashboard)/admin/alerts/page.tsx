"use client";

import { Suspense } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { TelegramAlertsCard } from "@/components/admin/TelegramAlertsCard";
import { WhatsAppAlertsCard } from "@/components/admin/WhatsAppAlertsCard";
import { useTranslation } from "@/lib/i18n";

function AdminAlertsContent() {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.alerts.title")}
        description={t("admin.alerts.subtitle")}
      />

      <WhatsAppAlertsCard />
      <TelegramAlertsCard />
    </div>
  );
}

export default function AdminAlertsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton rows={4} />}>
      <AdminAlertsContent />
    </Suspense>
  );
}
