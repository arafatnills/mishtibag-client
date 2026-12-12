"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

import { useTranslation } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/bn";

const ADMIN_TITLE_KEYS: Record<string, TranslationKey> = {
  "/admin": "admin.nav.dashboard",
  "/admin/reports": "admin.nav.reports",
  "/admin/orders": "admin.nav.orders",
  "/admin/orders/new": "admin.manualOrder.title",
  "/admin/courier": "admin.nav.courier",
  "/admin/abandoned-carts": "admin.nav.abandonedCarts",
  "/admin/notify-requests": "admin.nav.notifyRequests",
  "/admin/products": "admin.nav.products",
  "/admin/categories": "admin.nav.categories",
  "/admin/offers": "admin.nav.offers",
  "/admin/bulk-pricing": "admin.nav.bulkPricing",
  "/admin/bundles": "admin.nav.bundles",
  "/admin/flash-sales": "admin.nav.flashSales",
  "/admin/recommendations": "admin.nav.recommendations",
  "/admin/delivery": "admin.nav.delivery",
  "/admin/alerts": "admin.nav.alerts",
  "/admin/pixel": "admin.nav.pixel",
  "/admin/settings": "admin.nav.settings",
  "/admin/engagement": "admin.nav.engagement",
  "/admin/product-qa": "admin.nav.productQa",
  "/admin/customers": "admin.nav.customers",
  "/admin/loyalty": "admin.nav.loyalty",
  "/admin/account": "admin.nav.account",
};

export function DynamicBreadcrumb() {
  const pathname = usePathname();
  const { t } = useTranslation();

  // Split path into segments and remove empty strings
  const segments = pathname.split("/").filter(Boolean);

  const formatSegment = (str: string, href: string) => {
    const key = ADMIN_TITLE_KEYS[href];
    if (key) return t(key);
    return str
      .replace(/-/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem className="hidden md:block">
          <BreadcrumbLink asChild>
            <Link href="/admin">{t("admin.title")}</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>

        {segments.map((segment, index) => {
          if (segment === "admin" && segments.length > 1) return null;
          const isLast = index === segments.length - 1;
          const href = `/${segments.slice(0, index + 1).join("/")}`;
          const label = formatSegment(segment, href);

          return (
            <React.Fragment key={href}>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem className={!isLast ? "hidden md:block" : ""}>
                {isLast ? (
                  <BreadcrumbPage className="font-semibold text-foreground">
                    {label}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={href}>{label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
