"use client";

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { RefObject } from "react";
import { useTranslation } from "@/lib/i18n";
import {
  buildPageHref,
  buildPaginationRange,
  clampPage,
} from "@/lib/pagination";
import { cn } from "@/lib/utils";

export interface PaginationNavProps {
  page: number;
  totalPages: number;
  /** Optional custom query parameter key (defaults to "page"). */
  pageParamKey?: string;
  /**
   * When omitted (default), renders real <Link> anchors updating URL ?page=N.
   * Pass onPageChange only for modals or non-URL-backed widgets.
   */
  onPageChange?: (nextPage: number) => void;
  /** Optional element to scroll into view when changing pages. */
  scrollTargetRef?: RefObject<HTMLElement | null>;
  /** Optional heading element to receive keyboard focus after page change. */
  focusTargetRef?: RefObject<HTMLElement | null>;
  className?: string;
}

export function PaginationNav({
  page,
  totalPages,
  pageParamKey = "page",
  onPageChange,
  scrollTargetRef,
  focusTargetRef,
  className,
}: PaginationNavProps) {
  const { t, formatNumber } = useTranslation();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (!totalPages || totalPages <= 1) {
    return null;
  }

  const safeTotal = Math.max(1, Math.floor(totalPages));
  const current = clampPage(page, safeTotal);
  const items = buildPaginationRange(current, safeTotal, 1);

  const handleAfterNavigate = (targetPage: number) => {
    onPageChange?.(targetPage);

    if (typeof window !== "undefined") {
      requestAnimationFrame(() => {
        if (scrollTargetRef?.current) {
          scrollTargetRef.current.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        } else if (!onPageChange) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        if (focusTargetRef?.current) {
          focusTargetRef.current.focus({ preventScroll: true });
        }
      });
    }
  };

  const baseItemClass =
    "inline-flex items-center justify-center rounded-xl border text-sm font-medium transition-colors min-h-11 sm:min-h-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
  const inactiveClass =
    "border-border bg-white text-foreground hover:bg-muted hover:border-primary/40";
  const activeClass =
    "border-primary bg-primary text-primary-foreground font-semibold pointer-events-none";
  const disabledClass =
    "border-border bg-muted/60 text-text-disabled cursor-not-allowed select-none";

  const renderControl = (
    targetPage: number,
    content: React.ReactNode,
    ariaLabel: string,
    extraClass: string,
    isCurrent = false,
  ) => {
    if (onPageChange) {
      return (
        <button
          type="button"
          onClick={() => handleAfterNavigate(targetPage)}
          aria-label={ariaLabel}
          aria-current={isCurrent ? "page" : undefined}
          className={cn(baseItemClass, extraClass)}
        >
          {content}
        </button>
      );
    }

    const href = buildPageHref(
      pathname,
      searchParams,
      targetPage,
      pageParamKey,
    );
    return (
      <Link
        href={href}
        scroll={false}
        onClick={() => handleAfterNavigate(targetPage)}
        aria-label={ariaLabel}
        aria-current={isCurrent ? "page" : undefined}
        className={cn(baseItemClass, extraClass)}
      >
        {content}
      </Link>
    );
  };

  return (
    <nav
      aria-label={t("pagination.navLabel")}
      className={cn("flex justify-center pt-4", className)}
    >
      <ul className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
        <li>
          {current <= 1 ? (
            <span
              aria-disabled="true"
              className={cn(
                baseItemClass,
                disabledClass,
                "min-w-11 px-2.5 sm:px-3.5 gap-1",
              )}
            >
              <ChevronLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">
                {t("pagination.previous")}
              </span>
            </span>
          ) : (
            renderControl(
              current - 1,
              <>
                <ChevronLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">
                  {t("pagination.previous")}
                </span>
              </>,
              t("pagination.previous"),
              cn(inactiveClass, "min-w-11 px-2.5 sm:px-3.5 gap-1"),
            )
          )}
        </li>

        {items.map((item, idx) => {
          if (item === "ellipsis") {
            const afterPage = items[idx - 1];
            return (
              <li
                key={`ellipsis-after-${String(afterPage)}`}
                aria-hidden="true"
                className="inline-flex min-h-11 sm:min-h-10 min-w-8 items-center justify-center text-muted-foreground select-none"
                title={t("pagination.ellipsis")}
              >
                <MoreHorizontal className="h-4 w-4" />
              </li>
            );
          }

          const isCurrent = item === current;
          return (
            <li key={item}>
              {isCurrent ? (
                <span
                  aria-current="page"
                  className={cn(
                    baseItemClass,
                    activeClass,
                    "min-w-11 sm:min-w-10 px-3",
                  )}
                >
                  {formatNumber(item)}
                </span>
              ) : (
                renderControl(
                  item,
                  formatNumber(item),
                  t("pagination.goToPage", { page: formatNumber(item) }),
                  cn(inactiveClass, "min-w-11 sm:min-w-10 px-3"),
                )
              )}
            </li>
          );
        })}

        <li>
          {current >= safeTotal ? (
            <span
              aria-disabled="true"
              className={cn(
                baseItemClass,
                disabledClass,
                "min-w-11 px-2.5 sm:px-3.5 gap-1",
              )}
            >
              <span className="hidden sm:inline">{t("pagination.next")}</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </span>
          ) : (
            renderControl(
              current + 1,
              <>
                <span className="hidden sm:inline">{t("pagination.next")}</span>
                <ChevronRight className="h-4 w-4 shrink-0" />
              </>,
              t("pagination.next"),
              cn(inactiveClass, "min-w-11 px-2.5 sm:px-3.5 gap-1"),
            )
          )}
        </li>
      </ul>
    </nav>
  );
}
