"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getAdminNotifySettings,
  updateAdminNotifySettings,
} from "@/api/admin.api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/lib/i18n";
import { getErrorMessage } from "@/utils/getErrorMessage";

export function NotifySettingsCard() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-notify-settings"],
    queryFn: getAdminNotifySettings,
  });

  const [allowOutOfStock, setAllowOutOfStock] = useState(false);
  const [templateBn, setTemplateBn] = useState("");
  const [templateEn, setTemplateEn] = useState("");

  useEffect(() => {
    if (data?.data) {
      setAllowOutOfStock(Boolean(data.data.notifyAllowOutOfStock));
      setTemplateBn(data.data.notifyTemplateBn || "");
      setTemplateEn(data.data.notifyTemplateEn || "");
    }
  }, [data]);

  const { mutate: saveSettings, isPending } = useMutation({
    mutationFn: () =>
      updateAdminNotifySettings({
        notifyAllowOutOfStock: allowOutOfStock,
        notifyTemplateBn: templateBn.trim(),
        notifyTemplateEn: templateEn.trim(),
      }),
    onSuccess: () => {
      toast.success(t("admin.notify.settingsSaved"));
      qc.invalidateQueries({ queryKey: ["admin-notify-settings"] });
      qc.invalidateQueries({ queryKey: ["site-settings"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <Card className="rounded-card border-border bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-bold">
          <BellRing className="size-4 text-primary" strokeWidth={1.75} />
          {t("admin.notify.tabSettings")}
        </CardTitle>
        <CardDescription>{t("admin.notify.templateHint")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-3 rounded-xl border border-border bg-brand-green-tint p-3.5">
          <div className="space-y-0.5">
            <Label
              htmlFor="notify-allow-oos"
              className="text-sm font-semibold text-foreground"
            >
              {t("admin.notify.allowOutOfStockLabel")}
            </Label>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("admin.notify.allowOutOfStockHint")}
            </p>
          </div>
          <Switch
            id="notify-allow-oos"
            checked={allowOutOfStock}
            onCheckedChange={setAllowOutOfStock}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="notify-tpl-bn">
            {t("admin.notify.templateBnLabel")}
          </Label>
          <Textarea
            id="notify-tpl-bn"
            rows={3}
            value={templateBn}
            onChange={(e) => setTemplateBn(e.target.value)}
            maxLength={600}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="notify-tpl-en">
            {t("admin.notify.templateEnLabel")}
          </Label>
          <Textarea
            id="notify-tpl-en"
            rows={3}
            value={templateEn}
            onChange={(e) => setTemplateEn(e.target.value)}
            maxLength={600}
          />
        </div>

        <Button
          type="button"
          onClick={() => saveSettings()}
          disabled={isPending || !templateBn.trim() || !templateEn.trim()}
          className="min-h-11 gap-2"
        >
          <Save className="size-4" strokeWidth={1.75} />
          {isPending ? t("common.saving") : t("admin.notify.saveSettings")}
        </Button>
      </CardContent>
    </Card>
  );
}
