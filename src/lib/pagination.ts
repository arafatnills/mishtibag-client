/**
 * Fixed page size constants per list across public & admin views.
 * Never expose a page-size selector in the UI.
 */
export const PAGINATION_LIMITS = {
  SHOP_PRODUCTS: 12,
  CATEGORY_PRODUCTS: 12,
  PUBLIC_OFFERS: 12,
  ORDER_TRACKING: 10,
  ADMIN_ORDERS: 15,
  ADMIN_PRODUCTS: 15,
  ADMIN_CATEGORIES: 12,
  ADMIN_OFFERS: 12,
  ADMIN_COUPONS: 12,
  ADMIN_DELIVERY_ZONES: 12,
  ADMIN_DELIVERY_DISTRICTS: 16,
  ADMIN_CUSTOMERS: 15,
  ADMIN_CUSTOMER_ORDERS: 8,
  ADMIN_MESSAGES: 15,
  ADMIN_TESTIMONIALS: 12,
  ADMIN_ABANDONED_CARTS: 15,
  ADMIN_BANNERS: 10,
  ADMIN_WHATSAPP_LOGS: 10,
  ADMIN_TELEGRAM_LOGS: 10,
  ADMIN_META_LOGS: 10,
  ADMIN_STEADFAST_PAYMENTS: 10,
  ADMIN_SUMMARY_LOGS: 10,
  ADMIN_REPORTS_PRODUCTS: 15,
  ADMIN_REPORTS_DISTRICTS: 15,
} as const;

export type PaginationItem = number | "ellipsis";

/**
 * Pure helper generating compact numbered page tokens with "ellipsis" gaps.
 * Always includes page 1 and totalPages, never emits duplicates or single-number gaps.
 */
export function buildPaginationRange(
  currentPage: number,
  totalPages: number,
  siblingCount = 1,
): PaginationItem[] {
  const total = Math.max(
    1,
    Math.floor(Number.isFinite(totalPages) ? totalPages : 1),
  );
  const current = Math.min(
    total,
    Math.max(1, Math.floor(Number.isFinite(currentPage) ? currentPage : 1)),
  );
  const siblings = Math.max(1, Math.floor(siblingCount));

  if (total <= 5 + siblings * 2) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const leftSibling = Math.max(2, current - siblings);
  const rightSibling = Math.min(total - 1, current + siblings);

  const showLeftEllipsis = leftSibling > 3;
  const showRightEllipsis = rightSibling < total - 2;

  if (!showLeftEllipsis && showRightEllipsis) {
    const end = Math.max(1 + siblings * 2, rightSibling);
    const leftNums = Array.from(
      { length: Math.min(total - 2, end) },
      (_, i) => i + 1,
    );
    return [...leftNums, "ellipsis", total];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const start = Math.min(total - siblings * 2, leftSibling);
    const rightNums = Array.from(
      { length: total - Math.max(2, start) + 1 },
      (_, i) => Math.max(2, start) + i,
    );
    return [1, "ellipsis", ...rightNums];
  }

  const middleNums = Array.from(
    { length: rightSibling - leftSibling + 1 },
    (_, i) => leftSibling + i,
  );
  return [1, "ellipsis", ...middleNums, "ellipsis", total];
}

/**
 * Builds a clean URL path preserving filters while omitting ?page=1.
 */
export function buildPageHref(
  pathname: string,
  searchParams: URLSearchParams | { toString(): string },
  page: number,
  pageParamKey = "page",
): string {
  const next = new URLSearchParams(searchParams.toString());
  const safePage = Math.max(1, Math.floor(Number.isFinite(page) ? page : 1));
  if (safePage <= 1) {
    next.delete(pageParamKey);
  } else {
    next.set(pageParamKey, String(safePage));
  }
  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Clamps invalid, zero, negative, or out-of-range page numbers safely.
 */
export function clampPage(page: number, totalPages: number): number {
  const safeTotal = Math.max(
    1,
    Math.floor(Number.isFinite(totalPages) ? totalPages : 1),
  );
  const safePage = Math.max(1, Math.floor(Number.isFinite(page) ? page : 1));
  return Math.min(safePage, safeTotal);
}
