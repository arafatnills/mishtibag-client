"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/lib/i18n";

interface AdminPaginationProps {
  page: number;
  totalPages: number;
  limit?: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
}

export function AdminPagination({
  page,
  totalPages,
  limit,
  onPageChange,
  onLimitChange,
}: AdminPaginationProps) {
  const { t, formatNumber } = useTranslation();

  if (totalPages <= 1 && !onLimitChange) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
      {onLimitChange && limit ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Select
            value={String(limit)}
            onValueChange={(v) => onLimitChange(Number(v))}
          >
            <SelectTrigger className="h-9 w-20 rounded-xl bg-white text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[10, 15, 25, 50].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {formatNumber(n)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <div />
      )}

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            {t("common.prev")}
          </Button>
          <span className="px-3 py-2 text-sm font-semibold">
            {formatNumber(page)} / {formatNumber(totalPages)}
          </span>
          <Button
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            {t("common.next")}
          </Button>
        </div>
      )}
    </div>
  );
}
