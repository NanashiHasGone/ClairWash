import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RoleGuard } from "@/lib/auth/role-guard";

// The guard renders the segment only after the client-side session is resolved.
export const instant = false;

export default function PartnerLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allow="partner">
      <DashboardShell title="Area Mitra">{children}</DashboardShell>
    </RoleGuard>
  );
}
