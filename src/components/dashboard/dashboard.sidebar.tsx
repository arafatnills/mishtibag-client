"use client";

import { ExternalLink, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import Logo from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useLogout } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n/bn";
import { adminRoute } from "@/routes";
import type { UserRole } from "@/types";

export function DashboardSidebar({
  role: _role,
  ...props
}: {
  role: UserRole;
} & React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const router = useRouter();
  const { mutate: logout, isPending } = useLogout();
  const { setOpenMobile } = useSidebar();
  const { t } = useTranslation();

  const handleLogout = () => {
    logout(undefined, {
      onSuccess: () => {
        toast.success(t("common.logoutSuccess"));
        router.replace("/admin/login");
      },
    });
  };

  const titleByUrl: Record<string, TranslationKey> = {
    "/admin": "admin.nav.dashboard",
    "/admin/orders": "admin.nav.orders",
    "/admin/courier": "admin.nav.courier",
    "/admin/abandoned-carts": "admin.nav.abandonedCarts",
    "/admin/products": "admin.nav.products",
    "/admin/categories": "admin.nav.categories",
    "/admin/offers": "admin.nav.offers",
    "/admin/delivery": "admin.nav.delivery",
    "/admin/alerts": "admin.nav.alerts",
    "/admin/pixel": "admin.nav.pixel",
    "/admin/settings": "admin.nav.settings",
    "/admin/engagement": "admin.nav.engagement",
    "/admin/customers": "admin.nav.customers",
    "/admin/account": "admin.nav.account",
  };

  const navGroups: Array<{ labelKey: TranslationKey; urls: string[] }> = [
    {
      labelKey: "admin.group.overview",
      urls: ["/admin"],
    },
    {
      labelKey: "admin.group.sales",
      urls: [
        "/admin/orders",
        "/admin/courier",
        "/admin/abandoned-carts",
        "/admin/products",
        "/admin/categories",
        "/admin/customers",
      ],
    },
    {
      labelKey: "admin.group.marketing",
      urls: [
        "/admin/offers",
        "/admin/delivery",
        "/admin/engagement",
        "/admin/pixel",
      ],
    },
    {
      labelKey: "admin.group.system",
      urls: ["/admin/alerts", "/admin/settings", "/admin/account"],
    },
  ];

  return (
    <Sidebar
      collapsible="icon"
      className="no-print border-r border-border"
      {...props}
    >
      <SidebarHeader className="flex h-16 justify-center border-b border-border bg-white px-3.5">
        <Logo size={36} href="/admin" showTagline={false} />
      </SidebarHeader>

      <SidebarContent className="bg-muted/50 py-2">
        {navGroups.map((group) => {
          const items = adminRoute.filter((item) =>
            group.urls.includes(item.url),
          );
          if (items.length === 0) return null;

          return (
            <SidebarGroup key={group.labelKey} className="px-2.5 py-1.5">
              <SidebarGroupLabel className="px-2 text-xs font-bold text-muted-foreground">
                {t(group.labelKey)}
              </SidebarGroupLabel>
              <SidebarMenu className="gap-1">
                {items.map((item) => {
                  const isActive =
                    item.url === "/admin"
                      ? pathname === "/admin" || pathname === "/admin/"
                      : pathname.startsWith(item.url);
                  const title = titleByUrl[item.url]
                    ? t(titleByUrl[item.url])
                    : item.title;
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={title}
                        className={
                          isActive
                            ? "min-h-11 rounded-xl bg-brand-mint font-semibold text-primary sm:min-h-9"
                            : "min-h-11 rounded-xl text-foreground/80 hover:bg-white hover:text-primary sm:min-h-9"
                        }
                      >
                        <Link
                          href={item.url}
                          onClick={() => setOpenMobile(false)}
                        >
                          {item.icon && (
                            <item.icon className="size-4 shrink-0" />
                          )}
                          <span>{title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="space-y-2 border-t border-border bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="min-h-11 w-full justify-start sm:min-h-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Link href="/" target="_blank">
            <ExternalLink className="size-4 shrink-0" />
            <span className="group-data-[collapsible=icon]:hidden">
              {t("common.viewStore")}
            </span>
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={handleLogout}
          className="min-h-11 w-full justify-start text-destructive hover:bg-brand-red-tint hover:text-destructive sm:min-h-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <LogOut className="size-4 shrink-0" />
          <span className="group-data-[collapsible=icon]:hidden">
            {t("common.logout")}
          </span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
