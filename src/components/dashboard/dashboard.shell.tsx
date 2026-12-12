"use client";

import { AlertTriangle, ExternalLink, LogOut, UserCog } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useLogout } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { useSiteConfig } from "@/providers/site-config.provider";
import type { UserRole } from "@/types";
import { DynamicBreadcrumb } from "./DynamicBreadcrumb";
import { DashboardSidebar } from "./dashboard.sidebar";

type PageProps = {
  children: React.ReactNode;
  userRole: UserRole;
};

export default function DashboardShell({ children, userRole }: PageProps) {
  const router = useRouter();
  const { mutate: logout, isPending } = useLogout();
  const { t, pick } = useTranslation();
  const { siteStatus } = useSiteConfig();

  const handleLogout = () => {
    logout(undefined, {
      onSuccess: () => {
        toast.success(t("common.logoutSuccess"));
        router.replace("/admin/login");
      },
    });
  };

  return (
    <SidebarProvider>
      <DashboardSidebar role={userRole} />
      <SidebarInset className="min-w-0 bg-white">
        <header className="no-print sticky top-0 z-(--z-sticky-header) flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-white px-3 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-14 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger
              className="-ml-1 size-11 shrink-0 sm:size-9 [&_svg:not([class*='size-'])]:size-5 sm:[&_svg:not([class*='size-'])]:size-4"
              aria-label={t("admin.toggleSidebar")}
            />
            <Separator
              orientation="vertical"
              className="mr-1 data-[orientation=vertical]:h-4"
            />
            <div className="min-w-0 truncate">
              <DynamicBreadcrumb />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageToggle compactMobile />
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link href="/" target="_blank">
                <ExternalLink strokeWidth={1.75} />
                <span>{t("common.store")}</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="icon"
              aria-label={t("admin.nav.account")}
              title={t("admin.nav.account")}
            >
              <Link href="/admin/account">
                <UserCog strokeWidth={1.75} />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={isPending}
              onClick={handleLogout}
              aria-label={t("common.logout")}
              title={t("common.logout")}
              className="text-destructive hover:bg-brand-red-tint hover:text-destructive"
            >
              <LogOut strokeWidth={1.75} />
            </Button>
          </div>
        </header>
        {siteStatus.suspended && (
          <output className="no-print flex items-center gap-2.5 border-b border-brand-honey/40 bg-brand-honey-tint px-4 py-2 text-xs font-semibold text-foreground sm:px-6">
            <AlertTriangle
              className="size-4 shrink-0 text-brand-honey"
              strokeWidth={1.75}
            />
            <span className="min-w-0 leading-relaxed">
              {pick(
                "সাইটটি বর্তমানে সাময়িকভাবে বন্ধ আছে — গ্রাহকরা রক্ষণাবেক্ষণ বার্তা দেখছেন। আপনার অ্যাডমিন প্যানেল স্বাভাবিকভাবে চালু আছে।",
                "Storefront is currently SUSPENDED — customers see the maintenance notice. Your admin panel continues to operate normally.",
              )}
            </span>
          </output>
        )}
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 lg:p-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
