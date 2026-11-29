import { Suspense } from "react";
import { CustomerDashboard } from "@/components/customer/customer-dashboard";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Dashboard Pelanggan - ClairWash",
  description: "Ringkasan pesanan dan pintasan area pelanggan.",
};

export default function CustomerDashboardPage() {
  return (
    <Suspense
      fallback={
        <p className="px-4 py-10 text-center text-sm text-body">
          Memuat dashboard...
        </p>
      }
    >
      <CustomerDashboard />
    </Suspense>
  );
}
