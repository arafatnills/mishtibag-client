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
  green: "bg-brand-green-tint text-secondary",
  red: "bg-brand-red-tint text-primary",
  gold: "bg-[#FFF1D6] text-brand-gur",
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
        "mb-8 flex flex-col gap-4 md:mb-12",
        centered
          ? "items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("space-y-3", centered && "max-w-2xl")}>
        {eyebrow && (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-3.5 py-1 text-sm font-semibold leading-relaxed",
              toneClass[tone],
            )}
          >
            {eyebrow}
          </span>
        )}
        <h2 className="text-title text-foreground">{title}</h2>
        {description && (
          <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
            {description}
          </p>
        )}
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:text-brand-red-dark"
        >
          {actionLabel}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
