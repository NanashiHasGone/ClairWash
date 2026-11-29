import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export default function PartnerDashboardPage() {
  return (
    <DashboardOverview
      role="partner"
      title="Halo"
      description="Pantau pesanan masuk, kelola layanan, dan lihat pendapatan mitra Anda."
    />
  );
}
