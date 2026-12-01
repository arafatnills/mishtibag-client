import { cn } from "cn";
import type * as React from "react";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-input bg-white px-3.5 py-2 text-base shadow-xs transition-all outline-none file:mr-3 file:inline-flex file:h-7 file:rounded-lg file:border-0 file:bg-brand-red-tint file:px-3 file:text-sm file:font-semibold file:text-primary placeholder:text-muted-foreground/80 hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 sm:h-10 sm:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
