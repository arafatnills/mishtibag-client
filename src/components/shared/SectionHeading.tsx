import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  actionLabel?: string;
  actionHref?: string;
  tone?: "green" | "red" | "gold";
  className?: string;
}

const toneClass = {
  green: "bg-brand-mint text-primary",
  red: "bg-brand-mint text-primary",
  gold: "bg-brand-honey-tint text-foreground border border-brand-honey/30",
};

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  actionLabel,
  actionHref,
  tone = "green",
  className,
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-3 md:mb-10",
        centered
          ? "items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("space-y-2", centered && "max-w-2xl")}>
        {eyebrow && (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold leading-relaxed sm:text-sm",
              toneClass[tone],
            )}
          >
            {eyebrow}
          </span>
        )}
        <h2 className="text-title text-foreground">{title}</h2>
        {description && (
          <p className="text-base leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:text-brand-green-dark"
        >
          {actionLabel}
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            strokeWidth={1.75}
          />
        </Link>
      )}
    </div>
  );
}
