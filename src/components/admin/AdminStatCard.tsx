import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AdminStatCardProps {
  title: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  iconClassName?: string;
  className?: string;
}

export function AdminStatCard({
  title,
  value,
  sub,
  icon: Icon,
  iconClassName = "bg-brand-red-tint text-primary",
  className,
}: AdminStatCardProps) {
  return (
    <Card
      className={cn(
        "rounded-2xl border-border/80 bg-white shadow-soft transition-shadow hover:shadow-md",
        className,
      )}
    >
      <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold leading-normal text-muted-foreground sm:text-sm">
            {title}
          </p>
          <p className="truncate text-xl font-extrabold leading-[1.35] text-foreground sm:text-2xl">
            {value}
          </p>
          {sub && (
            <p className="text-xs leading-normal text-muted-foreground">
              {sub}
            </p>
          )}
        </div>
        <div
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-2xl sm:size-12",
            iconClassName,
          )}
        >
          <Icon className="size-5 sm:size-6" />
        </div>
      </CardContent>
    </Card>
  );
}
