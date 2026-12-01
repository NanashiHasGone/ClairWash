import { AdminPaymentList } from "@/components/admin/admin-payment-list";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Transaksi - ClairWash",
  description: "Ringkasan pembayaran, komisi, dan pengembalian dana.",
};

export default function AdminPaymentsPage() {
  return <AdminPaymentList />;
}
