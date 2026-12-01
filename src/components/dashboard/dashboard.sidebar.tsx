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
} from "@/components/ui/sidebar";
import { useLogout } from "@/hooks";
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

  const handleLogout = () => {
    logout(undefined, {
      onSuccess: () => {
        toast.success("সফলভাবে লগআউট হয়েছে");
        router.replace("/admin/login");
      },
    });
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-border" {...props}>
      <SidebarHeader className="border-b border-border bg-white p-3.5">
        <Logo size={38} href="/admin" showTagline={false} />
      </SidebarHeader>

      <SidebarContent className="bg-muted/60">
        <SidebarGroup className="px-2.5 py-3">
          <SidebarGroupLabel className="px-2 text-xs font-bold text-muted-foreground">
            অ্যাডমিন মেনু
          </SidebarGroupLabel>
          <SidebarMenu className="gap-1">
            {adminRoute.map((item) => {
              const isActive =
                item.url === "/admin"
                  ? pathname === "/admin" || pathname === "/admin/"
                  : pathname.startsWith(item.url);
              return (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    tooltip={item.title}
                    className={
                      isActive
                        ? "rounded-xl bg-brand-red-tint font-bold text-primary shadow-xs"
                        : "rounded-xl text-foreground/80 hover:bg-white hover:text-primary"
                    }
                  >
                    <Link href={item.url}>
                      {item.icon && <item.icon className="size-4" />}
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="space-y-2 border-t border-border bg-white p-3">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="w-full justify-start"
        >
          <Link href="/" target="_blank">
            <ExternalLink className="size-4" />
            <span>স্টোর দেখুন</span>
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={handleLogout}
          className="w-full justify-start text-primary hover:bg-brand-red-tint hover:text-primary"
        >
          <LogOut className="size-4" />
          <span>লগআউট</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
