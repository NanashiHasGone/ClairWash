// TEMPORARY: service management will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function PartnerServicesPage() {
  return (
    <ComingSoon
      title="Layanan Mitra"
      description="Atur layanan, harga per kg, dan status aktif layanan Anda di sini."
      feature="manajemen layanan"
      backHref="/partner/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
