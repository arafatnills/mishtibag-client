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
  iconClassName = "bg-brand-mint text-primary",
  className,
}: AdminStatCardProps) {
  return (
    <Card
      className={cn(
        "rounded-card border-border bg-white transition-colors hover:border-primary/40",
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
            "grid size-10 shrink-0 place-items-center rounded-full sm:size-12",
            iconClassName,
          )}
        >
          <Icon className="size-5 sm:size-6" strokeWidth={1.75} />
        </div>
      </CardContent>
    </Card>
  );
}
