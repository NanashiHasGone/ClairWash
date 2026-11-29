import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export default function CustomerDashboardPage() {
  return (
    <DashboardOverview
      role="customer"
      title="Halo"
      description="Kelola pesanan dan temukan mitra laundry di sekitar Palangka Raya."
    />
  );
}
