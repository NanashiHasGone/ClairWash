// TEMPORARY: admin transaction table will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function AdminPaymentsPage() {
  return (
    <ComingSoon
      title="Transaksi"
      description="Ringkasan pembayaran, komisi, dan refund akan ditampilkan di sini."
      feature="transaksi admin"
      backHref="/admin/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
