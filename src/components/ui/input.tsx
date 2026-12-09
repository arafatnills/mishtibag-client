import { cn } from "cn";
import { Search } from "lucide-react";
import type * as React from "react";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-input bg-white px-3.5 py-2 text-base transition-colors outline-none file:mr-3 file:inline-flex file:h-7 file:rounded-lg file:border-0 file:bg-brand-mint file:px-3 file:text-sm file:font-semibold file:text-primary placeholder:text-muted-foreground hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted disabled:text-text-disabled aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 sm:text-sm",
        className,
      )}
      {...props}
    />
  );
}

interface SearchInputProps extends Omit<React.ComponentProps<"input">, "type"> {
  iconPosition?: "left" | "right";
  wrapperClassName?: string;
}

function SearchInput({
  iconPosition = "right",
  wrapperClassName,
  className,
  ...props
}: SearchInputProps) {
  return (
    <div
      data-slot="search-input"
      className={cn("relative flex w-full items-center", wrapperClassName)}
    >
      <Input
        type="search"
        inputMode="search"
        className={cn(
          "[&::-webkit-search-cancel-button]:appearance-none",
          iconPosition === "left" ? "pl-10" : "pr-10",
          className,
        )}
        {...props}
      />
      <Search
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn(
          "pointer-events-none absolute size-4 shrink-0 text-muted-foreground",
          iconPosition === "left" ? "left-3.5" : "right-3.5",
        )}
      />
    </div>
  );
}

export { Input, SearchInput };
