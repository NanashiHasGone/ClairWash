import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RoleGuard } from "@/lib/auth/role-guard";

// The guard renders the segment only after the client-side session is resolved.
export const instant = false;

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allow="customer">
      <DashboardShell title="Area Pelanggan">{children}</DashboardShell>
    </RoleGuard>
  );
}
