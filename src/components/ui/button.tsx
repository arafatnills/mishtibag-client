import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";
import type * as React from "react";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-transparent text-sm font-semibold whitespace-nowrap transition-colors duration-200 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/25 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-brand-green-dark",
        outline:
          "border-primary bg-white text-primary hover:bg-brand-green-tint aria-expanded:bg-brand-green-tint",
        secondary:
          "border-primary bg-white text-primary hover:bg-brand-green-tint",
        soft: "bg-brand-mint text-primary hover:bg-brand-mint-accent",
        tint: "bg-brand-green-tint text-primary border-border hover:bg-brand-mint",
        accent: "bg-brand-honey text-foreground hover:bg-brand-honey/90",
        ghost:
          "text-foreground hover:bg-muted hover:text-primary aria-expanded:bg-muted aria-expanded:text-primary",
        destructive:
          "border-destructive/30 bg-white text-destructive hover:bg-brand-red-tint focus-visible:ring-destructive/30",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-11 px-4 sm:h-10 has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5",
        xs: "h-8 gap-1 rounded-lg px-2.5 text-xs [&_svg:not([class*='size-'])]:size-4",
        sm: "h-9 gap-1.5 rounded-lg px-3 text-sm [&_svg:not([class*='size-'])]:size-4",
        lg: "h-12 px-5 text-base [&_svg:not([class*='size-'])]:size-5",
        icon: "size-11 sm:size-10 p-0 [&_svg:not([class*='size-'])]:size-5",
        "icon-xs": "size-8 rounded-lg p-0 [&_svg:not([class*='size-'])]:size-4",
        "icon-sm":
          "size-10 sm:size-9 rounded-xl p-0 [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-12 p-0 [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
