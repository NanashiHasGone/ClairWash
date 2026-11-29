import { PartnerDashboard } from "@/components/partner/partner-dashboard";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Dashboard Mitra - ClairWash",
  description: "Pantau pesanan, layanan, dan pendapatan usaha laundry Anda.",
};

export default function PartnerDashboardPage() {
  return <PartnerDashboard />;
}
