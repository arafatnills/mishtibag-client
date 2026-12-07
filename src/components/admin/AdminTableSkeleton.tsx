import { Skeleton } from "@/components/ui/skeleton";

export function AdminTableSkeleton({ rows = 5 }: { rows?: number }) {
  const keys = Array.from({ length: rows }, (_, n) => `row-${n + 1}`);

  return (
    <div className="space-y-3">
      {/* Mobile card skeletons */}
      <div className="space-y-3 md:hidden">
        {keys.map((k) => (
          <div
            key={`mob-${k}`}
            className="rounded-2xl border border-border bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-4 w-44" />
            <div className="mt-3 flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-24 rounded-xl" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table skeleton */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-white p-4 shadow-soft md:block">
        <div className="space-y-3">
          <Skeleton className="h-10 w-full rounded-xl" />
          {keys.map((k) => (
            <Skeleton key={`desk-${k}`} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
