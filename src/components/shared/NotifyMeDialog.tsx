"use client";

import { BellRing, CheckCircle2, MessageCircle, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateNotifyRequest } from "@/hooks/catalog.hook";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { NotifyChannel } from "@/types";
import { getErrorMessage } from "@/utils/getErrorMessage";

const STORAGE_KEY = "mishtibag_notify_submitted_v1";
const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

function normalizeBdPhoneInput(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("8801") && digits.length === 13) {
    return digits.slice(2);
  }
  return digits;
}

function getTargetKey(productId: string, variantId?: string | null): string {
  return variantId ? `${productId}:${variantId}` : productId;
}

function readSubmittedSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === "string"));
    }
  } catch {
    // ignore storage failures cleanly
  }
  return new Set();
}

function markKeySubmitted(key: string) {
  try {
    const set = readSubmittedSet();
    set.add(key);
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([...set].slice(-80)),
    );
  } catch {
    // ignore storage failures cleanly
  }
}

export function useNotifySubmittedState(
  productId: string,
  variantId?: string | null,
) {
  const key = getTargetKey(productId, variantId);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const check = () => {
      const set = readSubmittedSet();
      setSubmitted(set.has(key) || set.has(productId));
    };
    check();
    window.addEventListener("mishtibag-notify-updated", check);
    return () => window.removeEventListener("mishtibag-notify-updated", check);
  }, [key, productId]);

  return { submitted };
}

export function NotifyMeDialog({
  open,
  onOpenChange,
  productId,
  variantId,
  productName,
  variantName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
  variantId?: string | null;
  productName: string;
  variantName?: string | null;
}) {
  const { t, lang } = useTranslation();
  const { mutateAsync: submitRequest, isPending } = useCreateNotifyRequest();

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<NotifyChannel>("WHATSAPP");
  const [phoneError, setPhoneError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setDone(false);
      setPhoneError("");
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeBdPhoneInput(phone.trim());
    if (!BD_PHONE_REGEX.test(normalized)) {
      setPhoneError(t("notifyMe.phoneError"));
      return;
    }
    setPhoneError("");

    try {
      const res = await submitRequest({
        productId,
        variantId: variantId ?? null,
        phone: normalized,
        name: name.trim() || undefined,
        channel,
        language: lang === "en" ? "en" : "bn",
      });
      markKeySubmitted(getTargetKey(productId, variantId));
      window.dispatchEvent(new Event("mishtibag-notify-updated"));
      setDone(true);
      toast.success(res.message || t("notifyMe.savedTitle"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const channels: Array<{
    value: NotifyChannel;
    label: string;
    icon: typeof MessageCircle;
  }> = [
    {
      value: "WHATSAPP",
      label: t("notifyMe.channel.WHATSAPP"),
      icon: MessageCircle,
    },
    { value: "CALL", label: t("notifyMe.channel.CALL"), icon: Phone },
    { value: "SMS", label: t("notifyMe.channel.SMS"), icon: BellRing },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white sm:max-w-md">
        <DialogHeader className="border-b border-border pb-3 pr-8">
          <DialogTitle className="flex items-center gap-2">
            <BellRing className="size-4 text-primary" strokeWidth={1.75} />
            {t("notifyMe.dialogTitle")}
          </DialogTitle>
          <DialogDescription>
            {productName}
            {variantName ? ` (${variantName})` : ""}
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div className="space-y-4 py-3 text-center">
            <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-brand-mint text-primary">
              <CheckCircle2 className="size-6" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                {t("notifyMe.savedTitle")}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("notifyMe.savedDesc")}
              </p>
            </div>
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="min-h-11 w-full"
            >
              {t("common.close")}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("notifyMe.dialogDesc")}
            </p>

            <div className="space-y-1.5">
              <Label htmlFor="notify-phone">{t("notifyMe.phoneLabel")}</Label>
              <Input
                id="notify-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (phoneError) setPhoneError("");
                }}
                placeholder={t("notifyMe.phonePlaceholder")}
                className="min-h-11"
                required
              />
              {phoneError && (
                <p className="text-xs font-medium text-destructive">
                  {phoneError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notify-name">{t("notifyMe.nameLabel")}</Label>
              <Input
                id="notify-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("notifyMe.namePlaceholder")}
                maxLength={80}
                className="min-h-11"
              />
            </div>

            <div className="space-y-2">
              <Label>{t("notifyMe.channelLabel")}</Label>
              <div className="grid grid-cols-3 gap-2">
                {channels.map((item) => {
                  const active = channel === item.value;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setChannel(item.value)}
                      className={cn(
                        "flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-brand-mint text-primary"
                          : "border-border bg-white text-foreground hover:border-primary/50",
                      )}
                    >
                      <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              type="submit"
              disabled={isPending}
              className="min-h-11 w-full"
            >
              {isPending ? t("notifyMe.submitting") : t("notifyMe.submit")}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
