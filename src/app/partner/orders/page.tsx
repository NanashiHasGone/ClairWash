// TEMPORARY: incoming order management will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function PartnerOrdersPage() {
  return (
    <ComingSoon
      title="Pesanan Masuk"
      description="Terima atau tolak pesanan baru dari pelanggan di halaman ini."
      feature="pesanan masuk mitra"
      backHref="/partner/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
