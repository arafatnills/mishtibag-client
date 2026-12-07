"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

export function AdminFilterChips({
  chips,
  onClearAll,
}: {
  chips: FilterChip[];
  onClearAll: () => void;
}) {
  const { t } = useTranslation();
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-brand-red-tint px-3 py-1 text-xs font-semibold text-primary"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove ${chip.label}`}
            className="rounded-full p-0.5 hover:bg-primary/15"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={onClearAll}
        className="text-muted-foreground hover:text-primary"
      >
        {t("common.clearAll")}
      </Button>
    </div>
  );
}
