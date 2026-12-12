"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarOff, Clock, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { AdminDeliverySlotRow } from "@/api/admin.api";
import {
  addAdminBlackoutDate,
  createAdminDeliverySlot,
  deleteAdminBlackoutDate,
  deleteAdminDeliverySlot,
  getAdminDeliverySlotsOverview,
  updateAdminDeliverySlot,
  updateAdminDeliverySlotSettings,
} from "@/api/admin.api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/lib/i18n";
import { getErrorMessage } from "@/utils/getErrorMessage";

const WEEKDAYS = [
  { id: 0, bn: "রবি", en: "Sun" },
  { id: 1, bn: "সোম", en: "Mon" },
  { id: 2, bn: "মঙ্গল", en: "Tue" },
  { id: 3, bn: "বুধ", en: "Wed" },
  { id: 4, bn: "বৃহঃ", en: "Thu" },
  { id: 5, bn: "শুক্র", en: "Fri" },
  { id: 6, bn: "শনি", en: "Sat" },
];

export function DeliverySlotsTab() {
  const { t, pick, formatNumber } = useTranslation();
  const qc = useQueryClient();

  const overviewQuery = useQuery({
    queryKey: ["admin-delivery-slots-overview"],
    queryFn: getAdminDeliverySlotsOverview,
  });

  const [slotRequired, setSlotRequired] = useState(false);
  const [minLeadDays, setMinLeadDays] = useState("1");
  const [maxAdvanceDays, setMaxAdvanceDays] = useState("14");
  const [cutoffTime, setCutoffTime] = useState("18:00");
  const [allowedDays, setAllowedDays] = useState<number[]>([
    0, 1, 2, 3, 4, 5, 6,
  ]);
  const [rulesLoaded, setRulesLoaded] = useState(false);

  const [slotDialogOpen, setSlotDialogOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<AdminDeliverySlotRow | null>(
    null,
  );
  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [maxCapacity, setMaxCapacity] = useState("");
  const [slotActive, setSlotActive] = useState(true);

  const [blackoutDate, setBlackoutDate] = useState("");
  const [blackoutReasonBn, setBlackoutReasonBn] = useState("");

  useEffect(() => {
    const s = overviewQuery.data?.data?.settings;
    if (s && !rulesLoaded) {
      setSlotRequired(s.deliverySlotRequired);
      setMinLeadDays(String(s.deliveryMinLeadDays));
      setMaxAdvanceDays(String(s.deliveryMaxAdvanceDays));
      setCutoffTime(s.deliveryCutoffTime);
      setAllowedDays(
        s.deliveryAllowedWeekdays
          .split(",")
          .map((x) => Number.parseInt(x.trim(), 10))
          .filter((x) => Number.isInteger(x) && x >= 0 && x <= 6),
      );
      setRulesLoaded(true);
    }
  }, [overviewQuery.data, rulesLoaded]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-delivery-slots-overview"] });
  };

  const saveRulesMut = useMutation({
    mutationFn: () =>
      updateAdminDeliverySlotSettings({
        deliverySlotRequired: slotRequired,
        deliveryMinLeadDays: Number.parseInt(minLeadDays, 10) || 0,
        deliveryMaxAdvanceDays: Math.max(
          1,
          Number.parseInt(maxAdvanceDays, 10) || 14,
        ),
        deliveryCutoffTime: cutoffTime.trim(),
        deliveryAllowedWeekdays:
          allowedDays.length > 0
            ? allowedDays.sort().join(",")
            : "0,1,2,3,4,5,6",
      }),
    onSuccess: () => {
      toast.success(t("common.save"));
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const saveSlotMut = useMutation({
    mutationFn: () => {
      const cap = maxCapacity.trim() ? Number.parseInt(maxCapacity, 10) : null;
      const payload = {
        nameBn: nameBn.trim(),
        nameEn: nameEn.trim(),
        startTime,
        endTime,
        maxCapacity: cap,
        isActive: slotActive,
      };
      if (editingSlot) {
        return updateAdminDeliverySlot(editingSlot.id, payload);
      }
      return createAdminDeliverySlot(payload);
    },
    onSuccess: () => {
      toast.success(t("common.save"));
      setSlotDialogOpen(false);
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteSlotMut = useMutation({
    mutationFn: (id: string) => deleteAdminDeliverySlot(id),
    onSuccess: () => {
      toast.success(t("common.delete"));
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const addBlackoutMut = useMutation({
    mutationFn: () =>
      addAdminBlackoutDate({
        date: blackoutDate,
        reasonBn: blackoutReasonBn.trim() || null,
      }),
    onSuccess: () => {
      toast.success(t("common.save"));
      setBlackoutDate("");
      setBlackoutReasonBn("");
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteBlackoutMut = useMutation({
    mutationFn: (id: string) => deleteAdminBlackoutDate(id),
    onSuccess: () => {
      toast.success(t("common.delete"));
      invalidate();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const slots = overviewQuery.data?.data?.slots ?? [];
  const blackouts = overviewQuery.data?.data?.blackoutDates ?? [];

  const openCreateSlot = () => {
    setEditingSlot(null);
    setNameBn("");
    setNameEn("");
    setStartTime("09:00");
    setEndTime("13:00");
    setMaxCapacity("");
    setSlotActive(true);
    setSlotDialogOpen(true);
  };

  const openEditSlot = (slot: AdminDeliverySlotRow) => {
    setEditingSlot(slot);
    setNameBn(slot.nameBn);
    setNameEn(slot.nameEn);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setMaxCapacity(
      slot.maxCapacity !== null && slot.maxCapacity !== undefined
        ? String(slot.maxCapacity)
        : "",
    );
    setSlotActive(slot.isActive);
    setSlotDialogOpen(true);
  };

  const toggleWeekday = (id: number) => {
    setAllowedDays((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4 text-primary" />
            <span>{t("admin.delivery.slotsRulesTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
            <Label>{t("admin.delivery.slotRequired")}</Label>
            <Switch checked={slotRequired} onCheckedChange={setSlotRequired} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>{t("admin.delivery.minLeadDays")}</Label>
              <Input
                type="number"
                min={0}
                max={30}
                value={minLeadDays}
                onChange={(e) => setMinLeadDays(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.delivery.maxAdvanceDays")}</Label>
              <Input
                type="number"
                min={1}
                max={90}
                value={maxAdvanceDays}
                onChange={(e) => setMaxAdvanceDays(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.delivery.cutoffTime")}</Label>
              <Input
                type="time"
                value={cutoffTime}
                onChange={(e) => setCutoffTime(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("admin.delivery.allowedWeekdays")}</Label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((w) => (
                <label
                  key={w.id}
                  htmlFor={`weekday-${w.id}`}
                  className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium"
                >
                  <Checkbox
                    id={`weekday-${w.id}`}
                    checked={allowedDays.includes(w.id)}
                    onCheckedChange={() => toggleWeekday(w.id)}
                  />
                  <span>{pick(w.bn, w.en)}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => saveRulesMut.mutate()}
              disabled={saveRulesMut.isPending}
              className="min-h-11 gap-2 sm:min-h-10"
            >
              <Save className="size-4" />
              <span>{t("common.save")}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">
            {t("admin.delivery.tabSlots")}
          </CardTitle>
          <Button
            type="button"
            size="sm"
            onClick={openCreateSlot}
            className="gap-1.5"
          >
            <Plus className="size-4" />
            <span>{t("admin.delivery.addSlot")}</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {slots.map((slot) => (
            <div
              key={slot.id}
              className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">
                    {pick(slot.nameBn, slot.nameEn)}
                  </span>
                  <Badge variant="outline">
                    {slot.startTime} – {slot.endTime}
                  </Badge>
                  {slot.maxCapacity !== null && (
                    <Badge variant="secondary">
                      Cap: {formatNumber(slot.maxCapacity)}/day
                    </Badge>
                  )}
                  {!slot.isActive && (
                    <Badge variant="destructive">
                      {t("admin.qa.inactiveTag")}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openEditSlot(slot)}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => deleteSlotMut.mutate(slot.id)}
                  className="text-destructive"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarOff className="size-4 text-primary" />
            <span>{t("admin.delivery.blackoutTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (blackoutDate) addBlackoutMut.mutate();
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <Input
              type="date"
              required
              value={blackoutDate}
              onChange={(e) => setBlackoutDate(e.target.value)}
              className="sm:w-44"
            />
            <Input
              value={blackoutReasonBn}
              onChange={(e) => setBlackoutReasonBn(e.target.value)}
              placeholder={pick(
                "কারণ (ঐচ্ছিক, যেমন: ঈদ ছুটি)",
                "Reason (optional)",
              )}
            />
            <Button type="submit" disabled={addBlackoutMut.isPending}>
              {t("admin.delivery.addBlackout")}
            </Button>
          </form>

          <div className="flex flex-wrap gap-2">
            {blackouts.map((b) => (
              <Badge
                key={b.id}
                variant="outline"
                className="flex items-center gap-2 px-3 py-1.5"
              >
                <span>
                  {b.date}
                  {b.reasonBn ? ` (${b.reasonBn})` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => deleteBlackoutMut.mutate(b.id)}
                  className="text-destructive hover:opacity-75"
                  aria-label="Remove"
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={slotDialogOpen} onOpenChange={setSlotDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("admin.delivery.addSlot")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveSlotMut.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Name (Bangla) *</Label>
                <Input
                  required
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  placeholder="সকাল (৯টা–১টা)"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Name (English) *</Label>
                <Input
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="Morning (9AM-1PM)"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Start *</Label>
                <Input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>End *</Label>
                <Input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Daily Cap</Label>
                <Input
                  type="number"
                  min={1}
                  value={maxCapacity}
                  onChange={(e) => setMaxCapacity(e.target.value)}
                  placeholder="Unlimited"
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3">
              <Label>{t("admin.bulk.activeLabel")}</Label>
              <Switch checked={slotActive} onCheckedChange={setSlotActive} />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSlotDialogOpen(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={saveSlotMut.isPending}>
                {t("common.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
