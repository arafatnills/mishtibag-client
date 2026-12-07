import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface PageHeroProps {
  title: string;
  description?: string;
  eyebrow?: string;
  crumbs?: { label: string; href?: string }[];
  icon?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export default function PageHero({
  title,
  description,
  eyebrow,
  crumbs,
  icon,
  children,
  className,
}: PageHeroProps) {
  return (
    <section
      className={cn("border-b border-border bg-brand-green-tint", className)}
    >
      <div className="container-page py-8 md:py-12">
        {crumbs && crumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
          >
            {crumbs.map((c, i) => (
              <span
                key={`${c.label}-${i}`}
                className="flex items-center gap-1.5"
              >
                {i > 0 && (
                  <ChevronRight className="size-3.5" strokeWidth={1.75} />
                )}
                {c.href ? (
                  <Link href={c.href} className="hover:text-primary">
                    {c.label}
                  </Link>
                ) : (
                  <span className="font-medium text-foreground">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
          {icon && (
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-primary">
              {icon}
            </div>
          )}
          <div className="max-w-3xl space-y-2">
            {eyebrow && (
              <span className="inline-flex rounded-full border border-border bg-brand-mint px-3 py-0.5 text-xs font-semibold leading-relaxed text-primary sm:text-sm">
                {eyebrow}
              </span>
            )}
            <h1 className="text-title text-foreground">{title}</h1>
            {description && (
              <p className="text-lead text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
