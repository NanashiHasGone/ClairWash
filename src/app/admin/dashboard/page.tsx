import { AdminDashboard } from "@/components/admin/admin-dashboard";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Dashboard Admin - ClairWash",
  description:
    "Pantau mitra, pelanggan, pesanan, transaksi, dan pengaturan platform.",
};

export default function AdminDashboardPage() {
  return <AdminDashboard />;
}
