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
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-brand-green-tint py-1 pr-1.5 pl-3 text-xs font-semibold leading-normal text-primary"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove ${chip.label}`}
            className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3" strokeWidth={1.75} />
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
