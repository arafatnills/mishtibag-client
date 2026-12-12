import type React from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import DashboardShell from "@/components/dashboard/dashboard.shell";

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard roles={["ADMIN"]}>
      <DashboardShell userRole="ADMIN">{children}</DashboardShell>
    </RoleGuard>
  );
};

export default AdminLayout;
