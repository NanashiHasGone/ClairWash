import { AdminOrderList } from "@/components/admin/admin-order-list";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Semua Pesanan - ClairWash",
  description: "Tabel semua pesanan beserta filter dan detail.",
};

export default function AdminOrdersPage() {
  return <AdminOrderList />;
}
