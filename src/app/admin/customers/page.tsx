import { AdminCustomerList } from "@/components/admin/admin-customer-list";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Data Pelanggan - ClairWash",
  description: "Lihat dan kelola akun pelanggan ClairWash.",
};

export default function AdminCustomersPage() {
  return <AdminCustomerList />;
}
