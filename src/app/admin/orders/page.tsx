// TEMPORARY: admin order table will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function AdminOrdersPage() {
  return (
    <ComingSoon
      title="Semua Pesanan"
      description="Tabel semua pesanan beserta filter dan detail akan tersedia di sini."
      feature="semua pesanan"
      backHref="/admin/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
