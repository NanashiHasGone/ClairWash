import { Suspense } from "react";
import { CustomerOrderList } from "@/components/customer/customer-order-list";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Pesanan Saya - ClairWash",
  description: "Pantau riwayat dan status pesanan laundry Anda.",
};

export default function CustomerOrdersPage() {
  return (
    <Suspense
      fallback={
        <p className="px-4 py-10 text-center text-sm text-body">
          Memuat pesanan...
        </p>
      }
    >
      <CustomerOrderList />
    </Suspense>
  );
}
