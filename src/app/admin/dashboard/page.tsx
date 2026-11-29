import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export default function AdminDashboardPage() {
  return (
    <DashboardOverview
      role="admin"
      title="Halo"
      description="Pantau mitra, pelanggan, pesanan, transaksi, dan pengaturan platform."
    />
  );
}
