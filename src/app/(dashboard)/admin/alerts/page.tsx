"use client";

import { Suspense } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminTableSkeleton } from "@/components/admin/AdminTableSkeleton";
import { DailySummaryCard } from "@/components/admin/DailySummaryCard";
import { NotifySettingsCard } from "@/components/admin/NotifySettingsCard";
import { TelegramAlertsCard } from "@/components/admin/TelegramAlertsCard";
import { WhatsAppAlertsCard } from "@/components/admin/WhatsAppAlertsCard";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";

function AdminAlertsContent() {
  const { t } = useTranslation();
  const whatsappEnabled = useFeatureFlag("whatsappAlerts");
  const telegramEnabled = useFeatureFlag("telegramAlerts");
  const notifyEnabled = useFeatureFlag("notifyMe");

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.alerts.title")}
        description={t("admin.alerts.subtitle")}
      />

      {whatsappEnabled && <WhatsAppAlertsCard />}
      {telegramEnabled && <TelegramAlertsCard />}
      {telegramEnabled && <DailySummaryCard />}
      {notifyEnabled && <NotifySettingsCard />}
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
