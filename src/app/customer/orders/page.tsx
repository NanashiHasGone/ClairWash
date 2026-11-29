// TEMPORARY: order history will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function CustomerOrdersPage() {
  return (
    <ComingSoon
      title="Pesanan Saya"
      description="Riwayat dan status pesanan Anda akan tersedia di sini."
      feature="riwayat pesanan pelanggan"
      backHref="/customer/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
