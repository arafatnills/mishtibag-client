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
      className={cn(
        "relative overflow-hidden border-b border-border bg-muted",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-honeycomb opacity-60" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,rgb(242_165_22/0.18)_0%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-[radial-gradient(circle,rgb(187_2_14/0.09)_0%,transparent_70%)]"
      />
      <div className="container-page relative py-10 md:py-14">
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
                {i > 0 && <ChevronRight className="size-3.5" />}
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          {icon && (
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-primary shadow-soft ring-1 ring-border">
              {icon}
            </div>
          )}
          <div className="max-w-3xl space-y-2">
            {eyebrow && (
              <span className="inline-flex rounded-full bg-white px-3.5 py-1 text-sm font-semibold leading-relaxed text-secondary ring-1 ring-border">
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
