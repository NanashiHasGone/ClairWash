// TEMPORARY: active order tracking will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function PartnerActiveOrdersPage() {
  return (
    <ComingSoon
      title="Pesanan Aktif"
      description="Pantau dan ubah status pesanan yang sedang diproses di sini."
      feature="pesanan aktif mitra"
      backHref="/partner/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
